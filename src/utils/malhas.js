/* ==========================================================================
   Malhas para imprimir — a folha A4 e o desenho de cada tipo de malha.

   Vanilla JS, sem DOM: devolve a lista de itens em MILÍMETROS que pdf.js
   transforma em SVG (tela e impressão) e em PDF. O passo pedido é o passo do
   papel, porque nada aqui é medido na tela.

   Malha nova: uma entrada em TIPOS, com `desenha(caixa, op)` → { itens, w, h,
   medida }. `caixa` é o espaço livre { x, y, w, h }; `w` e `h`, o que foi usado;
   `medida`, o texto da legenda. `usa` diz que controles valem para ela.
   ========================================================================== */
import { larguraTexto } from './pdf.js';

export const MARGEM = 10;                 // mm, em cada borda da A4
const RAIZ3 = Math.sqrt(3);
const TINTA = '#1a1a1a';

/* Espessuras em mm. O fio do TikZ que deu origem às folhas tem 0,3pt (0,106 mm). */
const PESOS = {
  claro:  { esp: 0.14, borda: 0.25, ponto: 0.85 },
  medio:  { esp: 0.17, borda: 0.30, ponto: 1.00 },
  escuro: { esp: 0.22, borda: 0.38, ponto: 1.25 },
};
/* [fio, moldura] em cada peso. */
const CORES = {
  cinza: { claro: ['#C4C4C4', '#9A9A9A'], medio: ['#9E9E9E', '#6E6E6E'], escuro: ['#6E6E6E', '#3D3D3D'] },
  azul:  { claro: ['#BBD0E6', '#8FB0D2'], medio: ['#8DB0D6', '#5C88B8'], escuro: ['#5585B8', '#2F5F93'] },
  verde: { claro: ['#BBD9C6', '#8DBB9E'], medio: ['#8BBE9F', '#589470'], escuro: ['#539570', '#2F6B49'] },
};
const traco = (op) => {
  const [cor, corBorda] = CORES[op.cor][op.traco];
  return { cor, corBorda, ...PESOS[op.traco] };
};

export const cm = (n) => (Math.round(n * 100) / 100).toLocaleString('pt-BR', { maximumFractionDigits: 2 });

/* Quantas casas inteiras cabem. O 1e-6 cobre a sobra da conta em ponto
   flutuante: 190 mm com passo de 5 mm são 38 casas, não 37. */
const cabem = (disp, passo) => Math.max(1, Math.floor(disp / passo + 1e-6));

/* ---------- peças de desenho ---------- */
const segs = (lista, cor, w) => ({ t: 'segs', segs: lista, stroke: cor, w });
const retangulo = (x, y, w, h, cor, esp) =>
  ({ t: 'poly', pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill: null, stroke: cor, w: esp });
const texto = (x, y, size, txt, extra = {}) => ({ t: 'text', x, y, size, txt, cor: '#333333', ...extra });
/* Sinal de menos: a meia-risca existe na fonte do PDF; o hífen é curto demais. */
const numero = (v) => (v < 0 ? '–' : '') + cm(Math.abs(v));

/* Fundo branco atrás de um rótulo, para ele não brigar com a malha. */
const tapa = (x, y, w, h) =>
  ({ t: 'poly', pts: [[x, y], [x + w, y], [x + w, y + h], [x, y + h]], fill: '#ffffff', stroke: null, w: 0 });

function rotulo(x, y, tam, txt, ancora) {
  const w = larguraTexto(txt) * tam + 0.8;
  const x0 = ancora === 'middle' ? x - w / 2 : ancora === 'end' ? x - w + 0.4 : x - 0.4;
  return [tapa(x0, y - tam * 0.8, w, tam * 1.02), texto(x, y, tam, txt, { ancora })];
}

