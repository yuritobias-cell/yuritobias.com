/* As folhas A4 de Planificações para Imprimir: a planificação na maior escala que couber
   (ou na medida pedida), com abas numeradas, cabeçalho e rodapé; as duas folhas sobre o
   cubo; e a tabela de respostas. Cada função devolve a lista de itens em milímetros que
   pdf.js transforma em PDF ou em SVG — a pré-visualização, a impressão e os dois
   downloads saem do mesmo desenho. */
import { organizaRede, anguloInterno, caixa } from './planificacao.js';
import { corDe } from './poliedros-catalogo.js';
import { arestas, dist, volumeOrientado, rng } from './poliedros.js';
import { REDES_CUBO, QUASE_CUBO, posicoes, tamanho, bloco, facesDoCubo, montaCubo } from './redes-cubo.js';
import { larguraTexto } from './pdf.js';

export const MARGEM = 10;           // mm, em cada borda da A4
const TOPO_REDE = 6;                // mm entre o cabeçalho e a rede
const RODAPE = 9;                   // mm reservados embaixo
const L = 210 - 2 * MARGEM;
const ABA = 9;                      // mm: abas mais largas que isso só gastam papel
const ENTRE = 7;                    // mm entre duas cópias na mesma folha

const cinza = '#555555', tinta = '#1a1a1a';
const cm = (v) => v.toLocaleString('pt-BR', { maximumFractionDigits: 1 });
const cm1 = (v) => v.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const cmDe = (v) => `${[].concat(v).map(cm).join(' e ')} cm`;

/** Cor clara da face: a cor do papel misturada com branco. */
function clara(hex, f = 0.42) {
  const h = hex.replace('#', '');
  const c = [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
  return '#' + c.map((v) => Math.round(255 - (255 - v) * f).toString(16).padStart(2, '0')).join('');
}

/* ==========================================================================
   Medidas do sólido (nas unidades dele)
   ========================================================================== */
const area2 = (p) => Math.abs(p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0)) / 2;

function medidas(M) {
  if (M.redondo) return M.redondo.medidas(M.params);
  const { V, F } = M.solido, { id, parametrico } = M.entrada, A = (i, j) => dist(V[i], V[j]);
  const altura = () => {               // distância do último vértice ao plano da base (face 0)
    const [a, b, c] = F[0].map((i) => V[i]);
    const u = b.map((x, i) => x - a[i]), v = c.map((x, i) => x - a[i]);
    const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const w = V.at(-1).map((x, i) => x - a[i]);
    return Math.abs(n[0] * w[0] + n[1] * w[1] + n[2] * w[2]) / Math.hypot(...n);
  };
  if (parametrico) return [['aresta da base', A(0, 1)], ['altura', altura()]];
  if (id === 'paralelepipedo') return [['comprimento', A(0, 1)], ['largura', A(1, 2)], ['altura', altura()]];
  if (id === 'tronco-piramide') return [['arestas das bases', [A(0, 1), A(4, 5)]], ['altura', altura()]];
  if (id === 'terco-cubo') return [['aresta da base e altura', A(0, 1)]];
  const e = arestas(M.solido).map((x) => A(x.a, x.b)), maior = Math.max(...e);
  return [[maior - Math.min(...e) < 1e-6 ? 'aresta' : 'maior aresta', maior]];
}

/** Contagens, área e volume de uma folha já montada, em cm, cm² e cm³. */
export function numeros(M, escala) {
  const k = escala / 10;
  const med = medidas(M).map(([rot, v]) => [rot, Array.isArray(v) ? v.map((x) => x * k) : v * k]);
  if (M.redondo) {
    const { lateral, total, volume } = M.redondo;
    return { med, lateral: lateral ? lateral(M.params) * k * k : null, total: total(M.params) * k * k, volume: volume(M.params) * k ** 3 };
  }
  const s = M.solido;
  return {
    med, V: s.V.length, A: arestas(s).length, F: s.F.length,
    total: organizaRede(M).polys.reduce((t, p) => t + area2(p), 0) * k * k, volume: Math.abs(volumeOrientado(s)) * k ** 3,
  };
}

