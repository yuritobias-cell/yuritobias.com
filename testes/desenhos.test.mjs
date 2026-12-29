/* Desenhos no plano cartesiano: pontos inteiros e dentro da malha, sem ponto repetido,
   sem ponto inútil no meio de uma reta e sem traço passando duas vezes. */
import { U, relato } from './apoio/ambiente.mjs';
const { DESENHOS } = await import(U + 'desenhos-cartesianos.js');
const R = relato('desenhos');
const ids = new Set();
const erro = (d, m) => R.falha(d.id, m);
const cz = (o, a, b) => (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]);
for (const d of DESENHOS) {
  if (ids.has(d.id)) erro(d, 'id repetido');
  ids.add(d.id);
  const segs = [],
    verts = new Set();
  d.tracos.forEach((t, ti) => {
    t.forEach((p, i) => {
      if (!p.every((v) => Number.isInteger(v) && v >= 0 && v <= 26)) erro(d, `fora da faixa ${p}`);
      if (t.length > 1) verts.add(p.join());
      if (i) {
        if (p.join() === t[i - 1].join()) erro(d, `ponto repetido ${p}`);
        segs.push([t[i - 1], p, ti]);
      }
      if (i && i < t.length - 1 && cz(t[i - 1], p, t[i + 1]) === 0)
        erro(d, `colinear no traço ${ti + 1}: ${t[i - 1]} ${p} ${t[i + 1]}`);
    });
  });
  for (const t of d.tracos) if (t.length === 1 && verts.has(t[0].join())) erro(d, `ponto solto sobre vértice ${t[0]}`);
  for (let i = 0; i < segs.length; i++)
    for (let j = i + 1; j < segs.length; j++) {
      const [a, b, ti] = segs[i],
        [c, e, tj] = segs[j];
      if (cz(a, b, c) || cz(a, b, e)) continue;
      const k = a[0] !== b[0] ? 0 : 1;
      const lo = Math.max(Math.min(a[k], b[k]), Math.min(c[k], e[k])),
        hi = Math.min(Math.max(a[k], b[k]), Math.max(c[k], e[k]));
      if (hi > lo) erro(d, `segmentos sobrepostos: traço ${ti + 1} (${a})-(${b}) e traço ${tj + 1} (${c})-(${e})`);
    }
}
R.fim(`${DESENHOS.length} desenhos`);
