/* Simulador de Poliedros: contagens, formas, redes, medidas, teste do segmento, frases e endereço.
   As contagens vêm de uma tabela escrita à mão; o que está dentro ou fora de cada côncavo é decidido
   por conta (o prisma pelo polígono da base, o cubo menos a pirâmide…), sem passar pela malha. */
import { readFileSync } from 'node:fs';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';

const C = await import(U + 'poliedros-catalogo.js'),
  P = await import(U + 'poliedros.js'),
  T = await import(U + 'poliedros-painel.js');
const R = relato('Simulador de Poliedros');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const perto = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const num = (t) => Number(t.replace(',', '.'));
const sub = (a, b) => a.map((v, i) => v - b[i]),
  esc = (a, b) => a.reduce((s, v, i) => s + v * b[i], 0);
const vet = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const D = (a, b) => Math.hypot(...sub(a, b));
const plano = (V, f) => {
  let n = [0, 0, 0];
  for (let i = 1; i + 1 < f.length; i++) n = n.map((v, k) => v + vet(sub(V[f[i]], V[f[0]]), sub(V[f[i + 1]], V[f[0]]))[k]);
  const l = Math.hypot(...n);
  return [n.map((v) => v / l), esc(n, V[f[0]]) / l];
};
const texto = (h) => h.replace(/<[^>]+>/g, '');

// ---- a tabela: vértices, arestas, faces por número de lados, faces em cada vértice (regulares e arquimedianos), convexo?
const TABELA = {
  tetraedro: [4, 6, { 3: 4 }, '3.3.3', true],
  cubo: [8, 12, { 4: 6 }, '4.4.4', true],
  octaedro: [6, 12, { 3: 8 }, '3.3.3.3', true],
  dodecaedro: [20, 30, { 5: 12 }, '5.5.5', true],
  icosaedro: [12, 30, { 3: 20 }, '3.3.3.3.3', true],
  'tetraedro-truncado': [12, 18, { 3: 4, 6: 4 }, '3.6.6', true],
  cuboctaedro: [12, 24, { 3: 8, 4: 6 }, '3.3.4.4', true],
  'cubo-truncado': [24, 36, { 3: 8, 8: 6 }, '3.8.8', true],
  'octaedro-truncado': [24, 36, { 4: 6, 6: 8 }, '4.6.6', true],
  rombicuboctaedro: [24, 48, { 3: 8, 4: 18 }, '3.4.4.4', true],
  icosidodecaedro: [30, 60, { 3: 20, 5: 12 }, '3.3.5.5', true],
  'icosaedro-truncado': [60, 90, { 5: 12, 6: 20 }, '5.6.6', true],
  paralelepipedo: [8, 12, { 4: 6 }, null, true],
  'tronco-piramide': [8, 12, { 4: 6 }, null, true],
  'terco-cubo': [5, 8, { 3: 4, 4: 1 }, null, true],
  'dodecaedro-rombico': [14, 24, { 4: 12 }, null, true],
  bipiramide: [7, 15, { 3: 10 }, null, true],
  'prisma-l': [12, 18, { 4: 6, 6: 2 }, null, false],
  'prisma-estrela': [20, 30, { 4: 10, 10: 2 }, null, false],
  'piramide-seta': [5, 8, { 3: 4, 4: 1 }, null, false],
  'cubo-escavado': [9, 16, { 3: 4, 4: 5 }, null, false],
  'octaedro-estrelado': [14, 36, { 3: 24 }, null, false],
};
const SOLIDOS = C.CATALOGO.filter((e) => !e.parametrico).map((e) => [e.id, C.monta(e), TABELA[e.id]]);
confere(
  SOLIDOS.every(([, , t]) => t) && SOLIDOS.length === Object.keys(TABELA).length,
  'sólido fora da tabela',
  SOLIDOS.filter(([, , t]) => !t).map(([i]) => i),
);
const varia = [];
for (const tipo of ['prisma', 'piramide'])
  for (const n of C.LADOS)
    for (const inclinacao of [0, 1, 25, 50])
      for (const h of [1, 2.2, 3.2]) {
        const prisma = tipo === 'prisma';
        varia.push([
          `${tipo}-${n} ${inclinacao}° h${h}`,
          C.monta(C.porId(tipo), { n, h, inclinacao }),
          prisma
            ? [2 * n, 3 * n, n === 4 ? { 4: 6 } : { 4: n, [n]: 2 }, null, true]
            : [n + 1, 2 * n, n === 3 ? { 3: 4 } : { 3: n, [n]: 1 }, null, true],
        ]);
      }