/* ==========================================================================
   A rede como peça: { faces, abas, dobras, cortes, rotulos }, como em redondos.js
   ========================================================================== */
function pecaDaRede(R, M, op, k) {
  const abas = op.abas;
  const q = {
    faces: R.polys.map((pts, f) => ({ pts, papel: M.solido.papel[f] })),
    abas: abas ? R.abas.map(([a, b, c, d]) => [b, c, d, a]) : [],     // o lado preso é o que fecha
    dobras: abas ? [...R.vincos, ...R.vincosDeAba] : R.vincos,
    cortes: abas ? R.cortesLivres : R.cortes,
    rotulos: [],
  };
  if (!op.numeros) return q;
  /* o mesmo número na aba e na aresta onde ela entra; na aba fina demais, o número vai
     para dentro da face, junto da dobra */
  const naFace = ({ k: f, seg: [a, b] }, n) => {
    const c = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // num bico fino o número escorrega para a ponta larga da aresta e diminui, para não encostar no vizinho
    const p = R.polys[f], i = p.indexOf(a), [ga, gb] = [anguloInterno(p, i), anguloInterno(p, (i + 1) % p.length)];
    const t = ga < 45 && gb > ga + 15 ? 0.66 : gb < 45 && ga > gb + 15 ? 0.34 : 0.5;
    const vao = t === 0.5 ? Infinity : 0.66 * c * Math.sin((Math.min(ga, gb) * Math.PI) / 180);
    const tam = Math.max(1.8, Math.min(3, c * k * 0.28, vao * k * 0.34)), d = (tam * 0.95) / k;
    return { p: [a[0] + (b[0] - a[0]) * t - ((b[1] - a[1]) / c) * d, a[1] + (b[1] - a[1]) * t + ((b[0] - a[0]) / c) * d], tam, txt: n };
  };
  R.pares.forEach((par, i) => {
    const n = String(i + 1);
    for (let j = 0; j < 2; j++) {
      if (abas && j === par.lado) {
        const [a, b, c, d] = par.aba, w = Math.abs((c[0] - a[0]) * (b[1] - a[1]) - (c[1] - a[1]) * (b[0] - a[0])) / Math.hypot(b[0] - a[0], b[1] - a[1]);
        const tam = Math.min(3, w * k * 0.68, Math.hypot(b[0] - a[0], b[1] - a[1]) * k * 0.28);
        // no meio da base da aba e do topo, um pouco puxado para a base, que é mais larga
        const p = [0, 1].map((e) => ((a[e] + b[e]) / 2) * 0.54 + ((c[e] + d[e]) / 2) * 0.46);
        if (tam >= 1.8) { q.rotulos.push({ p, tam, txt: n }); continue; }
      }
      q.rotulos.push(naFace(par.segs[j], n));
    }
  });
  return q;
}
const giraPeca = (q, ang) => {
  if (!ang) return q;
  const c = Math.cos(ang), s = Math.sin(ang), g = ([x, y]) => [x * c - y * s, x * s + y * c], l = (z) => z.map((p) => p.map(g));
  return { faces: q.faces.map((f) => ({ ...f, pts: f.pts.map(g) })), abas: l(q.abas), dobras: l(q.dobras), cortes: l(q.cortes), rotulos: q.rotulos.map((r) => ({ ...r, p: g(r.p) })) };
};

