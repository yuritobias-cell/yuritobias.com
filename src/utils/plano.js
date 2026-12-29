/* O plano cartesiano do explorador-de-funcoes, em SVG. Sem DOM: devolve o texto do desenho, e
   por isso a tela, a imagem baixada e a impressão saem iguais. Os estilos vão nos próprios
   elementos, para o arquivo SVG abrir certo fora do site.

   A janela é { cx, cy, rx, ry }: centro e meia largura, em unidades do gráfico. */
import { MENOS } from './matematica.js';
import { dec } from './funcoes.js';

const FONTE = "'IBM Plex Sans',Helvetica,Arial,sans-serif";
const n1 = (v) => (Math.round(v * 10) / 10).toString();
const LARG = 6.6;                                                // largura média de um caractere em corpo 12
const PI = Math.PI;

/** Passo redondo (1, 2 ou 5 vezes potência de 10) com pelo menos `min` unidades. */
function passoRedondo(min) {
  const k = 10 ** Math.floor(Math.log10(min));
  for (const m of [1, 2, 5, 10]) if (m * k >= min * 0.999) return { passo: m * k, menor: (m * k) / (m === 5 ? 5 : 2) };
}
const PASSOS_PI = [1 / 6, 1 / 4, 1 / 2, 1, 2, 5, 10, 20, 50, 100];
function passoPi(min) { const m = PASSOS_PI.find((q) => q * PI >= min) ?? 200; return { passo: m * PI, menor: (m * PI) / (m === 5 || m === 50 ? 5 : 2) }; }
/** 2π/3 a partir do número; só vale para múltiplos de π/12. */
export function rotuloPi(v) {
  const q = Math.round((v / PI) * 12);
  if (!q) return '0';
  const g = (a, b) => (b ? g(b, a % b) : a), k = g(Math.abs(q), 12), n = Math.abs(q) / k, d = 12 / k;
  return `${q < 0 ? MENOS : ''}${n === 1 ? '' : n}π${d === 1 ? '' : `/${d}`}`;
}

export function escala(jan, W, H) {
  return {
    sx: (x) => ((x - jan.cx + jan.rx) / (2 * jan.rx)) * W, sy: (y) => ((jan.cy + jan.ry - y) / (2 * jan.ry)) * H,
    ux: (px) => jan.cx - jan.rx + (px / W) * 2 * jan.rx, uy: (py) => jan.cy + jan.ry - (py / H) * 2 * jan.ry,
  };
}

/** O caminho da curva, com um ponto a cada quarto de pixel e quebra nas assíntotas verticais.
    `especiais` são valores de x que não podem faltar (vértice, começo do domínio). */