for (const [id, M, [V, A, faces, bico, convexo]] of [...SOLIDOS, ...varia]) {
  const s = M.solido,
    c = T.contas(M),
    F = Object.values(faces).reduce((a, b) => a + b);
  // contas e frases do painel
  confere(c.V === V && c.A === A && c.F === F, 'vértices, arestas ou faces', id, c);
  confere(c.euler === `V − A + F = ${V} − ${A} + ${F} = 2`, 'Relação de Euler', id, c.euler);
  const m = c.pelasFaces.match(/^A = \((.+)\) ÷ 2 = (\d+) ÷ 2 = (\d+)$/),
    parc = m && m[1].split(' + ').map((x) => x.split('·').map(Number));
  confere(
    m &&
      parc.every(([q, l]) => faces[l] === q) &&
      parc.length === Object.keys(faces).length &&
      Number(m[2]) === 2 * A &&
      Number(m[3]) === A,
    'arestas pelas faces',
    id,
    c.pelasFaces,
  );
  // superfície fechada: cada aresta uma vez em cada sentido; faces planas; volume positivo
  const sent = new Set();
  let repete = false;
  for (const f of s.F)
    f.forEach((a, i) => {
      const k = `${a}>${f[(i + 1) % f.length]}`;
      repete ||= sent.has(k);
      sent.add(k);
    });
  confere(!repete && [...sent].every((k) => sent.has(k.split('>').reverse().join('>'))), 'superfície aberta ou face virada', id);
  const pl = s.F.map((f) => plano(s.V, f));
  confere(
    s.F.every((f, k) => f.every((i) => perto(esc(pl[k][0], s.V[i]), pl[k][1], 1e-9))),
    'face torta',
    id,
  );
  confere(P.volumeOrientado(s) > 0, 'sólido do avesso', id);
  // convexo pela definição dos planos, para todos os vértices e todas as faces
  const porPlanos = pl.every(([n, d]) => s.V.every((q) => esc(n, q) <= d + 1e-9));
  confere(porPlanos === convexo && M.convexo === convexo, 'convexo ou côncavo', id, porPlanos, M.convexo);
  // legenda: as quantidades somam as faces
  const leg = M.legenda.map((l) => [Number(l.texto.match(/^\d+/)[0]), s.papel.filter((p) => p === l.papel).length]);
  confere(
    leg.every(([a, b]) => a === b) && leg.reduce((a, [q]) => a + q, 0) === F,
    'legenda das faces',
    id,
    M.legenda.map((l) => l.texto),
  );
  if (bico) {
    const L = P.arestas(s).map((e) => D(s.V[e.a], s.V[e.b])),
      raio = s.F.every((f) => {
        const g = f.map((i) => s.V[i]),
          o = [0, 1, 2].map((k) => g.reduce((x, q) => x + q[k], 0) / g.length);
        return g.every((q) => perto(D(q, o), D(g[0], o), 1e-9));
      });
    confere(L.every((l) => perto(l, L[0], 1e-9)) && raio, 'face não regular', id);
    confere(
      s.V.every(
        (_, i) =>
          s.F.filter((f) => f.includes(i))
            .map((f) => f.length)
            .sort((x, y) => x - y)
            .join('.') === bico,
      ),
      'faces em cada vértice',
      id,
    );
  }

  // a rede: dobradiças juntas em toda a abertura, nada abaixo do chão, faces inteiras e sem sobreposição
  const [T0, ...Ts] = [0, 0.3, 0.7, 1].map((t) => P.transformacoes(s, M.rede, t));
  confere(
    T0.every((A2) => s.V.every((p) => D(P.aplica(A2, p), p) < 1e-9)),
    'rede fechada mexe no sólido',
    id,
  );
  for (const X of Ts)
    confere(
      M.rede.dobra.every(
        (d) => !d || [d.a, d.b].every((i) => D(P.aplica(X[M.rede.dobra.indexOf(d)], s.V[i]), P.aplica(X[d.pai], s.V[i])) < 1e-9),
      ),
      'dobradiça solta',
      id,
    );
  // quase todos abrem sobre o chão; o estrelado não tem face de apoio e abre no alto, apoiado nos bicos
  const ys = s.F.flatMap((f, k) => f.map((i) => P.aplica(Ts[2][k], s.V[i])[1]));
  confere(
    ys.every((y) => perto(y, ys[0], 1e-8)) && (id === 'octaedro-estrelado' ? ys[0] > 0 : perto(ys[0], 0, 1e-8)),
    'rede aberta fora do plano',
    id,
  );
  const pol = s.F.map((f, k) =>
    f.map((i) => {
      const p = P.aplica(Ts[2][k], s.V[i]);
      return [p[0], p[2]];
    }),
  );
  confere(!sobrepoe(pol), 'faces da rede se cobrem', id);
}
function noPol([x, y], p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++)
    if (p[i][1] > y !== p[j][1] > y && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  return c;
}
/* pontos sorteados dentro de cada face, um pouco longe da borda, não podem cair em outra */
function sobrepoe(pol) {
  return pol.some((p, k) => {
    const tri = P.triangula2(p);
    return tri.some((t) =>
      Array.from({ length: 12 }).some(() => {
        let u = Math.random(),
          v = Math.random();
        if (u + v > 1) {
          u = 1 - u;
          v = 1 - v;
        }
        const [a, b, c] = t.map((i) => p[i]),
          g = [0, 1].map((j) => (a[j] + b[j] + c[j]) / 3);
        const q = [0, 1].map((j) => g[j] + 0.98 * (a[j] + (b[j] - a[j]) * u + (c[j] - a[j]) * v - g[j]));
        return pol.some((o, i) => i !== k && noPol(q, o));
      }),
    );
  });
}