/** A peça na maior escala que cabe em w × h: escolhe a arrumação e o giro. */
function encaixa(M, op, w, h) {
  const base = M.redondo ? null : organizaRede(M);
  const formas = (k) => {              // peças desenhadas para k mm por unidade
    if (M.redondo) return M.redondo.formas(M.params, 1 / k, op.abas);
    return [op.abas ? organizaRede(M, { larguraAba: ABA / k }) : base];
  };
  const contorno = (f) => (M.redondo ? [...f.faces.flatMap((x) => x.pts), ...f.abas.flat()] : [...f.polys.flat(), ...(op.abas ? f.abas.flat() : [])]);
  // girada de lado só quando compensa: em pé ou deitada, a folha é mais fácil de ler
  const reta = M.redondo && !op.abas ? 1.35 : 1.1;
  const mede = (k, passo = 3) => {
    let m = null;
    for (const f of formas(k)) {
      const pts = contorno(f);
      for (let g = 0; g < 180; g += passo) {
        const a = (g * Math.PI) / 180, c = Math.cos(a), s = Math.sin(a);
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        for (const [x, y] of pts) {
          const u = x * c - y * s, v = x * s + y * c;
          if (u < x0) x0 = u; if (u > x1) x1 = u; if (v < y0) y0 = v; if (v > y1) y1 = v;
        }
        const cabe = Math.min(w / (x1 - x0), h / (y1 - y0));
        const nota = cabe * (g % 90 ? 1 : reta);
        if (!m || nota > m.nota + 1e-9) m = { nota, cabe, f, ang: a };
      }
    }
    return m;
  };
  const peca = (m, k) => giraPeca(M.redondo ? m.f : pecaDaRede(m.f, M, op, k), m.ang);

  /* As abas têm largura de papel, então a peça depende da escala: refaz até firmar. A que
     vale é a última, desenhada para a escala em que será impressa. */
  let k0 = mede(1e-6 * w).cabe, maior = mede(k0);
  for (let i = 0; i < 6 && Math.abs(maior.cabe - k0) > 1e-3 * k0; i++) { k0 = maior.cabe; maior = mede(k0); }
  const ref = M.redondo ? M.redondo.referencia(M.params) : base.maiorAresta;
  const pedida = op.real ? 10 : op.aresta ? (op.aresta * 10) / ref : null;
  if (pedida) {
    // em pé ou deitada, se couber; de lado, só se for o jeito
    for (const m of [mede(pedida, 90), mede(pedida)]) {
      if (m.cabe >= pedida * (1 - 1e-9)) return { k: pedida, peca: peca(m, pedida), ref };
    }
  }
  // no maior tamanho, a medida desce até o milímetro: o que está escrito é o que está desenhado
  const k = Math.max(1, Math.floor(maior.cabe * ref + 1e-6)) / ref;
  return { k: Math.min(k, maior.cabe), peca: peca(maior, k), ref, reduzida: !!pedida };
}

/** Desenha a peça centrada no retângulo. O y dela cresce para cima e o da folha, para
    baixo: inverter mantém a vista de fora. */
function pinta(itens, peca, k, { x, y, w, h }, cor) {
  const b = caixa([...peca.faces.flatMap((f) => f.pts), ...peca.abas.flat()]);
  const ox = x + (w - (b[2] - b[0]) * k) / 2, oy = y + (h - (b[3] - b[1]) * k) / 2;
  const P = ([px, py]) => [ox + (px - b[0]) * k, oy + (b[3] - py) * k];
  const aberta = (pts, stroke, esp, dash) => itens.push({ t: 'poly', aberta: true, pts: pts.map(P), fill: null, stroke, w: esp, dash });
  if (cor) for (const a of peca.abas) itens.push({ t: 'poly', pts: a.map(P), fill: '#EEEEEE', stroke: null, w: 0 });
  // o contorno da aba é corte, menos o lado preso à face (do último ponto ao primeiro), que é dobra
  for (const a of peca.abas) aberta(a, '#222222', 0.3);
  if (cor) for (const f of peca.faces) itens.push({ t: 'poly', pts: f.pts.map(P), fill: clara(corDe(f.papel)), stroke: null, w: 0 });
  for (const d of peca.dobras) aberta(d, '#333333', 0.25, [1.8, 1.2]);
  for (const c of peca.cortes) aberta(c, '#000000', 0.35);
  for (const r of peca.rotulos) {
    const [px, py] = P(r.p);
    itens.push({ t: 'text', x: px, y: py + r.tam * 0.36, size: r.tam, txt: r.txt, ancora: 'middle', cor: '#333333' });
  }
}

