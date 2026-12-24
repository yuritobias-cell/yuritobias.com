/* Os desenhos da circunferencia-trigonometrica, em SVG e sem DOM: a circunferência, o gráfico ao
   lado dela e a folha para completar. Como em plano.js, a tela, a imagem baixada e o papel usam
   o mesmo texto. As medidas são em pixels da largura pedida, para a letra não encolher no celular. */
import { FUNCOES, escreve, gDe, graus, numK, posicao, simetricos, valor, exK } from './trigonometria.js';
import { desenha } from './plano.js';

export const COR = { sen: '#B4531F', cos: '#1B4F4F', tg: '#6E5B9B', cotg: '#5F7A2E', sec: '#2C6E9B', cossec: '#9B3B6A', ang: '#8A5E10', tinta: '#1C1917', neutro: '#6B645D' };
export const NOTAVEIS16 = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
const FONTE = "'IBM Plex Sans',Helvetica,Arial,sans-serif";
const n1 = (v) => (Math.round(v * 10) / 10).toString(), PI = Math.PI, rad = (g) => (g * PI) / 180;

/** Raio, centro e tamanho do quadro. Com a tangente sobra altura; com a secante, também largura. */
export function quadro({ W, tg = false, outras = false }) {
  const ax = outras ? 2.15 : tg ? 1.6 : 1.36, ay = outras ? 2.15 : tg ? 1.85 : 1.36, R = W / 2 / ax, H = Math.round(R * ay * 2);
  return { W, H, R, cx: W / 2, cy: H / 2, ax, ay, X: (x) => W / 2 + R * x, Y: (y) => H / 2 - R * y };
}

/** o: { W, modo: 'ang' | 'eq', a, un, ver: Set, cego, eq: { fn, rel, k, sol } }
    ver: t tangente, o outras três, s simétricos, n notáveis, g grade, c coordenadas de P. */