// ---- a moldura do texto "Relação de Euler": um furo atravessado faz a conta dar 0
{
  const q = (r, y) => [
      [-r, y, -r],
      [r, y, -r],
      [r, y, r],
      [-r, y, r],
    ],
    F = [];
  // quatro anéis de quatro vértices: fora embaixo, fora em cima, dentro em cima, dentro embaixo
  for (let a = 0; a < 4; a++)
    for (let i = 0; i < 4; i++) {
      const b = (a + 1) % 4,
        j = (i + 1) % 4;
      F.push([4 * a + i, 4 * a + j, 4 * b + j, 4 * b + i]);
    }
  const m = T.contas({ solido: { V: [...q(2, 0), ...q(2, 1), ...q(1, 1), ...q(1, 0)], F } });
  confere(m.euler === 'V − A + F = 16 − 32 + 16 = 0', 'a moldura com furo', m.euler);
}

// ---- volumes que se sabe de cor, pela aresta
const aresta = (s) => D(s.V[s.F[0][0]], s.V[s.F[0][1]]),
  r5 = Math.sqrt(5);
const VOL = {
  tetraedro: Math.SQRT2 / 12,
  cubo: 1,
  octaedro: Math.SQRT2 / 3,
  dodecaedro: (15 + 7 * r5) / 4,
  icosaedro: (5 * (3 + r5)) / 12,
  cuboctaedro: (5 * Math.SQRT2) / 3,
  'octaedro-truncado': 8 * Math.SQRT2,
  'icosaedro-truncado': (125 + 43 * r5) / 4,
};
for (const [id, M] of SOLIDOS)
  if (VOL[id]) confere(perto(P.volumeOrientado(M.solido) / aresta(M.solido) ** 3, VOL[id], 1e-9), 'volume', id);
{
  const M = SOLIDOS.find(([i]) => i === 'terco-cubo')[1];
  confere(perto(P.volumeOrientado(M.solido) * 3, 8, 1e-9), 'um terço do cubo');
}

