/* O desenho de reta-e-circunferencia: retas, circunferências, segmentos e pontos no plano de
   plano.js. Sem DOM, para a tela, a imagem e o papel saírem iguais.

   itens: { t: 'reta', r, cor, nome, traco } · { t: 'circ', C, R2, cor, nome } · { t: 'seg', de, ate, cor, traco }
          { t: 'tri', pts, cor } · { t: 'reto', em, r } (marca de 90° no pé da perpendicular a r)
          { t: 'pt', P, cor, nome, par }  par: true escreve as coordenadas ao lado do nome
   As coordenadas podem ser frações exatas ou números. */
import { desenha } from './plano.js';
import { fVal, tPar } from './analitica.js';

export const COR = { r: '#00826E', s: '#5B4B9A', c: '#B5472A', p: '#1C1917' };
const num = (v) => (typeof v === 'number' ? v : fVal(v));
const xy = (P) => [num(P.x), num(P.y)];

/** O trecho da reta que cabe na janela, ou null. */
export function trecho(r, jan) {
  const [a, b, c] = [r.a, r.b, r.c].map(Number), x0 = jan.cx - jan.rx, x1 = jan.cx + jan.rx, y0 = jan.cy - jan.ry, y1 = jan.cy + jan.ry, l = [];
  const e = 1e-9 * Math.max(1, Math.abs(x0), Math.abs(x1), Math.abs(y0), Math.abs(y1));
  if (b) for (const x of [x0, x1]) { const y = -(a * x + c) / b; if (y >= y0 - e && y <= y1 + e) l.push([x, y]); }
  if (a) for (const y of [y0, y1]) { const x = -(b * y + c) / a; if (x >= x0 - e && x <= x1 + e) l.push([x, y]); }
  let par = null, d = 0;                                             // no canto saem pontos repetidos: fica o par mais distante
  for (const p of l) for (const q of l) { const k = Math.hypot(p[0] - q[0], p[1] - q[1]); if (k > d) { d = k; par = [p, q]; } }
  return par;
}

export function plano({ W, H, jan, itens = [], titulo = '' }) {
  const u = (2 * jan.rx) / W, formas = [], pontos = [], nomes = [];
  for (const i of itens) {
    if (i.t === 'reta') {
      const q = trecho(i.r, jan); if (!q) continue;
      formas.push({ pol: q, cor: i.cor, larg: i.larg ?? 2.5, traco: i.traco });
      // O nome fica perto da ponta de cima, um pouco para dentro do quadro.
      if (i.nome) { const [p, k] = q[0][1] >= q[1][1] ? q : [q[1], q[0]], L = Math.hypot(k[0] - p[0], k[1] - p[1]), f = Math.min(26 * u, L / 3) / L; nomes.push({ x: p[0] + (k[0] - p[0]) * f, y: p[1] + (k[1] - p[1]) * f, cor: i.cor, rot: i.nome, raio: 0 }); }
    } else if (i.t === 'circ') {
      const [x, y] = xy(i.C), raio = Math.sqrt(num(i.R2));
      formas.push({ circ: [x, y, raio], cor: i.cor, larg: 2.5, fundo: `${i.cor}12` });
      if (i.nome) for (const g of [135, 45, 225, 315]) { const a = (g * Math.PI) / 180, P = { x: x + raio * Math.cos(a), y: y + raio * Math.sin(a) }; if (Math.abs(P.x - jan.cx) < jan.rx - 14 * u && Math.abs(P.y - jan.cy) < jan.ry - 14 * u) { nomes.push({ ...P, cor: i.cor, rot: i.nome, raio: 0 }); break; } }
    } else if (i.t === 'seg') formas.push({ pol: [xy(i.de), xy(i.ate)], cor: i.cor, larg: i.larg ?? 2, traco: i.traco });
    else if (i.t === 'tri') formas.push({ pol: i.pts.map(xy), fecha: true, fundo: `${i.cor}1C` });
    else if (i.t === 'reto') {
      const [x, y] = xy(i.em), a = Number(i.r.a), b = Number(i.r.b), n = Math.hypot(a, b), k = 9 * u, d = [(b / n) * k, (-a / n) * k], s = i.lado ?? 1, m = [(a / n) * k * s, (b / n) * k * s];
      formas.push({ pol: [[x + d[0], y + d[1]], [x + d[0] + m[0], y + d[1] + m[1]], [x + m[0], y + m[1]]], cor: '#57534E', larg: 1.3 });
    } else if (i.t === 'pt') { const [x, y] = xy(i.P); pontos.push({ x, y, cor: i.cor ?? COR.p, rot: i.par ? `${i.nome} ${tPar(i.P)}` : i.nome, raio: i.raio }); }
  }
  return desenha({ W, H, jan, formas, pontos: [...pontos, ...nomes], titulo });
}
/** Janela com a mesma escala nos dois eixos que mostra todos os pontos [x, y]; a padrão, se couberem. */
export function janelaPara(pts, W, H, padrao = 10) {
  const k = H / W, xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  if (pts.every(([x, y]) => Math.abs(x) <= padrao * 0.94 && Math.abs(y) <= padrao * k * 0.94)) return { cx: 0, cy: 0, rx: padrao, ry: padrao * k };
  const [x0, x1, y0, y1] = [Math.min(0, ...xs), Math.max(0, ...xs), Math.min(0, ...ys), Math.max(0, ...ys)];
  const rx = Math.max((x1 - x0) / 2, (y1 - y0) / 2 / k, 1) * 1.15;
  return { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, rx, ry: rx * k };
}