/* Ponta de seta em (x, y), apontando para a direita ou para cima. */
const seta = (x, y, cima = false) => ({
  t: 'poly', fill: TINTA, stroke: null, w: 0,
  pts: cima ? [[x, y], [x - 1.2, y + 2.5], [x + 1.2, y + 2.5]] : [[x, y], [x - 2.5, y - 1.2], [x - 2.5, y + 1.2]],
});

/* O π não existe na Helvetica padrão do PDF: sai desenhado, em três traços. */
const LARG_PI = 0.56;
const pi = (x, y, t) => segs([
  [x + 0.02 * t, y - 0.48 * t, x + (LARG_PI - 0.02) * t, y - 0.48 * t],
  [x + 0.17 * t, y - 0.48 * t, x + 0.13 * t, y],
  [x + 0.39 * t, y - 0.48 * t, x + 0.41 * t, y],
], '#333333', 0.075 * t);

/* k·π/2 centrado em x, com a fração empilhada quando k é ímpar. */
function rotuloPi(x, y, tam, k) {
  const inteiro = k % 2 === 0;
  const coef = Math.abs(inteiro ? k / 2 : k);
  const txt = coef === 1 ? '' : String(coef);
  const wTxt = larguraTexto(txt) * tam;
  const w = wTxt + LARG_PI * tam;
  const vao = inteiro ? 0.2 : 0.65;                  // o menos não pode encostar no traço da fração
  const wMenos = k < 0 ? 0.56 * tam + vao : 0;
  const x0 = x - w / 2;
  const alt = inteiro ? tam * 1.1 : tam * 2.25;
  const itens = [tapa(x0 - wMenos - 0.3, y - tam * 0.85, w + wMenos + 0.6, alt)];
  if (txt) itens.push(texto(x0, y, tam, txt));
  itens.push(pi(x0 + wTxt, y, tam));
  if (!inteiro) {
    itens.push(segs([[x0 - 0.2, y + tam * 0.24, x0 + w + 0.2, y + tam * 0.24]], '#333333', 0.18));
    itens.push(texto(x, y + tam * 1.12, tam, '2', { ancora: 'middle' }));
  }
  if (k < 0) itens.push(texto(x0 - vao, inteiro ? y : y + tam * 0.5, tam, '–', { ancora: 'end' }));
  return itens;
}

/* De quantas em quantas marcas escrever um número sem os rótulos se tocarem. */
function espaca(passo, maior, tam) {
  const largura = larguraTexto(numero(-maior)) * tam + 1.8;
  return [1, 2, 5, 10, 20, 50].find((c) => c * passo >= largura) || 100;
}
const corpoDoNumero = (p) => Math.max(2.1, Math.min(2.9, p * 0.42));

/* ==========================================================================
   Os tipos
   ========================================================================== */
const emRede = (caixa, p, off = 0) => {
  const cols = cabem(caixa.w - 2 * off, p), rows = cabem(caixa.h - 2 * off, p);
  return { cols, rows, W: cols * p, H: rows * p };
};
const centra = (caixa, w) => caixa.x + (caixa.w - w) / 2;

function quadriculada(caixa, op) {
  const p = op.passo * 10, T = traco(op);
  const { cols, rows, W, H } = emRede(caixa, p);
  const x = centra(caixa, W), y = caixa.y, s = [];
  for (let i = 0; i <= cols; i++) s.push([x + i * p, y, x + i * p, y + H]);
  for (let j = 0; j <= rows; j++) s.push([x, y + j * p, x + W, y + j * p]);
  return { itens: [segs(s, T.cor, T.esp)], x, w: W, h: H,
    medida: `${cols} × ${rows} casas de ${cm(op.passo)} cm` };
}