// ---- a rede não depende do sort do navegador: com outra ordenação, igualmente correta, sai a mesma
{
  const chave = () =>
    SOLIDOS.map(([id]) => {
      const r = C.monta(C.porId(id)).rede;
      return id + r.raiz + ':' + r.dobra.map((d) => (d ? d.pai : -1));
    });
  const antes = chave(),
    nativo = Array.prototype.sort;
  Object.defineProperty(Array.prototype, 'sort', {
    configurable: true,
    writable: true,
    value(f = (a, b) => (String(a) < String(b) ? -1 : String(a) > String(b) ? 1 : 0)) {
      const junta = (l) => {
        if (l.length < 2) return l;
        const m = l.length >> 1,
          a = junta(l.slice(0, m)),
          b = junta(l.slice(m)),
          o = [];
        while (a.length && b.length) o.push(f(a[0], b[0]) <= 0 ? a.shift() : b.shift());
        return [...o, ...a, ...b];
      };
      junta([...this]).forEach((v, i) => {
        this[i] = v;
      });
      return this;
    },
  });
  const depois = chave();
  Object.defineProperty(Array.prototype, 'sort', { configurable: true, writable: true, value: nativo });
  antes.forEach((a, i) => confere(a === depois[i], 'a rede muda com o navegador', a, depois[i]));
}

// ---- o segmento: dentro ou fora decidido por conta, com uma folga para mais e para menos na superfície
const E = 1e-5;
function regra(id, M) {
  const s = M.solido,
    pl = (S) => S.F.map((f) => plano(S.V, f)),
    em = (ps, q, e) => ps.every(([n, d]) => esc(n, q) <= d + e);
  if (M.convexo) {
    const ps = pl(s);
    return (q, e) => em(ps, q, e);
  }
  const H = Math.max(...s.V.map((v) => v[1]));
  const beira = ([x, y], p) =>
    Math.min(
      ...p.map((a, i) => {
        const b = p[(i + 1) % p.length],
          L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2,
          t = Math.max(0, Math.min(1, ((x - a[0]) * (b[0] - a[0]) + (y - a[1]) * (b[1] - a[1])) / L));
        return Math.hypot(x - a[0] - t * (b[0] - a[0]), y - a[1] - t * (b[1] - a[1]));
      }),
    );
  const chapa = (q, p, e) => (e > 0 ? noPol(q, p) || beira(q, p) <= e : noPol(q, p) && beira(q, p) >= -e);
  if (id.startsWith('prisma-')) {
    // a base pode ter ficado em cima, se a rede abre pela outra
    const b = s.F[0].map((i) => s.V[i]);
    return (q, e) =>
      q[1] >= -e &&
      q[1] <= H + e &&
      chapa(
        [q[0], q[2]],
        b.map((v) => [v[0], v[2]]),
        e,
      );
  }
  if (id === 'piramide-seta') {
    const a = s.V[4],
      P0 = s.F[0].map((i) => s.V[i]),
      [n, d] = plano(s.V, s.F[0]),
      alt = d - esc(n, a);
    return (q, e) => {
      const k = (esc(n, q) - esc(n, a)) / alt;
      if (k < 1e-3) return e > 0;
      if (k > 1 + e) return false;
      const u = q.map((v, i) => a[i] + (v - a[i]) / k); // projeta do vértice no plano da base
      const e1 = sub(P0[1], P0[0]).map((v) => v / D(P0[1], P0[0])),
        e2 = vet(n, e1),
        xy = (p) => [esc(sub(p, P0[0]), e1), esc(sub(p, P0[0]), e2)];
      return (e > 0 || k <= 1 + e) && chapa(xy(u), P0.map(xy), (e / k) * 4);
    };
  }
  if (id === 'cubo-escavado') {
    // o cubo são os 8 vértices de fora; a cavidade, a pirâmide do nono
    const w = s.V.length - 1,
      boca = s.F.filter((_, k) => s.papel[k] === 'cavidade');
    const cubo = s.F.filter((_, k) => s.papel[k] !== 'cavidade').map((f) => plano(s.V, f)),
      roda = boca.map((f) => f[0]);
    cubo.push(
      ((o) => [o[0].map((v) => -v), -Math.min(...s.V.slice(0, w).map((v) => esc(o[0], v)))])(
        cubo.find(([n]) =>
          s.V.slice(0, w)
            .filter((v) => roda.includes(s.V.indexOf(v)))
            .every((v, _, l) => perto(esc(n, v), esc(n, l[0]), 1e-9)),
        ),
      ),
    );
    const cav = boca.map((f) => plano(s.V, f)); // normais do sólido: apontam para dentro da cavidade
    return (q, e) => em(cubo, q, e) && !cav.every(([n, d]) => esc(n, q) > d + e);
  }
  // octaedro estrelado: a união de dois tetraedros, com os 8 bicos divididos pela distância (vizinhos no mesmo)
  const bicos = s.V.map((v) => v).filter((_, i) => s.F.filter((f) => f.includes(i)).length === 3),
    L = Math.max(...bicos.map((b) => D(b, bicos[0]))),
    a = bicos.filter((b) => perto(D(b, bicos[0]), L * Math.sqrt(2 / 3), 1e-6) || b === bicos[0]);
  const tetra = (v) => {
      const S = P.casco(
        v.map((p) =>
          sub(
            p,
            bicos.reduce((o, b) => o.map((x, i) => x + b[i] / 8), [0, 0, 0]),
          ),
        ),
      );
      return pl(S);
    },
    o = bicos.reduce((x, b) => x.map((y, i) => y + b[i] / 8), [0, 0, 0]);
  const dois = [tetra(a), tetra(bicos.filter((b) => !a.includes(b)))];
  return (q, e) => dois.some((t) => em(t, sub(q, o), e));
}
let segs = 0,
  cortados = 0;
