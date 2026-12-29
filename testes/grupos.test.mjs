/* Sorteador de grupos: compara os sorteios com uma busca completa de todas as
   divisões, confere se são equiprováveis e se dados estragados não derrubam nada. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';
const X = await import(U + 'grupos.js');
const Rel = relato('grupos'),
  f = Rel.falha;
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const N = (n) => Array.from({ length: n }, (_, i) => 'P' + i);
// 1 tamanhos
for (let n = 2; n <= 60; n++)
  for (let q = 1; q <= n; q++) {
    for (const s of ['perto', 'menor', 'maior']) {
      const t = X.tamanhos(n, 'per_group', q, s),
        mx = Math.max(...t),
        mn = Math.min(...t);
      if (t.reduce((a, b) => a + b) !== n || mx - mn > 1) f('tam', n, q, s, t);
      if (s === 'menor' && mx > q) f('menor', n, q, t);
      if (s === 'maior' && mn < q) f('maior', n, q, t);
      if (s === 'perto' && q > 1 && mn < 2) f('só', n, q, t);
    }
    const t = X.tamanhos(n, 'num_groups', q);
    if (t.length !== q || t.reduce((a, b) => a + b) !== n || Math.max(...t) - Math.min(...t) > 1) f('num', n, q, t);
  }
// todas as divisões de n pessoas nos tamanhos dados (grupos com rótulo)
function* divs(p, tam) {
  const g = tam.map(() => []);
  function* r(i) {
    if (i === p.length) {
      yield g.map((x) => [...x]);
      return;
    }
    for (let k = 0; k < tam.length; k++)
      if (g[k].length < tam[k]) {
        g[k].push(p[i]);
        yield* r(i + 1);
        g[k].pop();
      }
  }
  yield* r(0);
}
const vale = (gs, R) => {
  const o = {};
  gs.forEach((g, i) => g.forEach((n) => (o[n] = i)));
  for (const l of R.juntos ?? []) {
    const p = l.filter((n) => n in o);
    if (p.some((n) => o[n] !== o[p[0]])) return false;
  }
  for (const l of R.separados ?? []) {
    const p = l.filter((n) => n in o);
    if (new Set(p.map((n) => o[n])).size !== p.length) return false;
  }
  if (R.monitores?.length) {
    const k = gs.map((g) => g.filter((n) => R.monitores.includes(n)).length);
    if (Math.max(...k) - Math.min(...k) > 1) return false;
  }
  return true;
};
const rep = (gs, h) => {
  let s = 0;
  h.forEach((d, i) => {
    const w = Math.max(0.3, 0.85 ** i),
      o = {};
    d.grupos.forEach((g, k) => g.forEach((n) => (o[n] = k)));
    for (const g of gs)
      for (let a = 0; a < g.length; a++)
        for (let b = a + 1; b < g.length; b++) if (g[a] in o && g[b] in o && o[g[a]] === o[g[b]]) s += w;
  });
  return s;
};
const canon = (gs) =>
  gs
    .map((g) => [...g].sort().join(''))
    .sort()
    .join('|');
const regras = (p, forca) => {
  const sub = (a, b) => X.embaralha(p).slice(0, ri(a, b));
  return {
    juntos: Array.from({ length: ri(0, forca) }, () => sub(2, 3)),
    separados: Array.from({ length: ri(0, forca) }, () => sub(2, 4)),
    monitores: Math.random() < 0.4 ? sub(1, Math.ceil(p.length / 2)) : [],
  };
};
// 2 e 3: casos pequenos contra busca completa
let c2 = 0;
for (let r = 0; r < casos(1500); r++) {
  const n = ri(2, 8),
    p = N(n),
    G = ri(1, Math.min(4, n)),
    tam = X.tamanhos(n, 'num_groups', G),
    R = regras(p, 2);
  if (Math.random() < 0.5)
    R.historico = Array.from({ length: ri(1, 3) }, () => ({
      grupos: [...divs1(X.embaralha(p), X.tamanhos(n, 'num_groups', ri(1, Math.min(4, n))))],
    }));
  let ok = false,
    best = Infinity;
  for (const g of divs(p, tam))
    if (vale(g, R)) {
      ok = true;
      best = Math.min(best, rep(g, R.historico ?? []));
    }
  const x = X.sorteia(p, tam, R);
  c2++;
  if (!ok) {
    if (!x.erro) f('aceitou impossível', JSON.stringify(R), x.grupos);
  } else if (x.erro) {
    f('erro falso', x.erro, tam, JSON.stringify(R));
  } else {
    if (
      !vale(x.grupos, R) ||
      x.grupos.flat().sort().join() !== [...p].sort().join() ||
      x.grupos.some((g, i) => g.length !== tam[i])
    )
      f('inválido', x.grupos, JSON.stringify(R));
    if (R.historico) {
      const d = rep(x.grupos, R.historico) - best;
      if (d > 1e-6) f('repetiu duplas sem precisar', d);
    }
    const v = X.confere(x.grupos, R);
    if (v.quebras.length) f('confere acusa', v.quebras);
  }
}
function divs1(o, t) {
  let k = 0;
  return t.map((z) => o.slice(k, (k += z)));
}
// confere acusa o que está errado?
for (let r = 0; r < casos(3000); r++) {
  const p = N(ri(4, 12)),
    t = X.tamanhos(p.length, 'num_groups', ri(2, 4)),
    R = regras(p, 2),
    g = divs1(X.embaralha(p), t);
  if ((X.confere(g, R).quebras.length === 0) !== vale(g, R)) f('confere discorda', g, JSON.stringify(R));
}
// turmas de verdade
let c4 = 0;
for (let r = 0; r < casos(250); r++) {
  const n = ri(18, 45),
    p = N(n),
    tam = X.tamanhos(n, 'per_group', ri(2, 6)),
    R = regras(p, 4);
  R.historico = Math.random() < 0.6 ? Array.from({ length: ri(1, 40) }, () => ({ grupos: divs1(X.embaralha(p), tam) })) : [];
  const x = X.sorteia(p, tam, R);
  c4++;
  if (x.erro) continue;
  if (!vale(x.grupos, R) || x.grupos.flat().length !== n || new Set(x.grupos.flat()).size !== n) f('turma', JSON.stringify(R));
}
// 4 uniformidade
const chi = (p, tam, R, M) => {
  const m = new Map();
  for (const g of divs(p, tam)) if (vale(g, R)) m.set(g.map((z) => [...z].sort().join('')).join('|'), 0);
  for (let i = 0; i < M; i++) {
    const k = X.sorteia(p, tam, R)
      .grupos.map((z) => [...z].sort().join(''))
      .join('|');
    if (!m.has(k)) {
      f('fora do espaço', k);
      return;
    }
    m.set(k, m.get(k) + 1);
  }
  const e = M / m.size;
  let c = 0;
  for (const v of m.values()) c += (v - e) ** 2 / e;
  const gl = m.size - 1;
  return [m.size, (c - gl) / Math.sqrt(2 * gl)];
};
const u = [
  chi(N(6), [2, 2, 2], {}, 90000),
  chi(N(6), [3, 3], { separados: [['P0', 'P1']], juntos: [['P2', 'P3']] }, 40000),
  chi(N(7), [3, 2, 2], { monitores: ['P0', 'P1', 'P2'] }, 100000),
];
for (const z of u) if (Math.abs(z[1]) > 4) f('não uniforme', z);
// 6 contagem
for (let n = 2; n <= 8; n++)
  for (let G = 1; G <= Math.min(n, 4); G++) {
    const t = X.tamanhos(n, 'num_groups', G),
      S = new Set();
    for (const g of divs(N(n), t)) S.add(canon(g));
    if (BigInt(S.size) !== X.quantasDivisoes(t)) f('contagem', t, S.size, X.quantasDivisoes(t));
  }
// 7 nomes curtos únicos
const P = ['Ana', 'Bia', 'Caio', 'ana'],
  Q = ['Silva', 'Souza', 'Lima', ''],
  Z = ['', 'Reis '];
for (let r = 0; r < 3000; r++) {
  const l = X.leNomes(Array.from({ length: ri(2, 30) }, () => `${P[ri(0, 3)]} ${Z[ri(0, 1)]}${Q[ri(0, 3)]}`).join('\n')).nomes;
  if (new Set(l.map((x) => x.toLowerCase())).size !== l.length) f('nomes repetidos', l);
  const c = [...X.nomesCurtos(l).values()].map((x) => x.toLowerCase());
  if (new Set(c).size !== c.length) f('curtos repetidos', l, c);
}
// 8 dados estragados
const lixo = () => [null, 0, -3, 'x', [], {}, [null, 'a', ['b', 3]], true, NaN, { grupos: 'z' }][ri(0, 9)];
for (let r = 0; r < 5000; r++) {
  const o = {};
  for (const k of Object.keys(X.TURMA_NOVA)) if (Math.random() < 0.6) o[k] = lixo();
  try {
    const t = X.limpaTurma(o);
    const n = X.leNomes(t.nomes);
    JSON.stringify(t);
    for (const k in X.TURMA_NOVA) if (X.TURMA_NOVA[k] !== null && typeof t[k] !== typeof X.TURMA_NOVA[k]) f('tipo', k, t[k]);
    if (JSON.stringify(X.limpaTurma(JSON.parse(JSON.stringify(t)))) !== JSON.stringify(t))
      f('não idempotente', JSON.stringify(t));
  } catch (e) {
    f('estourou', e.message, JSON.stringify(o));
  }
}
Rel.fim(`${mil(c2)} sorteios contra a busca completa, ${mil(c4)} turmas grandes e a chance de cada divisão`);