export function caminho(f, jan, W, H, { quebras = [], especiais = [] } = {}) {
  const { sx, sy } = escala(jan, W, H), x0 = jan.cx - jan.rx, x1 = jan.cx + jan.rx, h = (2 * jan.rx) / (W * 4), xs = [];
  for (let i = 0; i <= W * 4; i++) xs.push(x0 + i * h);
  for (const e of [...especiais, ...quebras.flatMap((q) => [q - h * 1e-4, q + h * 1e-4])]) if (e >= x0 && e <= x1) xs.push(e);
  xs.sort((a, b) => a - b);
  // onde a curva sobe quase na vertical, um quarto de pixel é passo largo: divide até a corda não se afastar dela
  const fina = [], divide = (a, ya, b, yb, n) => {
    const m = (a + b) / 2, ym = sy(f(m));
    if (n && Number.isFinite(ym) && Math.max(ya, yb) > -H && Math.min(ya, yb) < 2 * H && Math.abs(ym - (ya + yb) / 2) > 0.2) { divide(a, ya, m, ym, n - 1); fina.push(m); divide(m, ym, b, yb, n - 1); }
  };
  xs.forEach((x, i) => {
    const a = xs[i - 1], ya = i ? sy(f(a)) : NaN, yb = sy(f(x));
    if (Number.isFinite(ya) && Number.isFinite(yb) && !quebras.some((q) => a < q && x > q)) divide(a, ya, x, yb, 10);
    fina.push(x);
  });
  const pts = [], lim = H * 3;
  let d = '', caneta = false, antes = null, fora = [];       // fora: os pontos dispensados desde o penúltimo guardado
  for (const x of fina) {
    const y = f(x);
    if (!Number.isFinite(y) || (antes !== null && quebras.some((q) => antes < q && x > q))) caneta = false;
    antes = x;
    if (!Number.isFinite(y)) continue;
    const px = sx(x), py = Math.max(-lim, Math.min(H + lim, sy(y)));
    if (caneta && pts.length > 1) {
      // pontos quase em linha não fazem falta, desde que nenhum dos dispensados se afaste da corda
      const [a, b] = pts.slice(-2), corda = Math.hypot(px - a.px, py - a.py) || 1;
      if (a.t === b.t && px - a.px < 14 && [...fora, b].every((q) => Math.abs((q.px - a.px) * (py - a.py) - (px - a.px) * (q.py - a.py)) < 0.1 * corda)) { fora.push(b); pts[pts.length - 1] = { px, py, t: b.t }; continue; }
    }
    fora = [];
    pts.push({ px, py, t: caneta ? pts.at(-1).t : (pts.at(-1)?.t ?? 0) + 1 });
    caneta = true;
  }
  let t = 0;
  for (const p of pts) { d += `${p.t === t ? 'L' : 'M'}${p.px.toFixed(2)} ${p.py.toFixed(2)}`; t = p.t; }
  return { d, pts };
}

const bate = (a, b) => a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h;

/** Desenha o plano.
    curvas: [{ f, quebras, especiais, cor, larg, op, traco }] (a primeira é a principal)
    retas:  [{ x | y, cor, traco }]  assíntotas e eixo de simetria
    pi: true marca o eixo x em múltiplos de π; 'graus' faz o mesmo e escreve em graus
    pontos: [{ x, y, cor, rot }]  guias: [{ x0, y0, x1, y1, cor, cheia, larg }]
    formas: [{ circ: [x, y, raio] | pol: [[x, y], …], fecha, cor, larg, traco, fundo }]  o que não é gráfico de função */
