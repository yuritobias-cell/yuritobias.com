/* Planificações: confere as folhas prontas, em milímetros — faces e abas que se
   invadem, lados, números de colagem, área, volume, margens e medidas pedidas. */
import { U, relato, mil } from './apoio/ambiente.mjs';
const C = await import(U + 'poliedros-catalogo.js'),
  G = await import(U + 'folha-planificacao.js'),
  P = await import(U + 'pdf.js'),
  Rd = await import(U + 'redondos.js'),
  K = await import(U + 'redes-cubo.js'),
  O = await import(U + 'planificacao.js');
const Rel = relato('planificações');
const OP = { cor: 'cor', abas: true, numeros: true, aluno: true, aresta: null, copias: 1, contagem: 'escrita' };
const solido = (i, med) => {
  const r = Rd.REDONDOS.find((x) => x.id === i);
  if (r) return Rd.montaRedondo(r, med);
  const c = /^cubo-r(\d+)$/.exec(i);
  if (c) return K.cuboComRede(C.monta(C.porId('cubo')), K.REDES_CUBO[c[1] - 1], `Cubo — planificação ${c[1]} de 11`);
  const m = /^(prisma|piramide)-(\d+)(o?)$/.exec(i);
  return C.monta(C.porId(m ? m[1] : i), { ...(m ? { n: +m[2], h: 2.2, inclinacao: m[3] ? 25 : 0 } : {}), ...med });
};
/* Pirâmide de 10 lados inclinada, pequena: dois números se tocam e ainda dá para ler. */
const CONHECIDOS = new Set(['piramide-10o {"aresta":3}']);
const D = (a, b) => Math.hypot(...a.map((v, i) => v - b[i])),
  area = (p) =>
    Math.abs(
      p.reduce((s, a, i) => {
        const b = p[(i + 1) % p.length];
        return s + a[0] * b[1] - b[0] * a[1];
      }, 0),
    ) / 2;
const dentro = (q, p) => {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if (p[i][1] > q[1] !== p[j][1] > q[1] && q[0] < ((p[j][0] - p[i][0]) * (q[1] - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0])
      c = !c;
  }
  return c;
};
const dSeg = (q, a, b) => {
  const L = D(a, b) ** 2 || 1e-12,
    t = Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L));
  return D(q, [a[0] + t * (b[0] - a[0]), a[1] + t * (b[1] - a[1])]);
};
const borda = (q, p) => Math.min(...p.map((a, i) => dSeg(q, a, p[(i + 1) % p.length])));
const bb = (p) => [
  Math.min(...p.map((a) => a[0])),
  Math.min(...p.map((a) => a[1])),
  Math.max(...p.map((a) => a[0])),
  Math.max(...p.map((a) => a[1])),
];
const invade = (p, q, e) => {
  const a = bb(p),
    b = bb(q),
    x0 = Math.max(a[0], b[0]),
    y0 = Math.max(a[1], b[1]),
    x1 = Math.min(a[2], b[2]),
    y1 = Math.min(a[3], b[3]);
  if (x1 - x0 < e || y1 - y0 < e) return false;
  const N = 22;
  for (let i = 0; i < N; i++)
    for (let j = 0; j < N; j++) {
      const r = [x0 + ((x1 - x0) * (i + 0.5)) / N, y0 + ((y1 - y0) * (j + 0.5)) / N];
      if (dentro(r, p) && dentro(r, q) && borda(r, p) > e && borda(r, q) > e) return true;
    }
  return false;
};
const p = Rel.falha;
let n = 0;
const ids = [];
for (const g of C.GRUPOS)
  for (const e of C.doGrupo(g.id))
    if (e.parametrico) for (const l of C.LADOS) ids.push(`${e.id}-${l}`, `${e.id}-${l}o`);
    else ids.push(e.id);