function milimetrada(caixa, op) {
  const T = traco(op);
  const { cols, rows, W, H } = emRede(caixa, 10);
  const x = centra(caixa, W), y = caixa.y;
  const fios = { 1: [], 5: [], 10: [] };
  const grupo = (i) => (i % 10 === 0 ? 10 : i % 5 === 0 ? 5 : 1);
  for (let i = 0; i <= W; i++) fios[grupo(i)].push([x + i, y, x + i, y + H]);
  for (let j = 0; j <= H; j++) fios[grupo(j)].push([x, y + j, x + W, y + j]);
  return { x, w: W, h: H, medida: `${cols} × ${rows} cm, com linhas de 1 mm, 5 mm e 1 cm`,
    itens: [segs(fios[1], T.cor, T.esp * 0.5), segs(fios[5], T.cor, T.esp), segs(fios[10], T.corBorda, T.esp * 1.4)] };
}

/* Ponto = traço de comprimento zero com ponta redonda: vetor, e leve mesmo com
   milhares deles. */
const raioDoPonto = (p, T) => Math.min(0.55, Math.max(0.17, p * 0.048)) * T.ponto;

function pontilhada(caixa, op) {
  const p = op.passo * 10, T = traco(op), off = p / 2;
  const { cols, rows, W, H } = emRede(caixa, p, off);
  const x = centra(caixa, W + p), s = [];
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const px = x + off + i * p, py = caixa.y + off + j * p;
    s.push([px, py, px, py]);
  }
  return { itens: [segs(s, T.corBorda, 2 * raioDoPonto(p, T))], x, w: W + p, h: H + p,
    medida: `${cols + 1} × ${rows + 1} pontos a cada ${cm(op.passo)} cm` };
}

/* Verticais a passo·√3/2 uma da outra e diagonais a ±30°: triângulos
   equiláteros de lado igual ao passo, na posição da perspectiva isométrica. */
function isometrica(caixa, op) {
  const p = op.passo * 10, hv = (p * RAIZ3) / 2, T = traco(op);
  const cols = cabem(caixa.w, hv), rows = cabem(caixa.h, p);
  const W = cols * hv, H = rows * p, x = centra(caixa, W), y = caixa.y, s = [];
  for (let i = 0; i <= cols; i++) s.push([x + i * hv, y, x + i * hv, y + H]);
  const sobe = cols * (p / 2);                      // quanto a diagonal anda na folha toda
  for (let k = -Math.ceil(sobe / p); k <= rows + Math.ceil(sobe / p); k++) {
    for (const s1 of [1, -1]) {
      // y = k·p + s1·x/√3, recortada em 0 ≤ y ≤ H
      const y0 = k * p;
      const em = (yy) => ((yy - y0) * s1) * RAIZ3;  // x em que a reta passa por yy
      const a = Math.max(0, Math.min(em(0), em(H))), b = Math.min(W, Math.max(em(0), em(H)));
      if (b - a > 1e-6) s.push([x + a, y + y0 + (s1 * a) / RAIZ3, x + b, y + y0 + (s1 * b) / RAIZ3]);
    }
  }
  return { itens: [segs(s, T.cor, T.esp)], x, w: W, h: H,
    medida: `triângulos de lado ${cm(op.passo)} cm, em ${cols} faixas` };
}

function isopontos(caixa, op) {
  const p = op.passo * 10, hv = (p * RAIZ3) / 2, off = p / 2, T = traco(op);
  const cols = cabem(caixa.w - 2 * off, hv), rows = cabem(caixa.h - 2 * off, p);
  const W = cols * hv + p, H = (rows + 1) * p, x = centra(caixa, W), s = [];
  for (let i = 0; i <= cols; i++) {
    const meio = i % 2;
    for (let j = 0; j <= rows - meio; j++) {
      const px = x + off + i * hv, py = caixa.y + off + (j + meio / 2) * p;
      s.push([px, py, px, py]);
    }
  }
  return { itens: [segs(s, T.corBorda, 2 * raioDoPonto(p, T))], x, w: W, h: H,
    medida: `pontos a cada ${cm(op.passo)} cm, em triângulos` };
}