export function desenha({ W, H, jan, pi = false, curvas = [], retas = [], pontos = [], guias = [], formas = [], titulo = '' }) {
  const { sx, sy } = escala(jan, W, H), x0 = jan.cx - jan.rx, x1 = jan.cx + jan.rx, y0 = jan.cy - jan.ry, y1 = jan.cy + jan.ry;
  const ux = (2 * jan.rx) / W, uy = (2 * jan.ry) / H, px = pi ? passoPi(40 * ux) : passoRedondo(28 * ux), py = passoRedondo(24 * uy), o = [], ocupado = [];
  const linha = (a, b, c, d, cor, l, extra = '') => o.push(`<line x1="${n1(a)}" y1="${n1(b)}" x2="${n1(c)}" y2="${n1(d)}" stroke="${cor}" stroke-width="${l}"${extra}/>`);
  const marcas = (a, b, p) => { const l = []; for (let k = Math.ceil(a / p - 1e-9); k * p <= b + p * 1e-9; k++) l.push([k * p, k]); return l; };
  o.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
  // malha; as linhas do meio só entram quando não ficam apertadas
  if (px.menor / ux >= 16) for (const [x] of marcas(x0, x1, px.menor)) linha(sx(x), 0, sx(x), H, '#F0ECE4', 1);
  if (py.menor / uy >= 16) for (const [y] of marcas(y0, y1, py.menor)) linha(0, sy(y), W, sy(y), '#F0ECE4', 1);
  for (const [x] of marcas(x0, x1, px.passo)) linha(sx(x), 0, sx(x), H, '#DDD6CA', 1);
  for (const [y] of marcas(y0, y1, py.passo)) linha(0, sy(y), W, sy(y), '#DDD6CA', 1);
  // eixos; fora da janela, os números ficam na borda
  const ex = Math.max(0, Math.min(H, sy(0))), ey = Math.max(0, Math.min(W, sx(0)));
  if (y0 <= 0 && y1 >= 0) { linha(0, ex, W, ex, '#57534E', 1.4); o.push(`<path d="M${W} ${n1(ex)}l-8 -4v8z" fill="#57534E"/>`); }
  if (x0 <= 0 && x1 >= 0) { linha(ey, 0, ey, H, '#57534E', 1.4); o.push(`<path d="M${n1(ey)} 0l-4 8h8z" fill="#57534E"/>`); }
  const texto = (x, y, t, { cor = '#57534E', corpo = 11, anc = 'middle', peso = 400, est = '' } = {}) =>
    o.push(`<text x="${n1(x)}" y="${n1(y)}" font-family="${FONTE}" font-size="${corpo}" font-weight="${peso}" text-anchor="${anc}" fill="${cor}" stroke="#fff" stroke-width="3" stroke-linejoin="round" paint-order="stroke"${est}>${t}</text>`);
  const rotX = [], rotY = [];
  const embaixo = ex + 15 < H - 2, yx = embaixo ? ex + 14 : ex - 6, naEsq = ey - 6 > 30, ancY = naEsq ? 'end' : 'start', xy = naEsq ? ey - 6 : ey + 6;
  for (const [x, k] of marcas(x0, x1, px.passo)) {
    if (!k || sx(x) < 12 || sx(x) > W - 20) continue;
    const t = pi === 'graus' ? `${dec((x * 180) / PI, 0)}°` : pi ? rotuloPi(x) : dec(x, 6), w = t.length * 6; rotX.push([sx(x), yx, t]); ocupado.push({ x: sx(x) - w / 2, y: yx - 10, w, h: 12, leve: true });
  }
  for (const [y, k] of marcas(y0, y1, py.passo)) {
    if (!k || sy(y) < 18 || sy(y) > H - 8) continue;
    const t = dec(y, 6), w = t.length * 6; rotY.push([xy, sy(y) + 4, t]); ocupado.push({ x: naEsq ? xy - w : xy, y: sy(y) - 6, w, h: 12, leve: true });
  }
  // curvas e retas auxiliares
  for (const l of retas) {
    if (l.x !== undefined && l.x >= x0 && l.x <= x1) linha(sx(l.x), 0, sx(l.x), H, l.cor, 1.5, ' stroke-dasharray="6 5"');
    if (l.y !== undefined && l.y >= y0 && l.y <= y1) linha(0, sy(l.y), W, sy(l.y), l.cor, 1.5, ' stroke-dasharray="6 5"');
  }
  let principal = [];
  curvas.forEach((c, i) => {
    const { d, pts } = caminho(c.f, jan, W, H, c);
    if (!i) principal = pts;
    c.desenho = `<path d="${d}" fill="none" stroke="${c.cor}" stroke-width="${c.larg ?? 3}" stroke-linejoin="round" stroke-linecap="round"${c.op ? ` opacity="${c.op}"` : ''}${c.traco ? ` stroke-dasharray="${c.traco}"` : ''}/>`;
  });
  o.push(...curvas.map((c) => c.desenho).reverse());
  formas.forEach((f, i) => {
    const cor = `fill="${f.fundo ?? 'none'}" stroke="${f.cor ?? 'none'}" stroke-width="${f.larg ?? 2.5}" stroke-linejoin="round"${f.traco ? ` stroke-dasharray="${f.traco}"` : ''}`, pts = [];
    if (f.circ) {
      const [x, y, raio] = f.circ, rx = (raio / (2 * jan.rx)) * W, ry = (raio / (2 * jan.ry)) * H, n = Math.min(400, Math.ceil(rx));
      o.push(`<ellipse cx="${sx(x).toFixed(2)}" cy="${sy(y).toFixed(2)}" rx="${rx.toFixed(2)}" ry="${ry.toFixed(2)}" ${cor}/>`);
      for (let k = 0; k <= n; k++) pts.push([sx(x) + rx * Math.cos((2 * PI * k) / n), sy(y) + ry * Math.sin((2 * PI * k) / n)]);
    } else {
      const l = f.pol.map(([x, y]) => [sx(x), sy(y)]);
      o.push(`<path d="M${l.map((q) => q.map((v) => v.toFixed(2)).join(' ')).join('L')}${f.fecha ? 'Z' : ''}" ${cor}/>`);
      for (let j = 1; j < l.length; j++) { const [a, b] = [l[j - 1], l[j]], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 6) || 1; for (let k = 0; k <= n; k++) pts.push([a[0] + ((b[0] - a[0]) * k) / n, a[1] + ((b[1] - a[1]) * k) / n]); }
    }
    if (f.cor) principal = [...principal, ...pts.map(([px, py]) => ({ px, py, t: `f${i}` }))];      // os rótulos desviam das formas
  });
  for (const [x, y, t] of rotX) texto(x, y, t);
  for (const [x, y, t] of rotY) texto(x, y, t, { anc: ancY });
  if (y0 <= 0 && y1 >= 0) texto(W - 9, ex - 8, 'x', { corpo: 14, est: ' font-style="italic"' });
  if (x0 <= 0 && x1 >= 0) texto(ey + 13, 13, 'y', { corpo: 14, est: ' font-style="italic"' });
  for (const g of guias) linha(sx(g.x0), sy(g.y0), sx(g.x1), sy(g.y1), g.cor, g.larg ?? 1.6, g.cheia ? '' : ' stroke-dasharray="3 3"');
  // pontos, e os rótulos na posição que menos atrapalha
  const vis = pontos.filter((p) => p.x >= x0 && p.x <= x1 && p.y >= y0 && p.y <= y1);
  for (const p of vis) { if (p.raio !== 0) o.push(`<circle cx="${n1(sx(p.x))}" cy="${n1(sy(p.y))}" r="${p.raio ?? 5}" fill="${p.cor}" stroke="#fff" stroke-width="1.5"/>`); ocupado.push({ x: sx(p.x) - 6, y: sy(p.y) - 6, w: 12, h: 12 }); }
  for (const p of vis) {
    if (!p.rot) continue;
    const w = p.rot.length * LARG + 4, cx = sx(p.x), cy = sy(p.y);
    let melhor = null;
    for (const d of [0, 14, 28]) for (const [dx, dy, extra] of [[9, -20, 0], [-9 - w, -20, 0.5], [9, 6, 0.6], [-9 - w, 6, 0.8], [-w / 2, -26, 1], [-w / 2, 10, 1.2]]) {
      const c = { x: cx + dx + Math.sign(dx + w / 2) * d * 0.6, y: cy + dy + (dy < 0 ? -d : d), w, h: 15 };
      let custo = extra + d / 5;
      if (c.x < 2 || c.x + w > W - 2 || c.y < 2 || c.y + 15 > H - 2) custo += 200;
      for (const b of ocupado) if (bate(c, b)) custo += b.leve ? 4 : 60;
      for (let i = 0; i < principal.length; i++) {
        const a = principal[i], b = principal[i + 1]; let toca = a.px > c.x && a.px < c.x + w && a.py > c.y && a.py < c.y + 15;
        if (!toca && b && b.t === a.t && b.px > c.x && a.px < c.x + w) for (let k = 1; k < 8 && !toca; k++) { const u = a.px + ((b.px - a.px) * k) / 8, v = a.py + ((b.py - a.py) * k) / 8; toca = u > c.x && u < c.x + w && v > c.y && v < c.y + 15; }
        if (toca) { custo += 6; break; }
      }
      if (!melhor || custo < melhor.custo) melhor = { ...c, custo };
    }
    ocupado.push(melhor);
    texto(melhor.x + w / 2, melhor.y + 12, p.rot, { cor: p.cor, corpo: 12, peso: 600 });
  }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}"${titulo ? ` role="img" aria-label="${titulo}"` : ''}>${o.join('')}</svg>`;
}