export function desenhaCirculo(o) {
  const { modo, a, un, ver, cego } = o, eq = modo === 'eq' ? o.eq : null, tg = ver.has('t') || eq?.fn === 'tg', outras = !eq && ver.has('o');
  const Q = quadro({ W: o.W, tg, outras }), { W, H, R, cx, cy, ax, ay, X, Y } = Q, s = [], ocupado = [], textos = [];
  const linha = (x0, y0, x1, y1, cor, l, extra = '') => s.push(`<line x1="${n1(X(x0))}" y1="${n1(Y(y0))}" x2="${n1(X(x1))}" y2="${n1(Y(y1))}" stroke="${cor}" stroke-width="${l}"${extra}/>`);
  const TRACO = ' stroke-dasharray="4 4"', REDONDO = ' stroke-linecap="round"';
  const bola = (g, r, cor, cheia = true) => { const x = X(Math.cos(rad(g))), y = Y(Math.sin(rad(g))); s.push(`<circle cx="${n1(x)}" cy="${n1(y)}" r="${r}" fill="${cheia ? cor : '#fff'}" stroke="${cheia ? '#fff' : cor}" stroke-width="${cheia ? 1.5 : 2.5}"/>`); ocupado.push({ x: x - r - 1, y: y - r - 1, w: 2 * r + 2, h: 2 * r + 2, peso: 30 }); };
  const arco = (g0, g1, r, cor, l, extra = '') => { let d = ''; const n = Math.max(2, Math.ceil(Math.abs(g1 - g0) / 3)); for (let i = 0; i <= n; i++) { const g = g0 + ((g1 - g0) * i) / n, q = typeof r === 'function' ? r(g) : r; d += `${i ? 'L' : 'M'}${n1(cx + q * Math.cos(rad(g)))} ${n1(cy - q * Math.sin(rad(g)))}`; } s.push(`<path d="${d}" fill="none" stroke="${cor}" stroke-width="${l}"${extra}/>`); };
  // rótulo no primeiro lugar que não bate em nada, ou no que menos atrapalha
  const poe = (t, cor, cands, { corpo = 13, peso = 600 } = {}) => {
    const w = t.length * corpo * 0.55 + 4, h = corpo + 3; let m = null;
    cands.forEach(([x, y], i) => {
      const c = { x: Math.max(1, Math.min(W - w - 1, x - w / 2)), y: Math.max(1, Math.min(H - h - 1, y - h / 2)), w, h };
      let custo = i * 0.5 + (Math.abs(c.x + w / 2 - x) + Math.abs(c.y + h / 2 - y)) / 4;
      for (const b of ocupado) { const u = Math.min(c.x + w, b.x + b.w) - Math.max(c.x, b.x), v = Math.min(c.y + h, b.y + b.h) - Math.max(c.y, b.y); if (u > 0 && v > 0) custo += (b.peso ?? 60) * (0.4 + Math.min(1, (u * v) / (w * h))); }
      if (!m || custo < m.custo) m = { ...c, custo };
    });
    ocupado.push(m);
    textos.push(`<text x="${n1(m.x + w / 2)}" y="${n1(m.y + h - corpo * 0.3)}" font-family="${FONTE}" font-size="${corpo}" font-weight="${peso}" text-anchor="middle" fill="${cor}" stroke="#fff" stroke-width="3.5" stroke-linejoin="round" paint-order="stroke">${t}</text>`);
  };
  const barra = (x0, y0, x1, y1, peso = 12) => { const n = Math.ceil(Math.hypot((x1 - x0) * R, (y1 - y0) * R) / 8); for (let i = 0; i <= n; i++) ocupado.push({ x: X(x0 + ((x1 - x0) * i) / (n || 1)) - 3, y: Y(y0 + ((y1 - y0) * i) / (n || 1)) - 3, w: 6, h: 6, peso }); };
  const fora = (g, d) => [cx + (R + d) * Math.cos(rad(g)), cy - (R + d) * Math.sin(rad(g))];
  const arred = (g) => [fora(g, 19), fora(g, 27), fora(g + 5, 24), fora(g - 5, 24), fora(g, -20), fora(g, 38)];

  s.push(`<rect width="${W}" height="${H}" fill="#fff"/>`);
  if (ver.has('g')) for (let i = -Math.floor(ay * 2); i <= Math.floor(ax * 2) || i <= Math.floor(ay * 2); i++) {
    if (Math.abs(i / 2) < ax) linha(i / 2, -ay, i / 2, ay, i % 2 ? '#F0ECE4' : '#DDD6CA', 1);
    if (Math.abs(i / 2) < ay) linha(-ax, i / 2, ax, i / 2, i % 2 ? '#F0ECE4' : '#DDD6CA', 1);
  }
  linha(-ax, 0, ax, 0, COR.neutro, 1.2); linha(0, -ay, 0, ay, COR.neutro, 1.2);
  s.push(`<path d="M${W} ${n1(cy)}l-8 -4v8z" fill="${COR.neutro}"/><path d="M${n1(cx)} 0l-4 8h8z" fill="${COR.neutro}"/>`);
  textos.push(...[['cos', W - 18, cy - 9, COR.cos], ['sen', cx + 17, 15, COR.sen]].map(([t, x, y, c]) => `<text x="${n1(x)}" y="${n1(y)}" font-family="${FONTE}" font-size="13" text-anchor="middle" fill="${c}" stroke="#fff" stroke-width="3" paint-order="stroke">${t}</text>`));
  ocupado.push({ x: W - 34, y: cy - 22, w: 34, h: 17 }, { x: cx + 4, y: 1, w: 30, h: 18 });
  if (tg || outras) { linha(1, -ay, 1, ay, COR.tg, 1, TRACO); poe('tg', COR.tg, [[X(1) + 15, 13]], { peso: 400 }); }
  if (outras) { linha(-ax, 1, ax, 1, COR.cotg, 1, TRACO); poe('cotg', COR.cotg, [[W - 20, Y(1) - 11]], { peso: 400 }); }
  s.push(`<circle cx="${n1(cx)}" cy="${n1(cy)}" r="${n1(R)}" fill="none" stroke="${COR.tinta}" stroke-width="1.7"/>`);
  for (let g = 0; g < 360; g += 6) ocupado.push({ x: X(Math.cos(rad(g))) - 4, y: Y(Math.sin(rad(g))) - 4, w: 8, h: 8, peso: 5 });
  const nomeia = (g, forte) => poe(escreve(typeof g === 'number' ? graus(g) : g, un).t, forte ?? COR.neutro, arred(typeof g === 'number' ? g : gDe(g)), forte ? {} : { corpo: 12, peso: 400 });

  if (eq) {
    const { fn, rel, k, sol } = eq, v = numK(k), cor = COR[fn], lim = fn === 'cos' ? ax : ay, vis = Math.abs(v) < lim;
    for (const r of sol.arcos) if (gDe(r.ate) > gDe(r.de)) arco(gDe(r.de), gDe(r.ate), R, cor, 10, ' opacity=".32"');
    if (fn === 'sen' && vis) linha(-ax, v, ax, v, cor, 1.8, TRACO);
    if (fn === 'cos' && vis) linha(v, -ay, v, ay, cor, 1.8, TRACO);
    if (fn === 'tg') { const u = Math.min(ax, ay / Math.max(1e-9, Math.abs(v))); linha(-u, -u * v, u, u * v, cor, 1.8, TRACO); }
    const c = Math.max(-lim, Math.min(lim, v));
    if (fn === 'tg') linha(1, 0, 1, c, cor, 5, REDONDO); else linha(0, 0, fn === 'cos' ? c : 0, fn === 'sen' ? c : 0, cor, 5, REDONDO);
    if (rel === 'eq') sol.raizes.forEach((r) => linha(0, 0, Math.cos(rad(gDe(r))), Math.sin(rad(gDe(r))), COR.tinta, 1.2, ' opacity=".55"'));
    if (vis) { const [x, y] = fn === 'sen' ? [0, v] : fn === 'cos' ? [v, 0] : [1, v], px = X(x), py = Y(y); poe(exK(k).t, cor, fn === 'cos' ? [[px, py + 17], [px, py - 17], [px + 22, py + 17]] : [[px + 24, py - 13], [px - 24, py - 13], [px + 26, py + 14], [px + 34, py - 24]]); }
    const abertos = rel === 'eq' ? [] : sol.abertos;
    for (const r of rel === 'eq' ? sol.raizes : sol.fechados) bola(gDe(r), 6, cor);
    for (const r of abertos) bola(gDe(r), 5.5, cor, false);
    for (const r of [...sol.raizes, ...abertos.filter((r) => !sol.raizes.includes(r))]) nomeia(r, COR.ang);
    if (ver.has('n')) for (const g of NOTAVEIS16) if (![...sol.raizes, ...abertos].some((r) => Math.abs(gDe(r) - g) < 7)) { bola(g, 3, COR.neutro); nomeia(g); }
    return fecha();
  }

  const g = gDe(a), p = posicao(a), t = rad(p.g), c = Math.abs(Math.cos(t)) < 1e-9 ? 0 : Math.cos(t), sn = Math.abs(Math.sin(t)) < 1e-9 ? 0 : Math.sin(t);
  const sinal = (v) => Math.sign(v) || 1;
  ocupado.push({ x: X(c) - 10, y: Y(sn) - 10, w: 20, h: 20 });          // o ponto P, que é desenhado por último
  if (!cego) {
    // simétricos: o retângulo e os outros três pontos
    if (ver.has('s') && p.quad) {
      s.push(`<rect x="${n1(X(-Math.abs(c)))}" y="${n1(Y(Math.abs(sn)))}" width="${n1(2 * R * Math.abs(c))}" height="${n1(2 * R * Math.abs(sn))}" fill="none" stroke="${COR.ang}" stroke-width="1.4" stroke-dasharray="5 4"/>`);
      simetricos(a).forEach((q, i) => { if (i + 1 === p.quad) return; linha(0, 0, Math.cos(rad(gDe(q))), Math.sin(rad(gDe(q))), COR.ang, 1, ' opacity=".5"'); bola(gDe(q), 5, COR.ang); nomeia(q, COR.ang); });
    }
    linha(c, sn, c, 0, COR.neutro, 1.2, TRACO); linha(c, sn, 0, sn, COR.neutro, 1.2, TRACO);
    if (outras) {
      // a reta tangente em P corta os eixos na secante e na cossecante
      const sec = c ? 1 / c : 0, cos2 = sn ? 1 / sn : 0;
      if (c && sn) { const m = -c / sn, y = (x) => sn + m * (x - c), l = [[-ax, y(-ax)], [ax, y(ax)], [c + (ay - sn) / m, ay], [c + (-ay - sn) / m, -ay]].filter(([u, v]) => Math.abs(u) <= ax + 1e-9 && Math.abs(v) <= ay + 1e-9); if (l.length >= 2) linha(...l[0], ...l.at(-1), COR.neutro, 1); }
      const d = 5 / R;
      if (c) { const u = Math.max(-ax, Math.min(ax, sec)); linha(0, -d, u, -d, COR.sec, 3.5, REDONDO); barra(0, -d, u, -d); if (Math.abs(sec) > ax) seta(u, -d, sinal(sec), 0, COR.sec); else bolinha(sec, 0, COR.sec); }
      if (sn) { const u = Math.max(-ay, Math.min(ay, cos2)); linha(-d, 0, -d, u, COR.cossec, 3.5, REDONDO); barra(-d, 0, -d, u); if (Math.abs(cos2) > ay) seta(-d, u, 0, sinal(cos2), COR.cossec); else bolinha(0, cos2, COR.cossec); }
      if (sn) { const ct = c / sn, u = Math.max(-ax, Math.min(ax, ct)); if (ct) { linha(0, 0, u, u / ct, COR.neutro, 1, TRACO); linha(0, 1, u, 1, COR.cotg, 4.5, REDONDO); barra(0, 1, u, 1); if (Math.abs(ct) > ax) seta(u, 1, sinal(ct), 0, COR.cotg); } }
    }
    if ((tg || outras) && c) {
      const v = sn / c, u = Math.max(-ay, Math.min(ay, v));
      if (v) { linha(0, 0, u / v, u, COR.tg, 1.2, TRACO); linha(1, 0, 1, u, COR.tg, 5, REDONDO); barra(1, 0, 1, u, 40); if (Math.abs(v) > ay) seta(1, u, 0, sinal(v), COR.tg); }
    }
    linha(0, 0, c, 0, COR.cos, 5, REDONDO); linha(0, 0, 0, sn, COR.sen, 5, REDONDO); barra(0, 0, c, 0); barra(0, 0, 0, sn);
  }
  linha(0, 0, c, sn, COR.tinta, 1.6, ' opacity=".7"'); barra(0, 0, c, sn, 6);
  if (!cego && Math.abs(g) > 1e-9) {
    // o arco abre um pouco a cada volta, e a seta mostra o sentido
    const r0 = Math.max(20, R * 0.17), mostra = Math.sign(g) * Math.min(Math.abs(g), 1440), ini = g - mostra, r = (x) => r0 + (Math.abs(x - ini) / 360) * 6, fim = r(g);
    arco(ini, g, r, COR.ang, 2.6);
    if (Math.abs(g) >= 15) { const w = rad(g), x = cx + fim * Math.cos(w), y = cy - fim * Math.sin(w), d = Math.sign(g), ux = -Math.sin(w) * d, uy = -Math.cos(w) * d; s.push(`<path d="M${n1(x + ux * 2)} ${n1(y + uy * 2)}L${n1(x - ux * 7 - uy * 4)} ${n1(y - uy * 7 + ux * 4)}L${n1(x - ux * 7 + uy * 4)} ${n1(y - uy * 7 - ux * 4)}z" fill="${COR.ang}"/>`); }
    const m = Math.abs(g) < 360 ? g / 2 : p.g / 2, em = (z, e) => [cx + (fim + e) * Math.cos(rad(z)), cy - (fim + e) * Math.sin(rad(z))];
    poe(escreve(a, un).t, COR.ang, [em(m, 20), em(m, 28), em(m + 25, 24), em(m - 25, 24), em(m + 50, 26), em(m - 50, 26), em(m + 180, 22), em(m, 40)]);
  }
  if (!cego) {
    const lado = sn >= 0 ? 15 : -13, lx = c >= 0 ? -20 : 20;
    if (Math.abs(c) * R > 14) poe('cos', COR.cos, [[X(c / 2), cy + lado], [X(c / 2), cy - lado], [X(c * 0.75), cy + lado], [X(c * 0.75), cy - lado]]);
    if (Math.abs(sn) * R > 14) poe('sen', COR.sen, [[cx + lx, Y(sn / 2)], [cx - lx, Y(sn / 2)], [cx + lx, Y(sn * 0.75)], [cx - lx, Y(sn * 0.75)]]);
    const meio = (v, l) => Math.max(-l, Math.min(l, v)) / 2, nome = (fn, v, l) => (Math.abs(v) > l ? `${fn} ${valor(fn, a).ap ? '≈' : '='} ${valor(fn, a).t}` : fn);
    if ((tg || outras) && c && Math.abs(sn / c) * R > 12) { const v = sn / c, y = Y(meio(v, ay)), l = Math.abs(v) > ay ? 46 : 15; poe(nome('tg', v, ay), COR.tg, [[X(1) + l, y], [X(1) + l, Y(meio(v, ay) * 1.5)], [X(1) - l, y], [X(1) + l, Y(meio(v, ay) * 0.5)]]); }
    if (outras) {
      if (c) poe(nome('sec', 1 / c, ax), COR.sec, [[X(meio(1 / c, ax) * 1.7), cy + 18], [X(meio(1 / c, ax) * 1.35), cy + 18], [X(meio(1 / c, ax) * 1.7), cy - 15]]);
      if (sn) poe(nome('cossec', 1 / sn, ay), COR.cossec, [[cx - 30, Y(meio(1 / sn, ay) * 1.7)], [cx - 30, Y(meio(1 / sn, ay) * 1.35)], [cx + 30, Y(meio(1 / sn, ay) * 1.7)]]);
      if (sn && Math.abs(c / sn) * R > 14) poe(nome('cotg', c / sn, ax), COR.cotg, [[X(meio(c / sn, ax)), Y(1) - 14], [X(meio(c / sn, ax)), Y(1) + 14], [X(meio(c / sn, ax) * 1.5), Y(1) - 14]]);
    }
  }
  s.push(`<circle cx="${n1(X(c))}" cy="${n1(Y(sn))}" r="8" fill="${COR.tinta}" stroke="#fff" stroke-width="2"/>`);
  if (!cego && ver.has('c')) { const e = [valor('cos', a), valor('sen', a)], ap = e[0].ap; poe(ap ? `P ≈ (${e[0].t}; ${e[1].t})` : `P(${e[0].t}, ${e[1].t})`, COR.tinta, [[X(c) + sinal(c) * 46, Y(sn) - sinal(sn) * 18], [X(c) + sinal(c) * 60, Y(sn)], [X(c), Y(sn) - sinal(sn) * 24], [X(c), Y(sn) - sinal(sn) * 36], [X(c) - sinal(c) * 60, Y(sn) - sinal(sn) * 24]]); }
  if (ver.has('n')) {
    const longe = (q) => Math.abs(((q - p.g + 540) % 360) - 180);
    for (const q of NOTAVEIS16) { if (longe(q) > 1) bola(q, 3, COR.neutro); if (!cego && (longe(q) < 1 ? !ver.has('c') : !(ver.has('s') && simetricos(a).some((z) => Math.abs(gDe(z) - q) < 1)))) nomeia(q); }
  }
  return fecha();

  function bolinha(x, y, cor) { s.push(`<circle cx="${n1(X(x))}" cy="${n1(Y(y))}" r="4" fill="${cor}" stroke="#fff" stroke-width="1.2"/>`); }
  function seta(x, y, dx, dy, cor) { const u = X(x), v = Y(y); s.push(`<path d="M${n1(u)} ${n1(v)}L${n1(u - dx * 11 - dy * 6)} ${n1(v + dy * 11 - dx * 6)}L${n1(u - dx * 11 + dy * 6)} ${n1(v + dy * 11 + dx * 6)}z" fill="${cor}"/>`); }
  function fecha() { return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${o.titulo ?? 'Circunferência trigonométrica'}">${s.join('')}${textos.join('')}</svg>`; }
}

/** Janela do gráfico: da volta 0 até a volta do ângulo, com no máximo três voltas à vista. */
export function janelaGrafico(modo, a, fn) {
  const k = modo === 'eq' ? 0 : Math.floor(gDe(a) / 360 + 1e-9); let v0 = Math.min(0, k), v1 = Math.max(1, k + 1);
  if (v1 - v0 > 3) { if (k < 0) v1 = v0 + 3; else v0 = v1 - 3; }
  const folga = 0.05 * (v1 - v0), rx = PI * (v1 - v0 + 2 * folga), ry = { sen: 1.45, cos: 1.45 }[fn] ?? 3.4;
  return { cx: PI * (v0 + v1), cy: 0, rx, ry, x0: 2 * PI * v0, x1: 2 * PI * v1 };
}
/** O gráfico da função em destaque: apagado inteiro e cheio até o ângulo. */
export function desenhaGrafico({ W, H, modo, a, un, fn, eq, cego }) {
  const jan = janelaGrafico(modo, a, fn), F = FUNCOES[fn], cor = COR[fn], x = rad(gDe(a)), quebras = [], v = modo === 'eq' ? numK(eq.k) : 0;
  if (!['sen', 'cos'].includes(fn)) for (let i = Math.floor(jan.x0 / PI) - 1; i * PI <= jan.x1 + PI; i++) quebras.push((i + (['tg', 'sec'].includes(fn) ? 0.5 : 0)) * PI);
  const tem = !quebras.some((q) => Math.abs(q - x) < 1e-9), y = tem ? F.f(x) : NaN, curvas = [{ f: F.f, cor, larg: 2.2, op: modo === 'eq' ? 1 : 0.3, quebras }], retas = quebras.map((q) => ({ x: q, cor: '#B9B1A6' })), pontos = [], guias = [];
  if (modo === 'eq') {
    retas.push({ y: v, cor });
    for (const r of eq.sol.arcos) guias.push({ x0: rad(gDe(r.de)), x1: rad(gDe(r.ate)), y0: 0, y1: 0, cor, cheia: true, larg: 5 });
    for (const r of eq.sol.raizes) { const q = rad(gDe(r)); guias.push({ x0: q, x1: q, y0: 0, y1: v, cor: COR.ang }); pontos.push({ x: q, y: v, cor }, { x: q, y: 0, cor: COR.ang, rot: escreve(r, un).t }); }
  } else if (!cego) {
    curvas.unshift({ f: (u) => (u >= Math.min(0, x) - 1e-12 && u <= Math.max(0, x) + 1e-12 ? F.f(u) : NaN), cor, larg: 3.4, quebras, especiais: [0, x] });
    if (tem) { guias.push({ x0: x, x1: x, y0: 0, y1: Math.max(-jan.ry, Math.min(jan.ry, y)), cor: COR.ang }); pontos.push({ x, y, cor, rot: `${fn} ${/^−| rad/.test(escreve(a, un).t) ? `(${escreve(a, un).t})` : escreve(a, un).t} ${valor(fn, a).ap ? '≈' : '='} ${valor(fn, a).t}` }); }
  }
  return desenha({ W, H, jan, pi: un === 'g' ? 'graus' : true, curvas, retas, pontos, guias, titulo: `Gráfico da função ${F.nome}` });
}

/* ---------- a folha para completar ----------
   Medidas em milímetros, numa área de 186 × 250. Cada item (graus, radianos, coordenadas, tabela)
   é 'e' escrito, 'b' em branco ou '' fora. Os números vão em HTML, para a fração sair empilhada. */
export const FOLHA = { L: 186, A: 250, R: 62, cx: 93, cy: 98 };
export function folha({ g = 'e', r = 'b', c = 'b', t = 'b' } = {}) {
  const { L, A, R, cx, cy } = FOLHA, s = [], rot = [], pol = (a, d) => [cx + d * Math.cos(rad(a)), cy - d * Math.sin(rad(a))];
  const ln = (x0, y0, x1, y1, cor, l, e = '') => s.push(`<line x1="${x0.toFixed(2)}" y1="${y0.toFixed(2)}" x2="${x1.toFixed(2)}" y2="${y1.toFixed(2)}" stroke="${cor}" stroke-width="${l}"${e}/>`);
  ln(cx - R - 22, cy, cx + R + 22, cy, '#44403C', 0.3); ln(cx, cy - R - 17, cx, cy + R + 17, '#44403C', 0.3);
  for (const a of NOTAVEIS16) if (a % 90) ln(cx, cy, ...pol(a, R), '#A8A29E', 0.2);
  s.push(`<circle cx="${cx}" cy="${cy}" r="${R}" fill="none" stroke="#1C1917" stroke-width="0.5"/>`);
  const item = (modo, x, y, w, h, html) => { if (modo) rot.push({ x, y, w, h, html: modo === 'e' ? html : null }); };
  for (const a of NOTAVEIS16) {
    const A0 = graus(a), [x, y] = pol(a, R);
    s.push(`<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r="1.1" fill="#1C1917"/>`);
    // sobre os eixos, os rótulos saem um pouco para o lado para a linha não os cortar
    const desvio = a % 180 === 0 ? [0, -4.2] : a % 90 === 0 ? [6.4, 0] : [0, 0], dentro = (d) => { const [u, v] = pol(a, d); return [u + desvio[0], v + desvio[1]]; };
    item(g, ...dentro(R - 8.5), 10, 5.6, escreve(A0, 'g').h); item(r, ...dentro(R - 20), 8.6, 8.6, escreve(A0, 'r').h);
    const co = Math.cos(rad(a)), se = Math.sin(rad(a)), w = 25, [u, v] = [x + co * 3.5 + Math.sign(Math.round(co * 1e6)) * (w / 2), y - se * (a % 90 ? 5 : 8)];
    item(c, a === 90 || a === 270 ? u + 14 : u, a % 180 ? v : v - 6, w, 9, `(${valor('cos', A0).h}, ${valor('sen', A0).h})`);
  }
  if (t) {
    const x0 = 33, y0 = 198, lw = 30, lh = 12;
    for (let i = 0; i <= 4; i++) { ln(x0, y0 + i * lh, x0 + 4 * lw, y0 + i * lh, '#44403C', 0.3); ln(x0 + i * lw, y0, x0 + i * lw, y0 + 4 * lh, '#44403C', 0.3); }
    [30, 45, 60].forEach((a, i) => rot.push({ x: x0 + lw * (i + 1.5), y: y0 + lh / 2, w: lw - 2, h: lh - 2, html: `<b>${a}°</b>` }));
    ['sen', 'cos', 'tg'].forEach((fn, j) => { rot.push({ x: x0 + lw / 2, y: y0 + lh * (j + 1.5), w: lw - 2, h: lh - 2, html: `<b>${fn}</b>` }); if (t === 'e') [30, 45, 60].forEach((a, i) => rot.push({ x: x0 + lw * (i + 1.5), y: y0 + lh * (j + 1.5), w: lw - 2, h: lh - 2, html: valor(fn, graus(a)).h })); });
  }
  return { svg: `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${L} ${A}">${s.join('')}</svg>`, rotulos: rot };
}