/* Só hexágonos inteiros, com um lado na horizontal. Cada aresta entra uma vez. */
function hexagonal(caixa, op) {
  const l = op.passo * 10, alt = l * RAIZ3, T = traco(op);
  const cols = Math.max(1, Math.floor((caixa.w - 2 * l) / (1.5 * l) + 1e-6) + 1);
  const rows = Math.max(1, Math.floor((caixa.h - (cols > 1 ? alt / 2 : 0)) / alt + 1e-6));
  const W = 1.5 * l * (cols - 1) + 2 * l, H = alt * rows + (cols > 1 ? alt / 2 : 0);
  const x = centra(caixa, W), y = caixa.y, vistas = new Set(), s = [];
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const cx = l + i * 1.5 * l, cy = alt / 2 + j * alt + (i % 2 ? alt / 2 : 0);
    const v = [0, 1, 2, 3, 4, 5].map((k) => [cx + l * Math.cos((k * Math.PI) / 3), cy + l * Math.sin((k * Math.PI) / 3)]);
    v.forEach((a, k) => {
      const b = v[(k + 1) % 6];
      const chave = `${Math.round((a[0] + b[0]) * 100)}|${Math.round((a[1] + b[1]) * 100)}`;
      if (vistas.has(chave)) return;
      vistas.add(chave);
      s.push([x + a[0], y + a[1], x + b[0], y + b[1]]);
    });
  }
  return { itens: [segs(s, T.cor, T.esp)], x, w: W, h: H,
    medida: `${cols} × ${rows} hexágonos de lado ${cm(op.passo)} cm` };
}

function cartesiano(caixa, op) {
  const p = op.passo * 10, T = traco(op), q1 = op.quadrantes === '1', comNum = op.numeros !== 'nenhum';
  const tam = corpoDoNumero(p);
  const f = { esq: q1 && comNum ? 6 : 1, dir: 5, cima: 5, baixo: q1 && comNum ? 5.5 : 1 };
  const w = caixa.w - f.esq - f.dir, h = caixa.h - f.cima - f.baixo;
  const [x0, x1] = q1 ? [0, cabem(w, p)] : [-cabem(w / 2, p), cabem(w / 2, p)];
  const [y0, y1] = q1 ? [0, cabem(h, p)] : [-cabem(h / 2, p), cabem(h / 2, p)];
  const W = (x1 - x0) * p, H = (y1 - y0) * p;
  const x = caixa.x + f.esq + (w - W) / 2, y = caixa.y + f.cima;
  const X = (v) => x + (v - x0) * p, Y = (v) => y + (y1 - v) * p;

  const s = [];
  for (let v = x0; v <= x1; v++) s.push([X(v), y, X(v), y + H]);
  for (let v = y0; v <= y1; v++) s.push([x, Y(v), x + W, Y(v)]);
  const itens = [segs(s, T.cor, T.esp)];

  const pontaX = X(x1) + 4, pontaY = Y(y1) - 4;
  itens.push(segs([[X(x0), Y(0), pontaX - 1, Y(0)], [X(0), Y(y0), X(0), pontaY + 1]], TINTA, 0.42),
    seta(pontaX, Y(0)), seta(X(0), pontaY, true),
    texto(pontaX, Y(0) - 2, 3.4, 'x', { bold: true, cor: TINTA, ancora: 'end' }),
    texto(X(0) + 2, pontaY + 2.4, 3.4, 'y', { bold: true, cor: TINTA }));

  const marcas = [];
  for (let v = x0; v <= x1; v++) if (v) marcas.push([X(v), Y(0) - 0.7, X(v), Y(0) + 0.7]);
  for (let v = y0; v <= y1; v++) if (v) marcas.push([X(0) - 0.7, Y(v), X(0) + 0.7, Y(v)]);
  itens.push(segs(marcas, TINTA, 0.25));

  if (op.numeros === 'todos') {
    const cada = espaca(p, Math.max(x1, 10), tam);
    for (let v = x0; v <= x1; v++) if (v && v % cada === 0) itens.push(...rotulo(X(v), Y(0) + tam + 1.1, tam, numero(v), 'middle'));
    for (let v = y0; v <= y1; v++) if (v && v % cada === 0) itens.push(...rotulo(X(0) - 1.3, Y(v) + tam * 0.36, tam, numero(v), 'end'));
  }
  if (comNum) itens.push(...rotulo(X(0) - 1.3, Y(0) + tam + 1.1, tam, '0', 'end'));
  return { itens, x, w: W, h: H + f.cima + f.baixo,
    medida: q1 ? `1º quadrante, até (${x1}, ${y1}), unidade de ${cm(op.passo)} cm`
      : `quatro quadrantes, de ${numero(x0)} a ${x1} e de ${numero(y0)} a ${y1}, unidade de ${cm(op.passo)} cm` };
}