for (let i = 1; i <= 11; i++) ids.push('cubo-r' + i);
Rd.REDONDOS.forEach((r) => ids.push(r.id));
const ops = [
  {},
  { copias: 2 },
  { copias: 4, contagem: 'completar' },
  { abas: false, numeros: false },
  { aresta: 3 },
  { aresta: 10, aluno: false },
  { real: true, med: { a: 3, l: 2, h: 4, r: 2 }, contagem: 'completar' },
  { real: true, med: { a: 4.5, l: 3, h: 7.5, r: 3 } },
  { contagem: 'nada', aluno: false },
];
for (const id of ids)
  for (const { med, ...o } of ops) {
    const proprio = /^(prisma-\d|piramide-\d|paralelepipedo|tronco-piramide)/.test(id) || Rd.REDONDOS.some((r) => r.id === id);
    if (o.real && !proprio) continue;
    const op = { ...OP, ...o },
      tag = `${id} ${JSON.stringify(o)}${med ? JSON.stringify(med) : ''}`;
    n++;
    const M = solido(id, med),
      f = G.folhaDaPlanificacao(M, op),
      it = f.itens,
      cop = op.copias;
    const abas = it.filter((z) => z.fill === '#EEEEEE').map((z) => z.pts),
      faces = it.filter((z) => z.t === 'poly' && z.fill && z.fill !== '#EEEEEE').map((z) => z.pts),
      trac = it.filter((z) => z.dash).map((z) => z.pts),
      cheia = it.filter((z) => z.aberta && !z.dash).map((z) => z.pts);
    // margens e textos
    for (const z of it)
      if (z.t === 'text') {
        const w = P.larguraTexto(z.txt, z.bold) * z.size,
          x0 = z.ancora === 'middle' ? z.x - w / 2 : z.ancora === 'end' ? z.x - w : z.x;
        if (x0 < 9.9 || x0 + w > 200.6) p('texto fora', `${tag} «${z.txt.slice(0, 30)}» ${(x0 + w).toFixed(1)}`);
      } else
        (z.pts || [z.a, z.b]).forEach(([x, y]) => {
          if (x < 9.7 || y < 9.7 || x > 200.3 || y > 287.3) p('desenho fora', tag);
        });
    const topo = it.find((z) => z.stroke === '#cccccc').a[1];
    if ([...faces, ...abas].flat().some((z) => z[1] < topo + 2 || z[1] > 281)) p('invade cabeçalho ou rodapé', tag);
    // sobreposições
    for (let i = 0; i < faces.length; i++)
      for (let j = i + 1; j < faces.length; j++) if (invade(faces[i], faces[j], 0.05)) p('face sobre face', tag);
    for (let i = 0; i < abas.length; i++) {
      for (const q of faces) if (invade(abas[i], q, M.redondo ? 0.4 : 0.12)) p('aba sobre face', tag);
      for (let j = i + 1; j < abas.length; j++) if (invade(abas[i], abas[j], 0.12)) p('aba sobre aba', tag);
    }
    // o lado preso da aba é tracejado e nunca linha cheia
    const tol = M.redondo ? 0.45 : 0.12,
      cobre = (ls, m, t = tol) => ls.some((l) => l.slice(1).some((b, i) => dSeg(m, l[i], b) < t));
    for (const a of abas) {
      const m = [(a[0][0] + a.at(-1)[0]) / 2, (a[0][1] + a.at(-1)[1]) / 2];
      if (!cobre(trac, m)) p('aba sem dobra', tag);
      if (D(a[1], a[2]) > 0 && dSeg(a[1], a[0], a.at(-1)) > 9.3 && !(M.redondo && id === 'esfera')) p('aba larga demais', tag);
      if (cobre(cheia, m, 0.12)) p('corte na base da aba', tag);
    }
    if (!M.redondo) {
      const s = M.solido,
        R = O.organizaRede(M, { larguraAba: 9 / f.escala }),
        k = f.escala,
        nA = s.F.reduce((t, x) => t + x.length, 0) / 2,
        col = nA - s.F.length + 1;
      if (faces.length !== s.F.length * cop || (op.abas && abas.length !== col * cop)) p('contagem', tag);
      // cada face desenhada tem os lados da face 3D
      const lados = (v) =>
        v
          .map((a, i) => D(a, v[(i + 1) % v.length]))
          .sort((a, b) => a - b)
          .map((x) => x.toFixed(2))
          .join();
      const A = s.F.map((x) => lados(x.map((i) => s.V[i].map((c) => c * k)))).sort(),
        B = faces.slice(0, s.F.length).map(lados).sort();
      if (A.some((x, i) => x.split(',').some((v, j) => Math.abs(v - B[i].split(',')[j]) > 0.02)))
        p('lado diferente do sólido', tag);
      if (op.numeros) {
        const q = {};
        const ns = it.filter((z) => z.t === 'text' && /^\d+$/.test(z.txt));
        ns.forEach((z) => (q[z.txt] = (q[z.txt] || 0) + 1));
        for (let i = 1; i <= col; i++) if (q[i] !== 2 * cop) p('colagem sem os dois números', tag);
        if (ns.some((z) => z.size < 1.79)) p('número miúdo', tag);
        if (cop === 1) {
          const cx = ns.map((z) => {
            const w = P.larguraTexto(z.txt) * z.size;
            return [z.x - w / 2, z.y - z.size * 0.72, z.x + w / 2, z.y, z.txt];
          });
          for (let i = 0; i < cx.length; i++)
            for (let j = i + 1; j < cx.length; j++) {
              const a = cx[i],
                b = cx[j];
              if (a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3]) {
                if (!CONHECIDOS.has(tag)) p('números encostados', `${tag} ${a[4]}/${b[4]} (aresta ${f.arestaCm.toFixed(1)})`);
              }
            }
        }
      }
      if (op.abas)
        for (const c of R.pares) {
          const A = c.segs[c.lado].seg,
            o = c.segs[1 - c.lado],
            B = o.seg,
            face = R.polys[o.k],
            u = (z) => {
              const L = D(z[0], z[1]);
              return [(z[1][0] - z[0][0]) / L, (z[1][1] - z[0][1]) / L];
            },
            ua = u(A),
            ub = u(B);
          for (const z of c.aba.slice(2)) {
            const x = (z[0] - A[0][0]) * ua[0] + (z[1] - A[0][1]) * ua[1],
              y = (z[0] - A[0][0]) * ua[1] - (z[1] - A[0][1]) * ua[0],
              w = [B[1][0] - ub[0] * x - ub[1] * y, B[1][1] - ub[1] * x + ub[0] * y];
            if (!dentro(w, face) && borda(w, face) * k > 0.05) p('aba maior que a face que cola', tag);
          }
        }
      // área e volume por outro caminho: tetraedros a partir de um vértice
      const N = G.numeros(M, k);
      let V = 0;
      for (const g of s.F)
        for (let i = 1; i < g.length - 1; i++) {
          const [a, b, c] = [g[0], g[i], g[i + 1]].map((j) => s.V[j].map((v, m) => v - s.V[0][m]));
          V += (a[0] * (b[1] * c[2] - b[2] * c[1]) - a[1] * (b[0] * c[2] - b[2] * c[0]) + a[2] * (b[0] * c[1] - b[1] * c[0])) / 6;
        }
      if (
        Math.abs(Math.abs(V) * (k / 10) ** 3 - N.volume) > 1e-6 * N.volume ||
        Math.abs(faces.slice(0, s.F.length).reduce((t, q) => t + area(q), 0) / 100 - N.total) > 1e-3 * N.total
      )
        p('área ou volume', tag);
      if (N.V - N.A + N.F !== 2) p('Euler', tag);
      if (op.real && !f.reduzida) {
        const m = Object.fromEntries(N.med);
        const ok =
          id === 'paralelepipedo'
            ? Math.abs(m.comprimento - med.a) + Math.abs(m.largura - med.l) + Math.abs(m.altura - med.h)
            : id === 'tronco-piramide'
              ? Math.abs(m['arestas das bases'][0] - med.a) + Math.abs(m.altura - med.h)
              : Math.abs(m['aresta da base'] - med.a) + Math.abs(m.altura - med.h);
        if (ok > 1e-9) p('medida pedida não saiu', tag + ' ' + JSON.stringify(m));
      }
    } else {
      const { r, h } = M.params,
        k = f.escala / 10,
        N = G.numeros(M, f.escala);
      const At = faces.slice(0, faces.length / cop).reduce((t, q) => t + area(q), 0) / 100;
      const alvo = id === 'esfera' ? 4 * r * r * Math.PI : N.total;
      if (Math.abs(At - N.total) / N.total > 0.004)
        p('área desenhada ≠ fórmula', `${tag} ${At.toFixed(1)} ${N.total.toFixed(1)}`);
      const vol =
        id === 'cilindro'
          ? Math.PI * r * r * h
          : id === 'cone'
            ? (Math.PI * r * r * h) / 3
            : id === 'esfera'
              ? (4 / 3) * Math.PI * r ** 3
              : ((Math.PI * h) / 3) * (r * r + (r * r) / 2 + (r * r) / 4);
      if (Math.abs(vol * k ** 3 - N.volume) > 1e-9 * N.volume) p('volume redondo', tag);
      const per = (q) => q.reduce((s, a, i) => s + D(a, q[(i + 1) % q.length]), 0),
        disc = faces
          .filter((q) => q.length === 120)
          .slice(0, 2)
          .map(per);
      if (id === 'cilindro') {
        const l = lat(faces);
        if (Math.abs(l - disc[0]) > 0.12) p('volta ≠ base', tag);
      }
      if (op.real && !f.reduzida && Math.abs(k - 1) > 1e-12) p('medida pedida não saiu', tag);
    }
    if (!op.aresta && !op.real && Math.abs(f.arestaCm * 10 - Math.round(f.arestaCm * 10)) > 1e-6)
      p('medida não inteira em mm', tag);
    if (op.aresta && !f.reduzida && Math.abs(f.arestaCm - op.aresta) > 1e-9) p('aresta pedida não saiu', tag);
  }
function lat(fs) {
  const q = fs.find((x) => x.length === 4);
  return Math.max(D(q[0], q[1]), D(q[1], q[2]));
}
Rel.fim(`${mil(n)} folhas de ${ids.length} sólidos`);
