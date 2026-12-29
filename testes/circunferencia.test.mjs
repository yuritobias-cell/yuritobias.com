/* Circunferência trigonométrica, os desenhos: lê o SVG e confere se cada segmento
   está onde deveria e se nenhum rótulo sai do quadro. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';
const T = await import(U + 'trigonometria.js'),
  C = await import(U + 'circunferencia.js');
const R = relato('desenhos da circunferência'),
  f = (onde, oque, ...x) => R.falha(oque, onde, ...x);
let n = 0;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  esc = (l) => l[ri(0, l.length - 1)];
for (let c = 0; c < casos(3000); c++) {
  const W = esc([330, 343, 460, 560, 600]),
    ver = new Set([...'tosncg'].filter(() => Math.random() < 0.35)),
    un = esc(['g', 'r']),
    g = Math.random() < 0.6 ? 15 * ri(-60, 60) : ri(-900, 900),
    a = T.graus(g),
    x = (g * Math.PI) / 180;
  const s = C.desenhaCirculo({ W, modo: 'ang', a, un, ver });
  n++;
  const q = `${g}° ${[...ver].join('')} ${un} ${W}`;
  if (/NaN|undefined|Infinity/.test(s)) f(q, 'texto');
  const Q = C.quadro({ W, tg: ver.has('t'), outras: ver.has('o') });
  const ls = [
    ...s.matchAll(/<line x1="([\d.-]+)" y1="([\d.-]+)" x2="([\d.-]+)" y2="([\d.-]+)" stroke="(#\w+)" stroke-width="([\d.]+)"/g),
  ].map((m) => ({
    a: [(+m[1] - Q.cx) / Q.R, (Q.cy - m[2]) / Q.R],
    b: [(+m[3] - Q.cx) / Q.R, (Q.cy - m[4]) / Q.R],
    cor: m[5],
    l: +m[6],
  }));
  const e = (0.12 / Q.R) * 1.01;
  const seg = (cor, l) => ls.filter((z) => z.cor === cor && z.l === l);
  const co = Math.cos(x),
    se = Math.sin(x),
    tg = se / co,
    zc = Math.abs(co) < 1e-9,
    zs = Math.abs(se) < 1e-9;
  const bate = (z, p, d) => z && Math.hypot(z.a[0] - p[0], z.a[1] - p[1]) < e && Math.hypot(z.b[0] - d[0], z.b[1] - d[1]) < e;
  const lim = (v, l) => Math.max(-l, Math.min(l, v));
  if (!bate(seg(C.COR.cos, 5)[0], [0, 0], [co, 0])) f(q, 'cos');
  if (!bate(seg(C.COR.sen, 5)[0], [0, 0], [0, se])) f(q, 'sen');
  const st = seg(C.COR.tg, 5)[0];
  const quer = (ver.has('t') || ver.has('o')) && !zc && !zs;
  if (!!st !== quer) f(q, 'tg existe?', !!st);
  if (st && !bate(st, [1, 0], [1, lim(tg, Q.ay)])) f(q, 'tg', st.b);
  if (ver.has('o')) {
    const d = 5 / Q.R;
    const se2 = seg(C.COR.sec, 3.5)[0],
      cs = seg(C.COR.cossec, 3.5)[0],
      ct = seg(C.COR.cotg, 4.5)[0];
    if (!zc && !bate(se2, [0, -d], [lim(1 / co, Q.ax), -d])) f(q, 'sec', se2?.b);
    if (zc && se2) f(q, 'sec demais');
    if (!zs && !bate(cs, [-d, 0], [-d, lim(1 / se, Q.ay)])) f(q, 'cossec');
    if (!zs && !zc && !bate(ct, [0, 1], [lim(co / se, Q.ax), 1])) f(q, 'cotg');
  }
  const P = s.match(/<circle cx="([\d.]+)" cy="([\d.]+)" r="8"/);
  if (Math.hypot((P[1] - Q.cx) / Q.R - co, (Q.cy - P[2]) / Q.R - se) > e) f(q, 'P');
  const txt = [...s.matchAll(/<text x="([\d.-]+)" y="([\d.-]+)"[^>]*font-size="(\d+)"[^>]*>([^<]+)</g)].map((m) => ({
    t: m[4],
    w: m[4].length * m[3] * 0.5,
    x: +m[1],
    y: +m[2] - m[3] * 0.72,
    h: m[3] * 0.76,
  }));
  for (let i = 0; i < txt.length; i++) {
    const u = txt[i];
    if (u.x - u.w / 2 < -4 || u.x + u.w / 2 > W + 4 || u.y < -2 || u.y + u.h > Q.H + 3) f(q, 'fora', u.t);
  }
}
for (let c = 0; c < casos(1500); c++) {
  const fn = esc(['sen', 'cos', 'tg']),
    rel = esc(Object.keys(T.RELS)),
    k = T.leValor((Math.random() < 0.5 ? '-' : '') + esc(['0', '1/2', '√3/2', '1', '0,37', '1,2', '3', '√3'])),
    un = esc(['g', 'r']),
    W = esc([340, 560]),
    sol = T.resolve(fn, rel, k, un);
  const s =
    C.desenhaCirculo({
      W,
      modo: 'eq',
      a: T.graus(0),
      un,
      ver: new Set(Math.random() < 0.4 ? 'n' : ''),
      eq: { fn, rel, k, sol },
    }) + C.desenhaGrafico({ W: W * 2, H: 220, modo: 'eq', a: T.graus(0), un, fn, eq: { k, sol } });
  n++;
  if (/NaN|undefined|Infinity/.test(s)) R.falha('texto', fn, rel, T.textoK(k));
}
for (let c = 0; c < casos(1000); c++) {
  const fn = esc(Object.keys(T.FUNCOES)),
    a = T.graus(ri(-1500, 1500)),
    W = esc([340, 1100]);
  const s = C.desenhaGrafico({ W, H: 220, modo: 'ang', a, un: esc(['g', 'r']), fn });
  n++;
  if (/NaN|undefined|Infinity/.test(s)) R.falha('gráfico', fn, T.gDe(a));
}
const fo = C.folha({ g: 'e', r: 'e', c: 'e', t: 'e' });
for (let i = 0; i < fo.rotulos.length; i++) {
  const u = fo.rotulos[i];
  if (u.x - u.w / 2 < -0.5 || u.x + u.w / 2 > 186.5) R.falha('folha fora', u.html);
  for (let j = 0; j < i; j++) {
    const v = fo.rotulos[j];
    if (Math.abs(u.x - v.x) < (u.w + v.w) / 2 - 0.3 && Math.abs(u.y - v.y) < (u.h + v.h) / 2 - 0.3)
      R.falha('folha com rótulos encostados', u.html.replace(/<[^>]+>/g, ''), '/', v.html.replace(/<[^>]+>/g, ''));
  }
}
R.fim(`${mil(n)} desenhos e a folha para completar`);