/* Várias retas na folha. O passo é a distância entre duas marcas; a unidade tem
   `divisoes` marcas — com 4, a reta serve para quartos. */
function reta(caixa, op) {
  const p = op.passo * 10, d = Number(op.divisoes), u = p * d, T = traco(op), tam = Math.max(2.8, corpoDoNumero(p));
  const w = caixa.w - 9, ENTRE = 21;
  const n = cabem(caixa.h, ENTRE);
  const tot = cabem(w, p);
  const antes = op.quadrantes === '1' ? 0 : Math.floor(tot / 2);
  const x = caixa.x + 2, X = (k) => x + (k + antes) * p;
  const cada = espaca(u, Math.ceil(tot / d), tam);
  const itens = [];
  for (let l = 0; l < n; l++) {
    const y = caixa.y + 8 + l * ENTRE, grandes = [], pequenas = [];
    for (let k = -antes; k <= tot - antes; k++) {
      if (k % d === 0) grandes.push([X(k), y - 2, X(k), y + 2]); else pequenas.push([X(k), y - 1.2, X(k), y + 1.2]);
      if (k % d !== 0) continue;
      const v = k / d;
      if (op.numeros === 'todos' ? v % cada === 0 : op.numeros === 'origem' && v === 0) {
        itens.push(texto(X(k), y + 3 + tam, tam, numero(v), { ancora: 'middle' }));
      }
    }
    const fim = X(tot - antes) + 6;
    itens.push(segs([[x - 1.5, y, fim - 1, y]], TINTA, 0.4), seta(fim, y),
      segs(grandes, TINTA, 0.32), segs(pequenas, T.corBorda, 0.25));
  }
  return { itens, x: caixa.x, w: caixa.w, h: n * ENTRE,
    medida: `${n} ${n === 1 ? 'reta' : 'retas'}, unidade de ${cm(u / 10)} cm${d > 1 ? ` dividida em ${d}` : ''}` };
}

/* Eixos do seno e do cosseno, sem distorção: a casa vale 1/2 na vertical e π/6
   na horizontal, e π/6 mede mesmo 1,047 vez a casa. */