/* ==========================================================================
   Cabeçalho e rodapé
   ========================================================================== */
const linha = (x0, x1, y) => ({ t: 'line', a: [x0, y + 0.6], b: [x1, y + 0.6], stroke: '#888888', w: 0.25 });

/** Quebra um texto nas linhas que ele precisa para caber na largura da folha. */
function quebra(txt, tam) {
  const out = [''];
  for (const p of txt.split(' ')) {
    const t = out.at(-1) ? `${out.at(-1)} ${p}` : p;
    if (out.at(-1) && larguraTexto(t) * tam > L) out.push(p); else out[out.length - 1] = t;
  }
  return out;
}

function cabecalho(itens, titulo, linhas, op) {
  let y = MARGEM + 6;
  itens.push({ t: 'text', x: MARGEM, y, size: 6, txt: titulo, bold: true, cor: tinta });
  for (const l of linhas.filter(Boolean)) {
    if (typeof l === 'string') {
      quebra(l, 3.1).forEach((txt, i) => { y += i ? 4.4 : 5.2; itens.push({ t: 'text', x: MARGEM, y, size: 3.1, txt, cor: cinza }); });
      continue;
    }
    // campos para o aluno completar: [rótulo, espaço em mm, unidade]
    y += 7.4;
    let x = MARGEM;
    for (const [rot, esp, un] of l) {
      itens.push({ t: 'text', x, y, size: 3.1, txt: rot, cor: tinta });
      x += larguraTexto(rot) * 3.1 + 1.2;
      itens.push(linha(x, x + esp, y));
      x += esp + 1;
      if (un) { itens.push({ t: 'text', x, y, size: 3.1, txt: un, cor: tinta }); x += larguraTexto(un) * 3.1 + 1; }
      x += 3.2;
    }
  }
  if (op.aluno) {
    y += 8;
    let x = MARGEM;
    for (const [rot, larg] of [['Nome', 112], ['Turma', 30], ['Data', 30]]) {
      itens.push({ t: 'text', x, y, size: 2.9, txt: rot, bold: true, cor: cinza });
      itens.push(linha(x + larguraTexto(rot, true) * 2.9 + 1.5, x + larg, y));
      x += larg + 4;
    }
  }
  y += 3;
  itens.push({ t: 'line', a: [MARGEM, y], b: [210 - MARGEM, y], stroke: '#cccccc', w: 0.25 });
  return y;
}
function rodape(itens, direita = 'Imprima em A4 com escala 100% para as medidas valerem') {
  const y = 297 - MARGEM;
  itens.push({ t: 'text', x: MARGEM, y, size: 2.5, txt: 'Planificações para Imprimir · yuritobias.com', cor: '#888888' });
  itens.push({ t: 'text', x: 210 - MARGEM, y, size: 2.5, txt: direita, cor: '#888888', ancora: 'end' });
}

/* ==========================================================================
   A folha de uma planificação
   ========================================================================== */
const GRADES = { 1: [[1, 1]], 2: [[1, 2], [2, 1]], 4: [[2, 2]] };

/**
 * @param M   sólido montado: monta() do catálogo ou montaRedondo()
 * @param op  { cor: 'cor' | 'branco', abas, numeros, aluno, copias: 1 | 2 | 4,
 *              aresta: null | cm, real: a unidade do sólido já é o centímetro,
 *              contagem: 'escrita' | 'completar' | 'nada' }
 * @returns   { itens, escala (mm por unidade), arestaCm, reduzida }
 */
