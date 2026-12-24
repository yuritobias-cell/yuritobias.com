/* ==========================================================================
   OS DESENHOS DO monty-hall, em texto (SVG ou HTML), sem DOM: a árvore de
   possibilidades, o gráfico das frequências, os pontos da turma e a folha.

   Cada desenho recebe a largura em px e sai do tamanho pedido, em vez de ser
   encolhido: no celular a letra continua legível.
   ========================================================================== */
import { txtRac, rac, rMul } from './matematica.js';
import { caminhos, sorteios } from './monty.js';

export const COR = { t: '#00887B', m: '#B5472A', tinta: '#1C1917', leve: '#6B645D', eixo: '#A8A29E', grade: '#ECE7DF' };
export const NOME = { t: 'Trocar', m: 'Manter' };
const FONTE = "font-family=\"'IBM Plex Sans',system-ui,sans-serif\"";

export const inteiro = (x) => x.toLocaleString('pt-BR');
export const porcento = (x, casas = 1) => `${(100 * x).toLocaleString('pt-BR', { maximumFractionDigits: casas })}%`;

const texto = (x, y, t, { cor = COR.tinta, tam = 12.5, anc = 'start', peso = 400, extra = '' } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${tam}" fill="${cor}" text-anchor="${anc}" font-weight="${peso}" ${extra}>${t}</text>`;
const halo = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';
const svg = (W, H, rotulo, corpo) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${rotulo}" ${FONTE}>${corpo}</svg>`;

/* ---------- a árvore ---------- */
export function arvore(cfg, W) {
  const ramos = caminhos(cfg), folhas = ramos.flatMap((r) => r.filhos.map((x) => ({ ...x, ramo: r })));
  const alto = 74, topo = 34, H = topo + alto * folhas.length;
  const largo = W >= 560, x0 = 10, x1 = largo ? W * .24 : 84, x2 = largo ? W * .52 : 196, x3 = largo ? W * .7 : W;
  folhas.forEach((f, i) => { f.y = topo + alto * (i + .5); });
  const s = [], meio = H / 2 + topo / 2;
  const liga = (xa, ya, xb, yb, p) => {
    const mx = xa + (xb - xa) * .52, my = ya + (yb - ya) * .52;
    s.push(`<line x1="${xa.toFixed(1)}" y1="${ya.toFixed(1)}" x2="${xb.toFixed(1)}" y2="${yb.toFixed(1)}" stroke="${COR.eixo}" stroke-width="1.5"/>`);
    s.push(texto(mx, my + 4, txtRac(p), { anc: 'middle', peso: 600, tam: 13, extra: halo }));
  };
  const cab = { cor: COR.leve, tam: 11.5 };
  s.push(texto(x1, 14, '1ª escolha', { ...cab, anc: 'middle' }), texto(x2, 14, 'O apresentador', { ...cab, anc: 'middle' }));
  if (largo) s.push(texto(x3, 14, 'Quem ganha, e em quantas rodadas', cab));
  for (const r of ramos) {
    const meus = folhas.filter((f) => f.ramo === r), y = meus.reduce((a, f) => a + f.y, 0) / meus.length;
    liga(x0, meio, x1 - 24, y, r.p);
    s.push(texto(x1, y + 4, r.nome, { anc: 'middle', peso: 600, tam: 14 }));
    for (const f of meus) {
      const meia = f.faz.length * 3.3 + 6;
      liga(x1 + 24, y, x2 - meia, f.y, f.prob);
      s.push(texto(x2, f.y + 4, f.faz, { anc: 'middle' }));
      const linhas = f.manter === null
        ? [[`${f.nota}: ${txtRac(f.caso)}`, COR.leve]]
        : [['m', f.manter], ['t', f.trocar]].filter(([, v]) => v.n).map(([e, v]) => [`${e === 't' ? 'trocar' : 'manter'} ganha: ${txtRac(rMul(f.caso, v))}`, COR[e]]);
      linhas.forEach(([t, cor], i) => {
        // No celular o resultado vai embaixo do que o apresentador fez; na tela larga, ao lado.
        const y = largo ? f.y + 4 + (i - (linhas.length - 1) / 2) * 18 : f.y + 22 + i * 17;
        const x = largo ? x3 : Math.min(x2, W - t.length * 3.4 - 4);
        s.push(texto(x, y, t, { cor, peso: 600, anc: largo ? 'start' : 'middle' }));
      });
    }
  }
  s.push(`<circle cx="${x0}" cy="${meio}" r="4" fill="${COR.tinta}"/>`);
  return svg(W, H, 'Árvore de possibilidades: primeira escolha, ação do apresentador e quem ganha em cada caso', s.join(''));
}

/* ---------- frequência conforme as rodadas ---------- */
const redondo = (x) => { const p = 10 ** Math.floor(Math.log10(x)); return [1, 2, 5, 10].map((k) => k * p).find((v) => v >= x - 1e-9); };

/** series: { t: [[rodadas, vitórias], …], m: … }. teorico: { t, m } ou null.
    Devolve o SVG e a geometria de que a mira precisa. */
export function convergencia({ W, series, teorico = null, log = false }) {
  const H = W < 480 ? 270 : 320, E = 44, D = 78, T = 14, B = 40;
  const max = Math.max(10, ...['t', 'm'].map((e) => (series[e].length ? series[e][series[e].length - 1][0] : 0)));
  const fim = log ? max : Math.max(10, max);
  const X = (n) => E + (W - E - D) * (log ? Math.log10(Math.max(1, n)) / Math.log10(fim) : n / fim);
  const Y = (p) => T + (H - T - B) * (1 - p);
  const s = [];
  for (let p = 0; p <= 1.001; p += .25) {
    s.push(`<line x1="${E}" x2="${W - D}" y1="${Y(p).toFixed(1)}" y2="${Y(p).toFixed(1)}" stroke="${p ? COR.grade : COR.eixo}" stroke-width="1"/>`);
    s.push(texto(E - 7, Y(p) + 4, `${Math.round(100 * p)}%`, { anc: 'end', cor: COR.leve, tam: 11.5 }));
  }
  const marcas = [];
  if (log) for (let k = 1; k <= fim * 1.0001; k *= 10) marcas.push(k);
  else { const passo = redondo(fim / (W < 480 ? 3 : 5)); for (let k = passo; k <= fim * 1.0001; k += passo) marcas.push(k); }
  for (const k of marcas) {
    s.push(`<line x1="${X(k).toFixed(1)}" x2="${X(k).toFixed(1)}" y1="${Y(0)}" y2="${Y(0) + 4}" stroke="${COR.eixo}"/>`);
    s.push(texto(X(k), Y(0) + 17, inteiro(k), { anc: 'middle', cor: COR.leve, tam: 11.5 }));
  }
  s.push(texto((E + W - D) / 2, H - 5, 'rodadas com decisão', { anc: 'middle', cor: COR.leve, tam: 11.5 }));
  if (teorico) for (const e of ['t', 'm']) s.push(`<line x1="${E}" x2="${W - D}" y1="${Y(teorico[e]).toFixed(1)}" y2="${Y(teorico[e]).toFixed(1)}" stroke="${COR[e]}" stroke-width="1.5" stroke-dasharray="${e === 't' ? '6 5' : '2 4'}"/>`);
  const pontas = [];
  for (const e of ['m', 't']) {
    const v = series[e]; if (!v.length) continue;
    let d = '', px = -9, py = -9;
    v.forEach(([n, g], i) => {
      const x = X(n), y = Y(g / n);
      if (i && i < v.length - 1 && Math.abs(x - px) < .4 && Math.abs(y - py) < .4) return;
      d += `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`; px = x; py = y;
    });
    s.push(`<path d="${d}" fill="none" stroke="${COR[e]}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`);
    s.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4" fill="${COR[e]}" stroke="#fff" stroke-width="2"/>`);
    pontas.push({ e, x: px, y: py });
  }
  // Nomes nas pontas; se as linhas terminam juntas, os nomes se afastam.
  pontas.sort((a, b) => a.y - b.y);
  if (pontas.length === 2 && pontas[1].y - pontas[0].y < 16) { const c = (pontas[0].y + pontas[1].y) / 2; pontas[0].r = c - 8; pontas[1].r = c + 8; }
  for (const p of pontas) s.push(texto(p.x + 9, Math.min(Y(0) - 2, Math.max(T + 8, (p.r ?? p.y) + 4)), NOME[p.e], { peso: 600, extra: halo }));
  return { svg: svg(W, H, 'Frequência de vitórias de trocar e de manter conforme o número de rodadas', s.join('')), X, Y, E, D, T, B, W, H, fim, log };
}

/* ---------- os grupos da turma ---------- */
/** grupos: [{ nome, tv, tj, mv, mj }] (vitórias e rodadas de cada estratégia). */
export function pontosDaTurma({ W, grupos, teorico = null }) {
  const E = W < 480 ? 62 : 74, D = 18, linha = 86, T = 22, X = (p) => E + (W - E - D) * p, H = T + 2 * linha + 34;
  const s = [], marcas = [];
  for (let p = 0; p <= 1.001; p += .25) {
    s.push(`<line x1="${X(p).toFixed(1)}" x2="${X(p).toFixed(1)}" y1="${T}" y2="${T + 2 * linha}" stroke="${COR.grade}"/>`);
    s.push(texto(X(p), T + 2 * linha + 18, `${Math.round(100 * p)}%`, { anc: 'middle', cor: COR.leve, tam: 11.5 }));
  }
  ['t', 'm'].forEach((e, i) => {
    const base = T + linha * (i + 1) - 8;
    s.push(`<line x1="${E}" x2="${W - D}" y1="${base}" y2="${base}" stroke="${COR.eixo}"/>`, texto(E - 10, base - 20, NOME[e], { anc: 'end', peso: 600 }));
    const meus = grupos.filter((g) => g[`${e}j`] > 0).map((g) => ({ nome: g.nome, v: g[`${e}v`], j: g[`${e}j`], x: X(g[`${e}v`] / g[`${e}j`]) })).sort((a, b) => a.x - b.x);
    if (!meus.length) return;
    // Empilha os pontos que cairiam um em cima do outro; com muitos, o passo encolhe para caber.
    const postos = [];
    for (const g of meus) { let k = 0; while (postos.some((q) => q.k === k && Math.abs(q.x - g.x) < 12)) k++; postos.push({ ...g, k }); }
    const passo = Math.min(12, (linha - 34) / Math.max(1, ...postos.map((q) => q.k)));
    if (teorico) s.push(`<line x1="${X(teorico[e]).toFixed(1)}" x2="${X(teorico[e]).toFixed(1)}" y1="${base - linha + 26}" y2="${base}" stroke="${COR.tinta}" stroke-width="1.5" stroke-dasharray="5 4"/>`);
    for (const q of postos) { const y = base - 7 - q.k * passo; s.push(`<circle cx="${q.x.toFixed(1)}" cy="${y.toFixed(1)}" r="5" fill="${COR[e]}" stroke="#fff" stroke-width="1.5"/>`); marcas.push({ e, x: q.x, y, nome: q.nome, v: q.v, j: q.j }); }
    const v = meus.reduce((a, g) => a + g.v, 0), j = meus.reduce((a, g) => a + g.j, 0), x = X(v / j), rot = `turma toda: ${porcento(v / j)}`, m = rot.length * 3.1;
    s.push(`<path d="M${x.toFixed(1)} ${base}l-5 8h10z" fill="${COR[e]}"/>`, texto(Math.max(E + m, Math.min(W - D - m, x)), base - linha + 20, rot, { anc: 'middle', tam: 12, extra: halo }));
  });
  return { svg: svg(W, H, 'Frequência de vitórias de cada grupo, trocando e mantendo', s.join('')), marcas, W, H };
}

/* ---------- a folha para jogar em dupla ---------- */
const linhas = (n, f) => Array.from({ length: n }, (_, i) => f(i)).join('');
const cabeca = (titulo, quem) => `<header><b>${titulo}</b>${quem}</header>`;
const NOMES = '<p class="nomes"><span>Nomes <i></i></span><span>Turma <i></i></span></p>';

/** o: { n, r (rodadas por estratégia), reg, sort, cart, rnd }. Uma <section class="pagina"> por página. */
export function folha({ n, r, reg, sort, cart, rnd }) {
  const p = [], portas = Array.from({ length: n }, (_, i) => i + 1);
  const abre = n === 3 ? 'abre uma das outras, sempre com cabra' : `abre ${n - 2} das outras, todas com cabra`;
  if (reg) {
    const tab = (t) => `<table class="reg ${t}"><caption>${t === 't' ? 'Sempre trocar' : 'Sempre manter'}</caption><thead><tr><th></th><th>1ª escolha</th><th>${n === 3 ? 'Porta aberta' : 'Portas abertas'}</th><th>Porta final</th><th>Ganhou?</th></tr></thead><tbody>${linhas(r, (i) => `<tr><td>${i + 1}</td><td></td><td></td><td></td><td></td></tr>`)}</tbody><tfoot><tr><td colspan="4">Vitórias em ${r} rodadas</td><td></td></tr></tfoot></table>`;
    p.push(`<section class="pagina">${cabeca('Trocar ou manter?', NOMES)}
      <p>Em dupla: um é o apresentador, que sabe onde está o carro, e o outro joga. Há ${n} portas: uma com o carro e ${n - 1} com cabras.</p>
      <ol><li>O jogador escolhe uma porta, que continua fechada.</li><li>O apresentador ${abre}.</li><li>Na primeira tabela o jogador sempre troca de porta. Na segunda, sempre fica com a que escolheu.</li><li>Abram a porta final e marquem o resultado. Na metade das rodadas, troquem de papel.</li></ol>
      <div class="lado">${tab('t')}${tab('m')}</div>
      <ol class="perguntas"><li>Antes de jogar, o que vocês achavam: trocar ajuda, atrapalha ou não faz diferença?<i></i></li><li>Que fração das rodadas vocês ganharam trocando? E mantendo?<i></i></li><li>Juntem os dados da turma. As frações mudaram? Em quais vocês confiam mais, e por quê?<i></i></li><li>Quem sempre mantém só ganha em que situação? Qual é a chance de ela acontecer?<i></i></li></ol></section>`);
  }
  if (sort) {
    const tab = (t, v) => `<table class="sor"><caption>${t === 't' ? 'Sempre trocar' : 'Sempre manter'}</caption><thead><tr><th></th><th>Carro na porta</th><th>Se ele acertar de primeira,<br>deixe fechada a</th></tr></thead><tbody>${v.map((x, i) => `<tr><td>${i + 1}</td><td><b>${x.carro + 1}</b></td><td>${x.fechada + 1}</td></tr>`).join('')}</tbody></table>`;
    p.push(`<section class="pagina">${cabeca('Folha do apresentador', '<p class="nomes">Não mostre ao jogador</p>')}
      <p>Com esta folha não é preciso esconder nada: basta desenhar ${n} portas no papel. O carro já foi sorteado para cada rodada.</p>
      <ol><li>Olhe onde está o carro e espere o jogador escolher.</li><li>Se ele <b>errou</b>, deixe fechadas a porta dele e a do carro e abra ${n === 3 ? 'a outra' : 'as outras'}.</li><li>Se ele <b>acertou</b>, deixe fechadas a porta dele e a da última coluna e abra ${n === 3 ? 'a outra' : 'as outras'}.</li></ol>
      <div class="lado">${tab('t', sorteios(n, r, rnd))}${tab('m', sorteios(n, r, rnd))}</div></section>`);
  }
  if (cart) {
    const carta = (k) => `<div class="carta"><span>${k ? '🐐' : '🚗'}</span><b>${k ? 'CABRA' : 'CARRO'}</b></div>`;
    p.push(`<section class="pagina">${cabeca('Cartas para recortar', `<p class="nomes">4 jogos de ${n} cartas</p>`)}
      <p>Cada linha é um jogo. O apresentador embaralha, olha as cartas e as deixa viradas para baixo: a da esquerda é a porta 1.</p>
      <div class="cartas" style="--n:${n}">${linhas(4, () => portas.map((_, k) => carta(k)).join(''))}</div></section>`);
  }
  return p;
}

/** Total de uma lista de grupos numa estratégia. */
export const total = (grupos, e) => grupos.reduce((a, g) => ({ v: a.v + (g[`${e}v`] || 0), j: a.j + (g[`${e}j`] || 0) }), { v: 0, j: 0 });
export const fracao = (v, j) => (j ? txtRac(rac(v, j)) : '');
