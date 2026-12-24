/* ==========================================================================
   Gerador de QR Code — o que vai dentro do código, o desenho e a leitura.

   Vanilla JS, sem DOM (ver o cabeçalho de matematica.js): a página usa no
   navegador, e dá para testar no Node. Quatro partes:

     1) CONTEÚDO  — monta o texto de cada tipo (Wi-Fi, WhatsApp, contato…)
     2) RESERVA   — quanto da correção de erros a imagem do centro consome
     3) DESENHO   — o SVG de um código e o da folha A4 com vários
     4) ENSAIOS   — estraga a imagem como o mundo real estragaria

   Quem só precisa de um QR preto e branco usa o qr.js.
   ========================================================================== */
import qrcode from 'qrcode-generator';

// A biblioteca trunca cada caractere em 8 bits; os leitores esperam UTF-8.
qrcode.stringToBytes = (s) => Array.from(new TextEncoder().encode(s));

const f = (v) => Math.round(v * 1000) / 1000;

export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => (
  { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]
));

/* ==========================================================================
   1) CONTEÚDO
   Cada tipo recebe os campos crus e devolve { texto, resumo, arquivo }:
   `texto` é o que entra no código ('' enquanto falta algo obrigatório), e
   `resumo` é o que pode aparecer escrito — sem a senha do Wi-Fi, que não deve
   vazar para o título do SVG nem para o nome do arquivo.
   ========================================================================== */