export function folhaDaPlanificacao(M, op) {
  const itens = [], contagem = op.contagem || 'escrita', red = M.redondo;
  const temNumero = op.abas && op.numeros && !(red && red.id === 'esfera');
  const como = 'Recorte na linha contínua e dobre na tracejada';
  const instrucao = red && red.id === 'esfera'
    ? 'Recorte os gomos sem separar o meio, feche a faixa pela aba e una as pontas em cima e embaixo.'
    : red && op.abas ? `${como}; os dentes são colados por dentro das bases${temNumero ? ' de mesmo número' : ''}.`
      : como + (temNumero ? '; cada aba é colada por dentro, sob a aresta de mesmo número.' : op.abas ? '; cole as abas por dentro.' : '.');
  const completar = contagem !== 'completar' ? null
    : red ? [...(red.lateral ? [['Área lateral', 24, 'cm²']] : []), ['Área total', 24, 'cm²'], ['Volume', 24, 'cm³']]
      : [['Vértices', 10], ['Arestas', 10], ['Faces', 10], ['V – A + F =', 10], ['Área total', 16, 'cm²'], ['Volume', 16, 'cm³']];

  /* As medidas dependem da escala, que depende do espaço que o cabeçalho deixa: ele é
     montado com o texto vazio, e o texto entra no fim, na mesma linha. */
  const y = cabecalho(itens, M.nome, [' ', instrucao, red && red.aviso, completar], op) + TOPO_REDE;
  const area = { x: MARGEM, y, w: L, h: 297 - MARGEM - RODAPE - y };
  const grade = GRADES[op.copias || 1].map(([cols, lins]) => {
    const w = (area.w - ENTRE * (cols - 1)) / cols, h = (area.h - ENTRE * (lins - 1)) / lins;
    return { cols, lins, w, h, e: encaixa(M, op, w, h) };
  }).sort((a, b) => b.e.k - a.e.k)[0];
  const { k, peca, ref, reduzida } = grade.e;

  const n = numeros(M, k);
  const partes = contagem === 'escrita' && !red ? [`${n.V} vértices`, `${n.A} arestas`, `${n.F} faces`] : [];
  itens[1].txt = [...partes, ...n.med.map(([rot, v]) => `${rot}: ${cmDe(v)}`)].join(' · ') +
    (reduzida ? ` (reduzida${op.aresta ? ` — ${cm(op.aresta)} cm não cabe na folha` : ': as medidas pedidas não cabem na folha'})` : '');

  for (let i = 0; i < grade.cols * grade.lins; i++) {
    const c = i % grade.cols, l = Math.floor(i / grade.cols);
    pinta(itens, peca, k, { x: area.x + c * (grade.w + ENTRE), y: area.y + l * (grade.h + ENTRE), w: grade.w, h: grade.h }, op.cor === 'cor');
  }
  rodape(itens);
  return { itens, escala: k, arestaCm: (ref * k) / 10, reduzida: !!reduzida };
}

/* ==========================================================================
   O cubo: as 11 planificações e "monta ou não monta?"
   ========================================================================== */
const CORES_OPOSTAS = ['#E08A5E', '#5FA39B', '#9682C9'];

/** Uma figura de quadrados centrada em (cx, cy); `cor(i)` pinta o quadrado i. */
function figura(itens, c, cx, cy, lado, cor = () => null) {
  const [w, h] = tamanho(c), x0 = cx - (w * lado) / 2, y1 = cy + (h * lado) / 2;
  const tem = new Set(c.map(([x, y]) => `${x},${y}`)), dobras = [], cortes = [];
  c.forEach(([x, y], i) => {
    const X = x0 + x * lado, Y = y1 - (y + 1) * lado, f = cor(i);
    if (f) itens.push({ t: 'poly', pts: [[X, Y], [X + lado, Y], [X + lado, Y + lado], [X, Y + lado]], fill: f, stroke: null, w: 0 });
    const lados = [[1, 0, X + lado, Y, X + lado, Y + lado], [-1, 0, X, Y, X, Y + lado], [0, 1, X, Y, X + lado, Y], [0, -1, X, Y + lado, X + lado, Y + lado]];
    for (const [dx, dy, a, b, d, e] of lados) {
      if (!tem.has(`${x + dx},${y + dy}`)) cortes.push([a, b, d, e]);
      else if (dx + dy > 0) dobras.push([a, b, d, e]);
    }
  });
  for (const [a, b, d, e] of dobras) itens.push({ t: 'line', a: [a, b], b: [d, e], stroke: '#333333', w: 0.25, dash: [1.8, 1.2] });
  itens.push({ t: 'segs', segs: cortes, stroke: '#000000', w: 0.35 });
}
const celulas = (y, cols, lins) => {
  const w = L / cols, h = (297 - MARGEM - RODAPE - y) / lins;
  return Array.from({ length: cols * lins }, (_, i) => ({ x: MARGEM + (i % cols) * w, y: y + Math.floor(i / cols) * h, w, h }));
};