function trigonometrico(caixa, op) {
  const p = op.passo * 10, px = p * (Math.PI / 3), T = traco(op), q1 = op.quadrantes === '1', comNum = op.numeros !== 'nenhum';
  const tam = Math.max(2.3, corpoDoNumero(p));
  const esq = q1 ? 6 : 2, w = caixa.w - esq - 5, h = caixa.h - 6;
  const xMax = q1 ? cabem(w, px) : cabem(w / 2, px), xMin = q1 ? 0 : -xMax;
  const yMax = Math.min(8, cabem(h / 2, p));
  const W = (xMax - xMin) * px, H = 2 * yMax * p;
  const x = caixa.x + esq + (w - W) / 2, y = caixa.y + 5;
  const X = (k) => x + (k - xMin) * px, Y = (k) => y + (yMax - k) * p;
  const s = [], fortes = [];
  for (let k = xMin; k <= xMax; k++) (k % 3 ? s : fortes).push([X(k), y, X(k), y + H]);
  for (let k = -yMax; k <= yMax; k++) (k % 2 ? s : fortes).push([x, Y(k), x + W, Y(k)]);
  const pontaX = X(xMax) + 4, pontaY = y - 4;
  const itens = [segs(s, T.cor, T.esp * 0.8), segs(fortes, T.corBorda, T.esp),
    segs([[X(xMin), Y(0), pontaX - 1, Y(0)], [X(0), y + H, X(0), pontaY + 1]], TINTA, 0.42),
    seta(pontaX, Y(0)), seta(X(0), pontaY, true),
    texto(pontaX, Y(0) - 2, 3.4, 'x', { bold: true, cor: TINTA, ancora: 'end' }),
    texto(X(0) + 2, pontaY + 2.4, 3.4, 'y', { bold: true, cor: TINTA })];
  if (op.numeros === 'todos') {
    for (let k = xMin; k <= xMax; k++) if (k && k % 3 === 0) itens.push(...rotuloPi(X(k), Y(0) + tam + 1, tam, k / 3));
    for (let k = -yMax; k <= yMax; k++) if (k && k % 2 === 0) itens.push(...rotulo(X(0) - 1.3, Y(k) + tam * 0.36, tam, numero(k / 2), 'end'));
  }
  if (comNum) itens.push(...rotulo(X(0) - 1.3, Y(0) + tam + 1, tam, '0', 'end'));
  return { itens, x, w: W, h: H + 6,
    medida: `${xMax - xMin} casas de π/6 por ${2 * yMax} casas de 1/2, sem distorção (1 unidade = ${cm(op.passo * 2)} cm)` };
}

/* Circunferências concêntricas e raios de 15 em 15 graus. */
function polar(caixa, op) {
  const p = op.passo * 10, T = traco(op), comNum = op.numeros === 'todos';
  const folga = comNum ? 7 : 0.5;
  const n = cabem(Math.min(caixa.w, caixa.h) / 2 - folga, p), R = n * p;
  const cx = caixa.x + caixa.w / 2, cy = caixa.y + R + folga;
  const volta = (r) => Array.from({ length: 180 }, (_, i) => [cx + r * Math.cos((i * Math.PI) / 90), cy + r * Math.sin((i * Math.PI) / 90)]);
  const itens = [];
  for (let i = 1; i <= n; i++) {
    itens.push({ t: 'poly', pts: volta(i * p), fill: null, stroke: i === n ? T.corBorda : T.cor, w: i === n ? T.borda : T.esp });
  }
  const finos = [], fortes = [], cadaGrau = R < 16 ? 90 : 30;
  for (let g = 0; g < 360; g += 15) {
    const c = Math.cos((g * Math.PI) / 180), sn = -Math.sin((g * Math.PI) / 180);
    // perto do centro os raios de 15° virariam uma mancha: começam no 2º círculo
    const r0 = g % 30 ? Math.min(p, R) : 0;
    if (g % 90) (g % 30 ? finos : fortes).push([cx + r0 * c, cy + r0 * sn, cx + R * c, cy + R * sn]);
    if (comNum && g % cadaGrau === 0) {
      itens.push(texto(cx + (R + 3.6) * c, cy + (R + 3.6) * sn + 0.95, 2.7, `${g}°`, { ancora: 'middle' }));
    }
  }
  itens.push(segs(finos, T.cor, T.esp * 0.8), segs(fortes, T.corBorda, T.esp),
    segs([[cx - R, cy, cx + R, cy], [cx, cy - R, cx, cy + R]], TINTA, 0.32));
  return { itens, x: cx - R, w: 2 * R, h: 2 * (R + folga),
    medida: `${n} ${n === 1 ? 'circunferência' : 'circunferências'} a cada ${cm(op.passo)} cm, raios de 15 em 15 graus` };
}