for (const [id, M] of [...SOLIDOS, ...varia.filter((_, i) => i % 9 === 4)]) {
  const s = M.solido,
    tris = P.triangulaFaces(s).flat(),
    eh = regra(id, M);
  for (let i = 0; i < casos(M.convexo ? 25 : 260); i++) {
    const p = i % 3 ? P.pontoNaSuperficie(s, Math.random, tris) : s.V[Math.floor(Math.random() * s.V.length)],
      q = P.pontoNaSuperficie(s, Math.random, tris);
    const tr = P.classificaSegmento(s, p, q, tris),
      K = 60;
    let ruim = 0;
    segs++;
    confere(
      perto(tr[0].s0, 0, 1e-5) && perto(tr.at(-1).s1, 1, 1e-5) && tr.every((t, j) => !j || perto(t.s0, tr[j - 1].s1, 2e-6)),
      'trechos não cobrem o segmento',
      id,
      tr,
    );
    for (let k = 0; k < K; k++) {
      const u = (k + 0.5) / K,
        x = p.map((v, j) => v + (q[j] - v) * u),
        t = tr.find((z) => u >= z.s0 && u <= z.s1);
      if (t && (t.dentro ? !eh(x, E) : eh(x, -E))) ruim++;
    }
    confere(!ruim, 'trecho dentro ou fora trocado', id, p, q, tr);
    if (T.escapa(tr)) cortados++;
    confere(!(M.convexo && T.escapa(tr)), 'segmento escapa de um convexo', id);
  }
  const pior = P.segmentoQueMaisSai(s, tris);
  confere(Boolean(pior) === !M.convexo, 'achar um que escapa', id);
  if (pior) {
    let fora = 0;
    for (let k = 0; k < 200; k++)
      if (
        !eh(
          pior.P.map((v, j) => v + (pior.Q[j] - v) * ((k + 0.5) / 200)),
          E,
        )
      )
        fora++;
    confere(fora > 10, 'o segmento achado não escapa', id, fora);
  }
}
confere(cortados > 100, 'poucos segmentos por fora no teste', cortados);
// por que a frase do convexo fala dos planos, e não dos pares de vértices: aqui todos os pares ficam dentro, e o sólido é côncavo
{
  const t = {
    V: [
      [0, 0, 0],
      [3, 0, 0],
      [0, 0, 3],
      [0, 3, 0],
    ],
    F: [
      [0, 1, 2],
      [0, 3, 1],
      [0, 2, 3],
      [1, 3, 2],
    ],
    papel: ['a', 'a', 'a', 'a'],
  };
  const d = P.poePontas(
    t,
    (k) => k === 3,
    () => [0.6, 0.6, 0.6],
    'b',
  );
  confere(!P.ehConvexo(d) && P.segmentoQueMaisSai(d) === null, 'exemplo do tetraedro afundado');
  confere(
    /plano de cada face/.test(T.FRASE_CONVEXO) && !/vértice/.test(T.FRASE_CONVEXO),
    'a frase do convexo usa um argumento que não vale',
  );
}
const tr = (...l) => {
  let s0 = 0;
  return l.map(([t, dentro]) => ({ s0, s1: (s0 += t), dentro }));
};
for (const [t, espera] of [
  [tr([1, true]), 'inteiro dentro'],
  [tr([0.6, true], [0.4, false]), '✗ 40% do segmento'],
  [tr([0.997, true], [0.003, false]), '✗ Menos de 1% do segmento'],
  [tr([0.002, true], [0.998, false]), '✗ Mais de 99% do segmento'],
  [tr([1, false]), '✗ O segmento inteiro passa'],
])
  confere(texto(T.fraseSegmento(t)).includes(espera), 'frase do segmento', espera, texto(T.fraseSegmento(t)));