/* Endereço sem https:// — o leitor trataria como texto puro. */
export const pareceDominio = (t) =>
  !/\s/.test(t) && /^[a-z0-9][a-z0-9.-]*\.[a-z]{2,}([/?#:]|$)/i.test(t);

const escWifi  = (s) => s.replace(/([\\;,:"])/g, '\\$1');
const escVcard = (s) => s.replace(/\\/g, '\\\\').replace(/\r?\n/g, '\\n').replace(/([;,])/g, '\\$1');

/* Telefone com DDD e sem código de país vira número do Brasil. */
export function telefone(bruto) {
  const t = String(bruto).trim();
  const d = t.replace(/\D/g, '');
  if (t.startsWith('+')) return d;
  const semZero = d.replace(/^0+/, '');
  return semZero.length === 10 || semZero.length === 11 ? '55' + semZero : semZero;
}

export const CONTEUDOS = {
  link: ({ texto = '' }) => {
    const t = texto.trim();
    let arquivo = '';
    try { arquivo = new URL(t).hostname.replace(/^www\./, ''); } catch { /* não é endereço */ }
    return { texto: t, resumo: t, arquivo };
  },

  wifi: ({ rede = '', senha = '', oculta = false }) => {
    const r = rede.trim();
    if (!r) return { texto: '', resumo: '', arquivo: '' };
    const texto = `WIFI:T:${senha ? 'WPA' : 'nopass'};S:${escWifi(r)};`
      + (senha ? `P:${escWifi(senha)};` : '') + (oculta ? 'H:true;' : '') + ';';
    return { texto, resumo: `Wi-Fi ${r}`, arquivo: `wifi-${r}` };
  },

  whatsapp: ({ numero = '', mensagem = '' }) => {
    const n = telefone(numero);
    if (n.length < 10) return { texto: '', resumo: '', arquivo: '' };
    const m = mensagem.trim();
    return {
      texto: `https://wa.me/${n}${m ? `?text=${encodeURIComponent(m)}` : ''}`,
      resumo: `WhatsApp +${n}`, arquivo: 'whatsapp',
    };
  },

  email: ({ para = '', assunto = '', corpo = '' }) => {
    const p = para.trim();
    if (!/^\S+@\S+\.\S+$/.test(p)) return { texto: '', resumo: '', arquivo: '' };
    const q = [['subject', assunto.trim()], ['body', corpo.trim()]]
      .filter(([, v]) => v).map(([k, v]) => `${k}=${encodeURIComponent(v)}`).join('&');
    return { texto: `mailto:${p}${q ? `?${q}` : ''}`, resumo: `E-mail para ${p}`, arquivo: 'email' };
  },

  contato: ({ nome = '', fone = '', email = '', org = '', site = '' }) => {
    const n = nome.trim();
    if (!n) return { texto: '', resumo: '', arquivo: '' };
    const partes = n.split(/\s+/);
    const ultimo = partes.length > 1 ? partes.pop() : '';
    const linhas = ['BEGIN:VCARD', 'VERSION:3.0',
      `N:${escVcard(ultimo)};${escVcard(partes.join(' '))};;;`, `FN:${escVcard(n)}`];
    if (org.trim()) linhas.push(`ORG:${escVcard(org.trim())}`);
    if (telefone(fone)) linhas.push(`TEL;TYPE=CELL:+${telefone(fone)}`);
    if (email.trim()) linhas.push(`EMAIL:${escVcard(email.trim())}`);
    if (site.trim()) linhas.push(`URL:${pareceDominio(site.trim()) ? 'https://' : ''}${site.trim()}`);
    linhas.push('END:VCARD');
    return { texto: linhas.join('\n'), resumo: `Contato: ${n}`, arquivo: `contato-${n}` };
  },
};

/* --------------------------------------------------------------------------
   A lista da folha: uma linha por código, "legenda | conteúdo". Também aceita
   tabulação no lugar da barra — é o que chega ao colar duas colunas de uma
   planilha. Endereço sem https:// ganha o prefixo.
   -------------------------------------------------------------------------- */
export function leLista(bruto) {
  return bruto.split(/\r?\n/).map((l) => l.trim()).filter(Boolean).map((linha) => {
    const m = linha.match(/^(.*?)\s*(?:\t|\|)\s*(.*)$/);
    const legenda = m && m[2] ? m[1].trim() : '';
    const t = (m ? m[2] || m[1] : linha).trim();
    return { legenda, texto: pareceDominio(t) ? `https://${t}` : t };
  }).filter((x) => x.texto);
}

/* ==========================================================================
   2) RESERVA
   A correção de erros não é uma reserva só: o conteúdo é cortado em blocos, e
   cada bloco conserta no máximo metade das suas palavras de correção (uma
   palavra = 8 módulos). Um código falha quando UM bloco passa do limite, por
   mais folga que haja nos outros — por isso a conta é feita bloco a bloco, com
   a posição exata de cada palavra na malha (ISO/IEC 18004).
   ========================================================================== */

/* Nível H, versões 1 a 40: palavras de correção por bloco e número de blocos. */
const EC_H = [17, 28, 22, 16, 22, 28, 26, 26, 24, 28, 24, 28, 22, 24, 24, 30, 28, 28, 26, 28,
  30, 24, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30, 30];
const BLOCOS_H = [1, 1, 2, 4, 4, 4, 5, 6, 8, 8, 11, 11, 16, 16, 18, 16, 19, 21, 25, 25,
  25, 34, 30, 32, 35, 37, 40, 42, 45, 48, 51, 54, 57, 60, 63, 66, 70, 74, 77, 81];

export const versaoDe = (qr) => (qr.getModuleCount() - 17) / 4;

/* Centros dos padrões de alinhamento. */
function alinhamentos(v) {
  if (v === 1) return [];
  const quantos = Math.floor(v / 7) + 2;
  const n = v * 4 + 17;
  const passo = v === 32 ? 26 : Math.ceil((n - 13) / (quantos * 2 - 2)) * 2;
  const pos = [6];
  for (let x = n - 7; pos.length < quantos; x -= passo) pos.splice(1, 0, x);
  return pos;
}

/* Módulos que não carregam conteúdo: cantos, linhas de tempo, alinhamento. */
function mapaFixo(v) {
  const n = v * 4 + 17;
  const fixo = Array.from({ length: n }, () => new Uint8Array(n));
  const marca = (r, c, alt, larg) => {
    for (let i = Math.max(0, r); i < Math.min(n, r + alt); i++) {
      for (let j = Math.max(0, c); j < Math.min(n, c + larg); j++) fixo[i][j] = 1;
    }
  };
  marca(0, 0, 9, 9); marca(0, n - 8, 9, 8); marca(n - 8, 0, 8, 9);
  marca(6, 0, 1, n); marca(0, 6, n, 1);
  const pos = alinhamentos(v);
  const fim = pos.length - 1;
  pos.forEach((r, i) => pos.forEach((c, j) => {
    const noCanto = (i === 0 && j === 0) || (i === 0 && j === fim) || (i === fim && j === 0);
    if (!noCanto) marca(r - 2, c - 2, 5, 5);
  }));
  if (v >= 7) { marca(0, n - 11, 6, 3); marca(n - 11, 0, 3, 6); }
  return fixo;
}

/* Para cada módulo de conteúdo, na ordem de leitura: [linha, coluna, bloco]. */
const cachePalavras = new Map();
function palavrasH(v) {
  if (cachePalavras.has(v)) return cachePalavras.get(v);
  const n = v * 4 + 17;
  const fixo = mapaFixo(v);
  const caminho = [];
  for (let dir = n - 1; dir >= 1; dir -= 2) {
    if (dir === 6) dir = 5;                         // a coluna de tempo não conta
    const sobe = ((dir + 1) & 2) === 0;
    for (let k = 0; k < n; k++) {
      const r = sobe ? n - 1 - k : k;
      for (const c of [dir, dir - 1]) if (!fixo[r][c]) caminho.push([r, c]);
    }
  }
  const total = Math.floor(caminho.length / 8);
  const nb = BLOCOS_H[v - 1];
  const ec = EC_H[v - 1];
  const curtos = nb - (total % nb);                 // blocos com uma palavra a menos
  const dados = Math.floor(total / nb) - ec;
  const dono = [];
  for (let i = 0; i <= dados; i++) {
    for (let b = 0; b < nb; b++) if (i < dados || b >= curtos) dono.push(b);
  }
  for (let i = 0; i < ec; i++) for (let b = 0; b < nb; b++) dono.push(b);
  const r = { caminho, dono, total, blocos: nb, conserta: Math.floor(ec / 2) };
  cachePalavras.set(v, r);
  return r;
}

/* Caixa da imagem e do respiro, em módulos, já na posição da malha. */
export function caixaLogo(n, est) {
  const lado = est.logoTamanho * n;
  const a = est.logoAspecto || 1;
  const largura = a >= 1 ? lado : lado * a;
  const altura = a >= 1 ? lado / a : lado;
  const folga = est.respiro ? Math.max(0.6, lado * 0.09) : 0;
  const centro = est.margem + n / 2;
  return {
    imgX: centro - largura / 2, imgY: centro - altura / 2, imgL: largura, imgA: altura,
    padX: centro - largura / 2 - folga, padY: centro - altura / 2 - folga,
    padL: largura + 2 * folga, padA: altura + 2 * folga,
  };
}

/* --------------------------------------------------------------------------
   Quanto a imagem gasta. `usado` é a fração consumida no bloco MAIS atingido,
   no pior caso (todo módulo coberto é lido errado): acima de 1, o código pode
   não abrir. `cobertos` é a fração da malha, só para informar.
   -------------------------------------------------------------------------- */
export function gastoDaImagem(versao, est) {
  const n = versao * 4 + 17;
  const cx = caixaLogo(n, est);
  const m = est.margem;
  const coberto = (r, c) => {
    const x = m + c + 0.5, y = m + r + 0.5;
    return x >= cx.padX && x <= cx.padX + cx.padL && y >= cx.padY && y <= cx.padY + cx.padA;
  };
  const { caminho, dono, total, blocos, conserta } = palavrasH(versao);
  const perdas = new Array(blocos).fill(0);
  for (let i = 0; i < total; i++) {
    for (let k = 0; k < 8; k++) {
      const [r, c] = caminho[i * 8 + k];
      if (coberto(r, c)) { perdas[dono[i]]++; break; }
    }
  }
  let cobertos = 0;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (coberto(r, c)) cobertos++;
  return { usado: Math.max(...perdas) / conserta, cobertos: cobertos / (n * n) };
}

/* ---------- codificação ---------- */
const modoDe = (t) => (/^\d+$/.test(t) ? 'Numeric'
  : /^[0-9A-Z $%*+\-./:]+$/.test(t) ? 'Alphanumeric' : 'Byte');

function faz(texto, nivel, versao = 0) {
  const qr = qrcode(versao, nivel);
  qr.addData(texto, modoDe(texto));
  qr.make();                                        // lança erro se não couber
  return qr;
}

const GASTO_BOM = 0.6;

/* Com imagem, o nível é H. Se a menor versão que cabe ficar com um bloco
   apertado, vale subir até quatro versões: a malha cresce pouco e o estrago se
   reparte melhor. Fica a primeira que gasta até 60%, ou a que gastar menos. */
export function codifica(texto, est) {
  if (!est.logo) return { qr: faz(texto, est.nivel), nivel: est.nivel, gasto: null };
  const menor = faz(texto, 'H');
  const v0 = versaoDe(menor);
  let melhor = { v: v0, menor: v0, ...gastoDaImagem(v0, est) };
  for (let v = v0 + 1; v <= Math.min(40, v0 + 4) && melhor.usado > GASTO_BOM; v++) {
    const g = gastoDaImagem(v, est);
    if (g.usado < melhor.usado) melhor = { v, menor: v0, ...g };
  }
  return { qr: melhor.v === v0 ? menor : faz(texto, 'H', melhor.v), nivel: 'H', gasto: melhor };
}

/* ==========================================================================
   3) DESENHO
   O mesmo SVG vai para a tela, para o arquivo e para o PNG.
   ========================================================================== */

const FONTE = 'Helvetica, Arial, sans-serif';

/* Largura de um texto em corpo 1. No navegador a página passa a medida real;
   sem ela, uma estimativa folgada. */
const medeAprox = (t) => t.length * 0.6;

/* Fundo, módulos, cantos e imagem, em unidades de módulo. */
function miolo(qr, est, fundo) {
  const n = qr.getModuleCount();
  const m = est.margem;
  const total = n + 2 * m;
  const ehCanto = (r, c) => (r < 7 && (c < 7 || c >= n - 7)) || (r >= n - 7 && c < 7);
  const partes = [];
  if (fundo) partes.push(fundo(total));

  /* Um único path: quadrados vizinhos se fundem sem costura. O ponto tem o
     diâmetro do módulo — menor que isso, o miolo claro entre eles confunde o
     leitor e parte dos códigos deixa de abrir. */
  let d = '';
  for (let r = 0; r < n; r++) {
    for (let c = 0; c < n; c++) {
      if (!qr.isDark(r, c) || ehCanto(r, c)) continue;
      const x = m + c, y = m + r;
      if (est.modulos === 'ponto') d += `M${x} ${y + 0.5}a.5 .5 0 1 0 1 0a.5 .5 0 1 0-1 0z`;
      else if (est.modulos === 'arredondado') {
        d += `M${f(x + 0.3)} ${y}h.4a.3 .3 0 0 1 .3 .3v.4a.3 .3 0 0 1-.3 .3h-.4a.3 .3 0 0 1-.3-.3v-.4a.3 .3 0 0 1 .3-.3z`;
      } else d += `M${x} ${y}h1v1h-1z`;
    }
  }
  if (d) partes.push(`<path d="${d}" fill="${est.frente}"/>`);

  for (const [r, c] of [[0, 0], [0, n - 7], [n - 7, 0]]) {
    const x = m + c, y = m + r;
    if (est.olhos === 'circular') {
      partes.push(`<circle cx="${x + 3.5}" cy="${y + 3.5}" r="3" fill="none" stroke="${est.frente}" stroke-width="1"/>`
        + `<circle cx="${x + 3.5}" cy="${y + 3.5}" r="1.5" fill="${est.frente}"/>`);
    } else {
      const [fora, dentro] = est.olhos === 'arredondado' ? [1.8, 0.75] : [0, 0];
      partes.push(`<rect x="${x + 0.5}" y="${y + 0.5}" width="6" height="6" rx="${fora}" fill="none" stroke="${est.frente}" stroke-width="1"/>`
        + `<rect x="${x + 2}" y="${y + 2}" width="3" height="3" rx="${dentro}" fill="${est.frente}"/>`);
    }
  }

  if (est.logo) {
    const cx = caixaLogo(n, est);
    if (est.respiro) {
      // Sobre fundo transparente o respiro precisa de cor própria, senão os
      // módulos apareceriam atrás de uma imagem com transparência.
      partes.push(`<rect x="${f(cx.padX)}" y="${f(cx.padY)}" width="${f(cx.padL)}" height="${f(cx.padA)}" `
        + `rx="${f(Math.min(cx.padL, cx.padA) * 0.16)}" fill="${est.transparente ? '#FFFFFF' : est.fundo}"/>`);
    }
    partes.push(`<image href="${est.logo}" xlink:href="${est.logo}" x="${f(cx.imgX)}" y="${f(cx.imgY)}" `
      + `width="${f(cx.imgL)}" height="${f(cx.imgA)}" preserveAspectRatio="xMidYMid meet"/>`);
  }
  return { total, svg: partes.join('') };
}

/* Só quadrados: crispEdges evita a franja cinza entre módulos vizinhos. Com
   curvas ele desliga o antisserrilhado, e o contorno sai escadeado. */
const nitidez = (est) => (est.modulos === 'quadrado' && est.olhos === 'quadrado'
  ? ' shape-rendering="crispEdges"' : '');

/* Medidas do desenho em módulos: a largura é a da malha com margem, e a altura
   cresce quando há legenda. */
export function medidas(qr, est, mede = medeAprox) {
  const total = qr.getModuleCount() + 2 * est.margem;
  const legenda = (est.legenda || '').trim();
  if (!legenda) return { largura: total, altura: total, legenda: '', corpo: 0 };
  const corpo = Math.min(total * 0.085, (total * 0.92) / Math.max(0.1, mede(legenda)));
  return { largura: total, altura: total + corpo * 1.7, legenda, corpo };
}

export function montaSvg(qr, est, { resumo = '', px = 0, mede = medeAprox } = {}) {
  const { largura, altura, legenda, corpo } = medidas(qr, est, mede);
  const fundo = est.transparente ? null
    : () => `<rect width="${largura}" height="${f(altura)}" fill="${est.fundo}"/>`;
  const texto = legenda
    ? `<text x="${largura / 2}" y="${f(largura + corpo * 0.75)}" text-anchor="middle" font-family="${FONTE}" `
      + `font-weight="700" font-size="${f(corpo)}" fill="${est.frente}">${esc(legenda)}</text>` : '';
  const dim = px ? ` width="${px}" height="${f((px * altura) / largura)}"` : '';
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" `
    + `viewBox="0 0 ${largura} ${f(altura)}"${dim}${nitidez(est)} role="img">`
    + `<title>QR code${resumo ? `: ${esc(resumo.slice(0, 120))}` : ''}</title>`
    + miolo(qr, est, fundo).svg + texto + `</svg>`;
}

/* --------------------------------------------------------------------------
   Tamanho no papel. Regra prática: o lado do código (com a margem) deve ter um
   décimo da distância de leitura, para uma malha de 33 módulos com margem; malha
   mais densa pede um código maior, na mesma proporção.
   -------------------------------------------------------------------------- */
const MALHA_BASE = 33;
export const ladoPara = (distanciaCm, total) => Math.max(2, (distanciaCm / 10) * (total / MALHA_BASE));
export const alcanceDe = (ladoCm, total) => ladoCm * 10 * (MALHA_BASE / total);

/* --------------------------------------------------------------------------
   A folha A4 com vários códigos. Cada página é um SVG em milímetros, então a
   tela mostra em qualquer largura exatamente o que sai no papel.
   -------------------------------------------------------------------------- */
export const FOLHA = { larg: 190, alt: 276 };      // A4 menos 1 cm de margem
const ENTRE = 6;                                    // respiro lateral da célula

/* Quebra a legenda em até duas linhas; a sobra termina em reticências. */
function duasLinhas(texto, largura, mede) {
  const linhas = [];
  let atual = '';
  for (const p of texto.split(/\s+/)) {
    const tenta = atual ? `${atual} ${p}` : p;
    if (mede(tenta) <= largura || !atual) atual = tenta;
    else { linhas.push(atual); atual = p; }
  }
  if (atual) linhas.push(atual);
  const corta = (l) => {
    if (mede(l) <= largura) return l;
    let s = l;
    while (s.length > 1 && mede(`${s}…`) > largura) s = s.slice(0, -1);
    return `${s.trimEnd()}…`;
  };
  if (linhas.length > 2) return [corta(linhas[0]), corta(`${linhas.slice(1).join(' ')}`)];
  return linhas.map(corta);
}

export function gradeDaFolha(ladoCm, { titulo = '', legendas = true } = {}) {
  const lado = ladoCm * 10;
  const topo = titulo.trim() ? 14 : 0;
  const celL = lado + ENTRE;
  const celA = lado + (legendas ? 13 : ENTRE);
  const colunas = Math.max(1, Math.floor(FOLHA.larg / celL));
  const linhas = Math.max(1, Math.floor((FOLHA.alt - topo) / celA));
  return { lado, topo, celL, celA, colunas, linhas, porPagina: colunas * linhas };
}

/* `itens`: [{ qr, legenda }]. Devolve um SVG por página. */
export function montaFolhas(itens, est, { ladoCm = 5, titulo = '', corte = true, mede = medeAprox } = {}) {
  const legendas = itens.some((i) => i.legenda);
  const g = gradeDaFolha(ladoCm, { titulo, legendas });
  const x0 = (FOLHA.larg - g.colunas * g.celL) / 2;
  const corpo = 3.6;
  const paginas = [];
  for (let p = 0; p < itens.length; p += g.porPagina) {
    const partes = [];
    if (titulo.trim()) {
      const t = titulo.trim();
      const tam = Math.min(6.4, (FOLHA.larg * 0.96) / Math.max(0.1, mede(t)));
      partes.push(`<text x="${FOLHA.larg / 2}" y="7" text-anchor="middle" font-family="${FONTE}" font-weight="700" font-size="${f(tam)}" fill="#1C1917">${esc(t)}</text>`);
    }
    itens.slice(p, p + g.porPagina).forEach((item, i) => {
      const x = x0 + (i % g.colunas) * g.celL;
      const y = g.topo + Math.floor(i / g.colunas) * g.celA;
      if (corte) {
        partes.push(`<rect x="${f(x)}" y="${f(y)}" width="${f(g.celL)}" height="${f(g.celA)}" fill="none" stroke="#A8A29E" stroke-width=".2" stroke-dasharray="1.6 1.4"/>`);
      }
      const base = { ...est, legenda: '' };
      const { total, svg } = miolo(item.qr, base, est.transparente ? null
        : (t) => `<rect width="${t}" height="${t}" fill="${est.fundo}"/>`);
      partes.push(`<svg x="${f(x + ENTRE / 2)}" y="${f(y + ENTRE / 2)}" width="${g.lado}" height="${g.lado}" viewBox="0 0 ${total} ${total}"${nitidez(est)}>${svg}</svg>`);
      if (item.legenda) {
        duasLinhas(item.legenda, (g.celL - 3) / corpo, mede).forEach((l, k, todas) => {
          const yl = y + ENTRE / 2 + g.lado + (todas.length > 1 ? 3.4 : 5.4) + k * 4.1;
          partes.push(`<text x="${f(x + g.celL / 2)}" y="${f(yl)}" text-anchor="middle" font-family="${FONTE}" font-weight="700" font-size="${corpo}" fill="#1C1917">${esc(l)}</text>`);
        });
      }
    });
    paginas.push(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" viewBox="0 0 ${FOLHA.larg} ${FOLHA.alt}" role="img" aria-label="Página ${paginas.length + 1} da folha de códigos">${partes.join('')}</svg>`);
  }
  return paginas;
}

/* ==========================================================================
   4) ENSAIOS
   Recebem a imagem do código em RGBA ({ data, w, h }, `modulo` px por módulo) e
   devolvem outra, estragada de um jeito conhecido. Sem sorteio de verdade: o
   mesmo código passa ou falha sempre igual.
   ========================================================================== */
const nova = (w, h) => ({ data: new Uint8ClampedArray(w * h * 4).fill(255), w, h });

function amostra(im, x, y, fora) {
  if (x < 0 || y < 0 || x > im.w - 1 || y > im.h - 1) return fora;
  const x0 = Math.floor(x), y0 = Math.floor(y);
  const x1 = Math.min(im.w - 1, x0 + 1), y1 = Math.min(im.h - 1, y0 + 1);
  const fx = x - x0, fy = y - y0;
  const p = (a, b, k) => im.data[(b * im.w + a) * 4 + k];
  return [0, 1, 2].map((k) => (p(x0, y0, k) * (1 - fx) + p(x1, y0, k) * fx) * (1 - fy)
    + (p(x0, y1, k) * (1 - fx) + p(x1, y1, k) * fx) * fy);
}

/* Cada pixel novo é a média dos que ele cobre — é o que a câmera faz. */
function reduz(im, k) {
  const s = nova(Math.max(1, Math.floor(im.w * k)), Math.max(1, Math.floor(im.h * k)));
  for (let y = 0; y < s.h; y++) {
    const ya = Math.floor(y / k), yb = Math.min(im.h, Math.max(ya + 1, Math.floor((y + 1) / k)));
    for (let x = 0; x < s.w; x++) {
      const xa = Math.floor(x / k), xb = Math.min(im.w, Math.max(xa + 1, Math.floor((x + 1) / k)));
      const soma = [0, 0, 0];
      for (let j = ya; j < yb; j++) for (let i = xa; i < xb; i++) {
        for (let c = 0; c < 3; c++) soma[c] += im.data[(j * im.w + i) * 4 + c];
      }
      const q = (yb - ya) * (xb - xa);
      for (let c = 0; c < 3; c++) s.data[(y * s.w + x) * 4 + c] = soma[c] / q;
    }
  }
  return s;
}

/* Sobre uma mesa escura, girado e com a perspectiva de quem não está de frente. */
function inclina(im, graus) {
  const a = (graus * Math.PI) / 180;
  const lado = Math.ceil(Math.max(im.w, im.h) * 1.35);
  const s = nova(lado, lado);
  const cos = Math.cos(a), sen = Math.sin(a), mesa = [92, 84, 76];
  for (let y = 0; y < lado; y++) for (let x = 0; x < lado; x++) {
    const dx = x - lado / 2, dy = y - lado / 2;
    const w = 1 + (0.16 * dy) / lado;               // o topo fica mais longe
    const u = (dx * cos + dy * sen) * w + im.w / 2, v = (-dx * sen + dy * cos) * w + im.h / 2;
    const c = amostra(im, u, v, mesa);
    for (let k = 0; k < 3; k++) s.data[(y * lado + x) * 4 + k] = c[k];
  }
  return s;
}

/* Pouca luz: o branco cai, o preto sobe, e entra o granulado do sensor. */
function escurece(im) {
  const s = nova(im.w, im.h);
  let g = 7;
  for (let i = 0; i < im.w * im.h; i++) {
    g = (g * 48271) % 2147483647;
    const ruido = ((g / 2147483647) - 0.5) * 26;
    const sombra = 1 - 0.35 * ((i % im.w) / im.w);
    for (let c = 0; c < 3; c++) s.data[i * 4 + c] = (34 + im.data[i * 4 + c] * 0.36) * sombra + ruido;
  }
  return s;
}

/* Um risco de caneta e um de dobra, cada um com a largura de um módulo. */
function risca(im, modulo) {
  const s = { data: new Uint8ClampedArray(im.data), w: im.w, h: im.h };
  const lado = im.w;
  for (let y = 0; y < Math.min(im.h, lado); y++) for (let x = 0; x < lado; x++) {
    const caneta = Math.abs(y - (0.36 * lado + 0.12 * x)) < modulo * 0.45 && x > lado * 0.3 && x < lado * 0.9;
    const dobra = Math.abs(x - (0.66 * lado + 0.05 * y)) < modulo * 0.45;
    if (!caneta && !dobra) continue;
    for (let c = 0; c < 3; c++) s.data[(y * im.w + x) * 4 + c] = caneta ? 40 : 238;
  }
  return s;
}

/* Cada ensaio tem mais de uma tomada: a câmera também tenta vários quadros, e
   basta um deles abrir. */
export const ENSAIOS = [
  { id: 'perto',  nome: 'De perto',              tomadas: (im) => [() => im, () => reduz(im, 0.83)] },
  { id: 'longe',  nome: 'De longe',              tomadas: (im, m) => [3.3, 2.7, 3.8].map((p) => () => reduz(im, p / m)) },
  { id: 'torto',  nome: 'Torto, em mesa escura', tomadas: (im) => [9, 17, -13].map((g) => () => inclina(im, g)) },
  { id: 'escuro', nome: 'Com pouca luz',         tomadas: (im) => [() => escurece(im), () => escurece(reduz(im, 0.7))] },
  { id: 'risco',  nome: 'Riscado e dobrado',     tomadas: (im, m) => [() => risca(im, m), () => reduz(risca(im, m), 0.7)] },
];