export const TIPOS = {
  quadriculada:   { nome: 'Quadriculada', usa: ['passo', 'moldura', 'quadros'], desenha: quadriculada },
  milimetrada:    { nome: 'Milimetrada', usa: ['moldura', 'quadros'], desenha: milimetrada },
  pontilhada:     { nome: 'Pontilhada', usa: ['passo', 'moldura', 'quadros'], desenha: pontilhada },
  isometrica:     { nome: 'Isométrica', usa: ['passo', 'moldura', 'quadros'], desenha: isometrica },
  isopontos:      { nome: 'Isométrica pontilhada', usa: ['passo', 'moldura', 'quadros'], desenha: isopontos },
  hexagonal:      { nome: 'Hexagonal', usa: ['passo', 'quadros'], desenha: hexagonal },
  cartesiano:     { nome: 'Plano cartesiano', usa: ['passo', 'quadros', 'quadrantes', 'numeros'], desenha: cartesiano },
  reta:           { nome: 'Retas numéricas', usa: ['passo', 'quadrantes', 'numeros', 'divisoes'], desenha: reta },
  trigonometrico: { nome: 'Eixos em π', usa: ['passo', 'quadros', 'quadrantes', 'numeros'], desenha: trigonometrico },
  polar:          { nome: 'Circular', usa: ['passo', 'quadros', 'numeros'], desenha: polar },
};

/* ==========================================================================
   A folha
   ========================================================================== */

/* Quebra em até `max` linhas; o que passar disso termina em reticências. */
function quebra(txt, largura, tam, bold, max = 2) {
  const cabe = (t) => larguraTexto(t, bold) * tam <= largura;
  const linhas = [];
  let atual = '';
  for (const palavra of txt.split(/\s+/)) {
    const tenta = atual ? `${atual} ${palavra}` : palavra;
    if (cabe(tenta) || !atual) atual = tenta;
    else { linhas.push(atual); atual = palavra; }
  }
  linhas.push(atual);
  const saida = linhas.slice(0, max);
  if (linhas.length > max) saida[max - 1] += '…';
  return saida.map((l) => {
    let t = l;
    while (!cabe(t) && t.length > 2) t = `${t.replace(/…$/, '').slice(0, -1)}…`;
    return t;
  });
}

function cabecalho(itens, L, op) {
  const escola = op.escola.trim(), titulo = op.titulo.trim();
  if (!escola && !titulo && !op.ident) return MARGEM;
  const linha = '#4a4a4a', y0 = MARGEM, meio = MARGEM + L / 2;
  let y = y0;
  if (escola || titulo) {
    y += 2.6;
    if (escola) for (const l of quebra(escola, L - 8, 4.6, true)) { y += 5; itens.push(texto(meio, y - 0.4, 4.6, l, { bold: true, cor: TINTA, ancora: 'middle' })); }
    if (titulo) for (const l of quebra(titulo, L - 8, 3.4, false)) { y += 4.6; itens.push(texto(meio, y, 3.4, l, { cor: '#444444', ancora: 'middle' })); }
    y += 3;
  }
  if (op.ident) {
    if (y > y0) itens.push(segs([[MARGEM, y, MARGEM + L, y]], linha, 0.3));
    const util = L - 8 - 10, partes = [['ALUNO', 0.545], ['TURMA', 0.21], ['DATA', 0.245]];
    let x = MARGEM + 4;
    for (const [nome, fr] of partes) {
      const w = util * fr, x1 = x + larguraTexto(nome, true) * 2.7 + 1.8;
      itens.push(texto(x, y + 6.8, 2.7, nome, { bold: true, cor: '#444444' }), segs([[x1, y + 7.2, x + w, y + 7.2]], '#8a8a8a', 0.25));
      x += w + 5;
    }
    y += 10.4;
  }
  itens.push(retangulo(MARGEM, y0, L, y - y0, linha, 0.3));
  return y + 4;
}