confere(
  /não prova/.test(T.fraseSegmento(tr([1, true]))) && !/côncavo/.test(T.fraseSegmento(tr([1, true]))),
  'um segmento dentro não prova nada',
);
confere(
  /^1 de 300 segmentos sorteados passou por fora/.test(texto(T.fraseTeste(1, 300))) &&
    /^67 de 300 segmentos sorteados passaram/.test(texto(T.fraseTeste(67, 300))) &&
    /côncavo/.test(T.fraseTeste(1, 300)),
  'frase dos 300, por fora',
);
confere(
  /^Nenhum dos 300/.test(texto(T.fraseTeste(0, 300))) &&
    /convexo/.test(T.fraseTeste(0, 300)) &&
    !/côncavo/.test(T.fraseTeste(0, 300)),
  'frase dos 300, por dentro',
);

// ---- as medidas do prisma e da pirâmide, pela trigonometria
const grau = Math.PI / 180,
  dois = (x) => x.toFixed(2).replace('.', ',');
for (const tipo of ['prisma', 'piramide'])
  for (const n of C.LADOS)
    for (let i = 0; i < casos(60); i++) {
      const inclinacao = i ? Math.floor(Math.random() * 51) : 0,
        h = 1 + Math.floor(Math.random() * 45) / 20,
        M = C.monta(C.porId(tipo), { n, h, inclinacao }),
        { linhas, explica } = T.medidas(M),
        v = Object.fromEntries(linhas);
      confere(v['Altura (h)'] === dois(h), 'altura', tipo, n, h, v);
      confere(inclinacao > 0 === /óbl|hipotenusa|oblíqua/.test(explica), 'explicação do reto e do oblíquo', tipo, inclinacao);
      if (tipo === 'prisma') {
        confere(
          v['Aresta lateral'] === dois(h / Math.cos(inclinacao * grau)) &&
            v['Ângulo da aresta lateral com a base'] === `${90 - inclinacao}°`,
          'aresta lateral',
          n,
          h,
          inclinacao,
          v,
        );
        confere(v['Faces laterais'] === (inclinacao ? 'paralelogramos' : 'retângulos'), 'faces laterais', inclinacao);
      } else {
        const s = M.solido,
          r = D(s.V[0], M.extras.centro),
          d = h * Math.tan(inclinacao * grau),
          L = Array.from({ length: n }, (_, k) =>
            Math.sqrt(h * h + r * r + d * d - 2 * r * d * Math.cos(Math.PI / 2 + Math.PI / n + (2 * Math.PI * k) / n)),
          );
        confere(v['Distância do pé da altura (H) ao centro (O)'] === dois(d), 'pé da altura', n, h, inclinacao, v);
        const [a, b] = [Math.min(...L), Math.max(...L)],
          t = v['Arestas laterais'];
        const ls = [...t.matchAll(/\d+,\d\d/g)].map((x) => num(x[0]));
        confere(
          inclinacao
            ? /^de \S+ a \S+$/.test(t) && perto(ls[0], a, 0.00501) && perto(ls[1], b, 0.00501)
            : /^todas iguais a \S+$/.test(t) && perto(ls[0], b, 0.00501),
          'arestas laterais',
          n,
          h,
          inclinacao,
          t,
          a,
          b,
        );
        // dentro da base: a projeção na direção de cada lado não passa do apótema
        const apo = r * Math.cos(Math.PI / n),
          dentro = Array.from({ length: n }, (_, k) => d * Math.cos(Math.PI / 2 + (2 * Math.PI * k) / n)).every((x) => x <= apo);
        confere(
          v['O pé da altura cai'] === (!inclinacao ? 'no centro da base' : dentro ? 'dentro da base' : 'fora da base'),
          'onde cai o pé da altura',
          n,
          h,
          inclinacao,
          v,
        );
      }
      const [cima, pe] = M.extras.altura;
      confere(
        perto(cima[0], pe[0], 1e-9) && perto(cima[2], pe[2], 1e-9) && perto(pe[1], 0, 1e-9) && perto(cima[1], h, 1e-9),
        'altura desenhada',
        tipo,
        n,
      );
      confere(
        M.nome.endsWith(inclinacao ? (tipo === 'prisma' ? 'oblíquo' : 'oblíqua') : tipo === 'prisma' ? 'reto' : 'reta'),
        'nome',
        M.nome,
      );
    }