/** As 11 numa folha só, para recortar e dobrar sem cola. */
export function folhaDasOnze(op) {
  const itens = [], lado = 12;
  const y = cabecalho(itens, 'As 11 planificações do cubo', [
    `Há 35 maneiras de juntar seis quadrados por lados inteiros; só estas 11 fecham um cubo (aresta: ${cm(lado / 10)} cm).`,
    'Recorte na linha contínua, dobre na tracejada e confira: as seis faces ficam cobertas, sem repetir nenhuma.'], op) + 3;
  celulas(y, 3, 4).slice(0, 11).forEach((q, i) => {
    itens.push({ t: 'text', x: q.x + 1, y: q.y + 5, size: 3.8, txt: `${i + 1}.`, bold: true, cor: tinta });
    const f = facesDoCubo(REDES_CUBO[i]);
    figura(itens, REDES_CUBO[i], q.x + q.w / 2, q.y + q.h / 2 + 2, lado, op.cor === 'cor' ? (j) => clara(CORES_OPOSTAS[f[j] >> 1]) : undefined);
  });
  if (op.cor === 'cor') {
    const q = celulas(y, 3, 4)[11];
    ['Faces da mesma cor ficam', 'opostas no cubo montado.'].forEach((t, i) =>
      itens.push({ t: 'text', x: q.x + q.w / 2, y: q.y + q.h / 2 + i * 4.6, size: 3.1, txt: t, cor: cinza, ancora: 'middle' }));
  }
  rodape(itens);
  return itens;
}

/** Sorteia 12 figuras — de 5 a 7 montam — e devolve a folha do aluno e a de respostas. */
export function folhasMontaCubo(semente, op) {
  const r = rng(semente * 7919 + 17), LADO = 10;
  const embaralha = (l) => l.map((v) => [r(), v]).sort((a, b) => a[0] - b[0]).map((x) => x[1]);
  const n = 5 + Math.floor(r() * 3);
  const figs = embaralha([...embaralha(REDES_CUBO).slice(0, n), ...embaralha(QUASE_CUBO).slice(0, 12 - n)])
    .map((c) => embaralha(posicoes(c).filter((p) => { const [w, h] = tamanho(p); return w <= 5 && h <= 4; }))[0]);

  const folha = (resposta) => {
    const itens = [];
    const y = cabecalho(itens, resposta ? 'Monta ou não monta? — respostas' : 'Monta ou não monta?', resposta ? [
      'Nas que montam, faces da mesma cor ficam opostas no cubo.',
      'Nas que não montam, em vermelho: os quadrados que cairiam na mesma face, ou os quatro em volta de um ponto, onde não há como dobrar.',
    ] : ['Imagine cada figura dobrada nas linhas tracejadas. Quais fecham um cubo? Marque com um X.',
      'Se ficar em dúvida, copie a figura em papel quadriculado, recorte e dobre.'], { aluno: op.aluno && !resposta }) + 3;
    celulas(y, 3, 4).forEach((q, i) => {
      const c = figs[i], sim = montaCubo(c), f = facesDoCubo(c), b = bloco(c);
      const errado = (j) => (b ? b.some(([x, yy]) => x === c[j][0] && yy === c[j][1]) : f.filter((v) => v === f[j]).length > 1);
      itens.push({ t: 'text', x: q.x + 1, y: q.y + 5, size: 3.8, txt: `${'abcdefghijkl'[i]})`, bold: true, cor: tinta });
      figura(itens, c, q.x + q.w / 2, q.y + q.h / 2 - 1, LADO, resposta ? (j) => (sim ? clara(CORES_OPOSTAS[f[j] >> 1]) : errado(j) ? '#E9A79B' : null) : undefined);
      const yr = q.y + q.h - 4;
      if (resposta) itens.push({ t: 'text', x: q.x + q.w / 2, y: yr, size: 3.4, txt: sim ? 'Monta' : 'Não monta', bold: true, cor: sim ? '#1B4F4F' : '#A8442B', ancora: 'middle' });
      else [['monta', 0.26], ['não monta', 0.56]].forEach(([t, fr]) => {
        const x = q.x + q.w * fr;
        itens.push({ t: 'poly', pts: [[x, yr - 3], [x + 3.4, yr - 3], [x + 3.4, yr + 0.4], [x, yr + 0.4]], fill: null, stroke: '#666666', w: 0.25 },
          { t: 'text', x: x + 4.8, y: yr - 0.2, size: 3.1, txt: t, cor: tinta });
      });
    });
    rodape(itens, `Figuras sorteadas · nº ${semente}`);
    return itens;
  };
  return { aluno: folha(false), respostas: folha(true), montam: figs.map(montaCubo) };
}