/* Régua de 5 cm, para conferir a escala da impressora. */
function rodape(itens, L, y, legenda) {
  const x = MARGEM + L - 50 - 8, s = [[x, y, x + 50, y]];
  for (let i = 0; i <= 10; i++) s.push([x + i * 5, y, x + i * 5, y - (i % 2 ? 2 : 3.6)]);
  itens.push(segs(s, '#6a6a6a', 0.25), texto(x + 51.5, y, 2.6, '5 cm', { cor: '#6a6a6a' }),
    texto(MARGEM, y, 2.7, legenda, { cor: '#6a6a6a' }));
}

/* Quantas colunas e linhas de quadros, conforme a folha. */
const GRADES = { 1: [1, 1], 2: [1, 2], 4: [2, 2], 6: [2, 3] };

/**
 * @param tipo  chave de TIPOS
 * @param op    { passo (cm), traco, cor, moldura, paisagem, quadros, letras, linhas,
 *                quadrantes: '1' | '4', numeros: 'todos' | 'origem' | 'nenhum', divisoes,
 *                escola, titulo, ident, regua }
 * @returns     { itens, medida, quadros, cabe, tamanho (cm), malha, caixa } — `cabe` é falso quando
 *              nem uma casa inteira entra no espaço que sobrou; `malha` e `caixa` são o
 *              primeiro quadro sozinho, para o SVG
 */
export function folhaDeMalha(tipo, op) {
  const T = TIPOS[tipo], [larg, alt] = op.paisagem ? [297, 210] : [210, 297];
  const L = larg - 2 * MARGEM, itens = [];
  const topo = cabecalho(itens, L, op);
  let base = alt - MARGEM;

  if (op.regua) {
    const quanto = T.usa.includes('passo') ? ` · passo ${cm(op.passo)} cm` : '';
    rodape(itens, L, base, `${T.nome}${quanto}`);
    base -= 7;
  }
  if (op.linhas > 0) {
    const s = [];
    for (let i = 0; i < op.linhas; i++) s.push([MARGEM, base - i * 8, MARGEM + L, base - i * 8]);
    itens.push(segs(s, '#a8a8a8', 0.2));
    base -= op.linhas * 8 + 2;
  }

  const q = T.usa.includes('quadros') ? op.quadros : 1;
  const [a, b] = GRADES[q], [cols, lins] = op.paisagem ? [b, a] : [a, b];
  const ENTRE = 8, letra = q > 1 && op.letras ? 5.5 : 0;
  const w = (L - ENTRE * (cols - 1)) / cols, h = (base - topo - ENTRE * (lins - 1)) / lins;
  const t = traco(op);
  let primeiro = null, cabe = true;
  for (let i = 0; i < q; i++) {
    const cx = MARGEM + (i % cols) * (w + ENTRE), cy = topo + Math.floor(i / cols) * (h + ENTRE);
    const d = T.desenha({ x: cx, y: cy + letra, w, h: h - letra }, op);
    cabe &&= d.w <= w + 0.01 && d.h <= h - letra + 0.01;
    const desenho = [...d.itens];
    if (op.moldura && T.usa.includes('moldura')) desenho.push(retangulo(d.x, cy + letra, d.w, d.h, t.corBorda, t.borda));
    itens.push(...desenho);
    if (letra) itens.push(texto(d.x, cy + 3.4, 3.6, `${'abcdef'[i]})`, { bold: true, cor: TINTA }));
    primeiro ??= { ...d, desenho, y: cy + letra, cx };
  }

  const folga = ['cartesiano', 'trigonometrico', 'reta', 'polar'].includes(tipo) ? [primeiro.cx, w] : [primeiro.x, primeiro.w];
  return {
    itens, medida: primeiro.medida, quadros: q, cabe,
    quadro: [primeiro.cx, primeiro.y, w, h - letra],
    tamanho: [primeiro.w / 10, primeiro.h / 10],
    malha: primeiro.desenho, caixa: [folga[0] - 0.4, primeiro.y - 0.4, folga[1] + 0.8, primeiro.h + 0.8],
  };
}