// ---- o endereço vai e volta; valor ruim volta ao inicial
for (const e of C.CATALOGO) {
  if (!e.parametrico) {
    const l = T.paraBusca(e.id, T.novosParams());
    confere(
      l === `?p=${e.id}` && T.daBusca(l).id === e.id && T.paraImprimir(e.id, T.novosParams()).endsWith(`?s=${e.id}`),
      'endereço',
      l,
    );
    continue;
  }
  for (let i = 0; i < casos(300); i++) {
    const p = { n: C.LADOS[i % 7], h: Number((1 + (i % 45) * 0.05).toFixed(2)), inclinacao: i % 51 },
      ps = { ...T.novosParams(), [e.parametrico]: p },
      l = T.paraBusca(e.id, ps),
      v = T.daBusca(l);
    confere(
      v.id === e.id &&
        v.tipo === e.parametrico &&
        v.params.n === p.n &&
        v.params.h === p.h &&
        v.params.inclinacao === p.inclinacao,
      'endereço reaberto',
      l,
      v,
    );
    confere(
      T.paraImprimir(e.id, ps) === `/ferramentas/planificacoes-para-imprimir?s=${e.id}-${p.n}${p.inclinacao ? '&obliquo=1' : ''}`,
      'endereço da folha',
      l,
    );
  }
}
for (const x of ['', '?p=', '?p=toString', '?p=esfera']) confere(T.daBusca(x) === null, 'sólido que não existe', x);
for (const x of ['n=2', 'n=9', 'n=x', 'inc=51', 'inc=-3', 'inc=0.4', 'inc=x', 'h=0.5', 'h=9', 'h=x', ''])
  confere(
    JSON.stringify(T.daBusca('?p=prisma&' + x).params) === JSON.stringify(T.novosParams().prisma),
    'endereço quebrado',
    x,
    T.daBusca('?p=prisma&' + x),
  );
confere(T.daBusca('?p=prisma&inc=25.4').params.inclinacao === 25, 'inclinação quebrada');
confere(T.daBusca('?p=prisma&h=2.234').params.h === 2.25, 'altura fora do passo');

// ---- a página
const pag = readFileSync(new URL('src/pages/ferramentas/simulador-poliedros.astro', RAIZ), 'utf8'),
  script = pag.slice(pag.indexOf('<script>')),
  html = pag.slice(0, pag.indexOf('<style'));
for (const [, id] of script.matchAll(/\$\('([\w-]+)'\)/g))
  confere(html.includes(`id="${id}"`), 'na página: campo que o script procura', id);
confere(
  !/<label[^>]*>(?:(?!<\/label>)[\s\S])*id="lados"/.test(html),
  'na página: tocar no texto "Lados da base" não pode apertar um botão',
);
confere(
  /tela\.style\.touchAction = 'pan-y'/.test(script) && /#tela\{[^}]*touch-action:pan-y/.test(pag),
  'na página: o dedo sobre o sólido tem de rolar a página',
);
confere(/\.palco\{position:sticky/.test(pag), 'na página: no celular o sólido fica à vista');
confere(/\.pl-root\{[^}]*width:100%/.test(pag), 'na página: largura em telas de 320 px');
confere(
  Number(script.match(/Math\.min\(186 \/ w, (\d+) \/ h\)/)?.[1]) <= 248,
  'na página: a planificação impressa cabe em uma folha',
);
confere(
  /controles\.update\(dt\)/.test(script) && /autoRotate = !calmo/.test(script),
  'na página: giro pelo relógio e respeito a quem pediu menos movimento',
);
confere(/<p>Convexos, com faces regulares e iguais/.test(html), 'na página: os cinco de Platão são os convexos');
confere(/id="tela"[^>]*tabindex="0"/.test(html) && /ArrowLeft: \[-PASSO/.test(script), 'na página: girar pelo teclado');

R.fim(`${mil(feitas)} conferências, ${SOLIDOS.length + varia.length} sólidos, ${mil(segs)} segmentos`);