/* ==========================================================================
   A tabela de respostas: contagens, área e volume de cada folha
   ========================================================================== */
/** `lista`: [{ M, escala }], na ordem das folhas. Devolve uma ou mais páginas. */
export function folhasDeRespostas(lista) {
  const POR_PAGINA = 27, ALT = 8.6, paginas = [];
  const COL = [[0, 'Sólido'], [62, 'V'], [71, 'A'], [80, 'F'], [93, 'V–A+F'], [101, 'Medidas'], [168, 'Área total (cm²)'], [190, 'Volume (cm³)']];
  const cabe = (t, larg, tam) => Math.min(tam, larg / larguraTexto(t));
  for (let p = 0; p < lista.length; p += POR_PAGINA) {
    const itens = [];
    let y = cabecalho(itens, 'Respostas', ['Calculadas com as medidas exatas do desenho. Quem usar as medidas arredondadas do cabeçalho pode chegar a valores um pouco diferentes.'], {}) + 6;
    COL.forEach(([x, t], i) => itens.push({ t: 'text', x: MARGEM + x, y, size: 2.6, txt: t, bold: true, cor: cinza, ancora: i > 5 ? 'end' : i && i < 5 ? 'middle' : 'start' }));
    y += 2.4;
    itens.push({ t: 'line', a: [MARGEM, y], b: [210 - MARGEM, y], stroke: '#888888', w: 0.3 });
    for (const { M, escala } of lista.slice(p, p + POR_PAGINA)) {
      const n = numeros(M, escala), base = y + 5.4;
      const por = (i, t, larg, tam = 3) => itens.push({ t: 'text', x: MARGEM + COL[i][0], y: base, size: cabe(t, larg, tam), txt: t, cor: tinta, ancora: i > 5 ? 'end' : i && i < 5 ? 'middle' : 'start' });
      por(0, M.nome, 56);
      if (!M.redondo) { por(1, String(n.V), 9); por(2, String(n.A), 9); por(3, String(n.F), 9); por(4, String(n.V - n.A + n.F), 9); }
      else for (const i of [1, 2, 3, 4]) por(i, '–', 9);
      por(5, n.med.map(([rot, v]) => `${rot} ${[].concat(v).map(cm).join(' e ')}`).join('; '), 45, 2.8);
      por(6, cm1(n.total), 18);
      por(7, cm1(n.volume), 19);
      y += ALT;
      itens.push({ t: 'line', a: [MARGEM, y], b: [210 - MARGEM, y], stroke: '#dddddd', w: 0.2 });
    }
    rodape(itens, 'Medidas em centímetros');
    paginas.push(itens);
  }
  return paginas;
}
