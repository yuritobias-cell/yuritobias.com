/* Explorador de funções: relê a lei e a ficha (domínio, imagem, zeros, sinal,
   crescimento, vértice, assíntotas…) e compara com as dez famílias reescritas aqui. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';
import { inteiro, le, V, perto, igualOuAp } from './apoio/ler-formulas.mjs';
const M = await import(U + 'funcoes.js');
const NC = casos(300),
  R = relato('funções');
const cont = {};
const f = (onde, oque, ...x) => R.falha(oque, onde, ...x);
const ok = (k) => (cont[k] = (cont[k] ?? 0) + 1);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  esc = (l) => l[ri(0, l.length - 1)];
const mdc = (a, b) => (b ? mdc(b, a % b) : Math.abs(a));
const Q = (n, d = 1) => {
  const g = mdc(n, d) || 1;
  return { n: n / g, d: d / g };
};
// condição em x ou y → predicado
function cond(h, letra) {
  h = h.replace(/^para /, '').replace(/<br>.*/, '');
  const L = `<i>${letra}</i>`;
  if (h.startsWith('todo')) return () => true;
  const ps = h.split(' ou ').map((p) => {
    const q = p.split(/ (&lt;|&gt;|≤|≥|≠|=) /);
    const cmp = (a, o, b) =>
      ({ '&lt;': a < b, '&gt;': a > b, '≤': a <= b + 1e-9, '≥': a >= b - 1e-9, '≠': a !== b, '=': perto(a, b) })[o];
    const it = q.map((z, i) => (i % 2 ? z : z === L ? 'V' : V(z)));
    return (x) => {
      for (let i = 0; i + 2 < it.length; i += 2)
        if (!cmp(it[i] === 'V' ? x : it[i], it[i + 1], it[i + 2] === 'V' ? x : it[i + 2])) return false;
      return true;
    };
  });
  return (x) => ps.some((p) => p(x));
}
// ---- as funções, escritas de novo
const G = {
  afim: (p) => (x) => p.a * x + p.b,
  quad: (p) => (x) => p.a * x * x + p.b * x + p.c,
  cubica: (p) => (x) => p.a * (x - p.r) * (x - p.s) * (x - p.t),
  modular: (p) => (x) => p.a * Math.abs(x - p.m) + p.n,
  raiz: (p) => (x) => (x < p.m ? NaN : p.a * Math.sqrt(x - p.m) + p.n),
  racional: (p) => (x) => (x === p.m ? NaN : p.a / (x - p.m) + p.n),
  exp: (p) => (x) => p.a * Math.pow(p.b, x) + p.c,
  log: (p) => (x) => (x <= p.m || p.b === 1 ? NaN : (p.a * Math.log(x - p.m)) / Math.log(p.b) + p.n),
  sen: (p) => (x) => p.a + p.b * Math.sin(p.c * x + p.d * Math.PI),
  cos: (p) => (x) => p.a + p.b * Math.cos(p.c * x + p.d * Math.PI),
};
const num = (id, k) => {
  const base = k === 'b' && (id === 'exp' || id === 'log');
  if (base) return esc([Q(2), Q(3), Q(1, 2), Q(4), Q(1), Q(8), Q(3, 2), Q(1, 4), Q(ri(1, 20), 4), Q(10), Q(ri(5, 99), 10)]);
  if (k === 'd' && (id === 'sen' || id === 'cos')) return esc([Q(0), Q(1, 2), Q(ri(-24, 24), 12), Q(1, 7)]);
  const z = Math.random();
  return z < 0.12
    ? Q(0)
    : z < 0.45
      ? Q(ri(-10, 10))
      : z < 0.8
        ? Q(ri(-20, 20), 2)
        : z < 0.9
          ? Q(ri(-30, 30), ri(1, 12))
          : Q(ri(-999, 999), 100);
};
for (let c = 0; c < NC; c++)
  for (const id in G) {
    const p = {},
      P = {};
    for (const { k } of M.FAMILIAS[id].params) {
      p[k] = num(id, k);
      P[k] = p[k].n / p[k].d;
    }
    const q = `${id} ${JSON.stringify(P)}`,
      g = G[id](P);
    let a;
    try {
      a = M.analisa(id, p);
    } catch (e) {
      f(q, 'estourou', e.message);
      continue;
    }
    ok('funções');
    try {
      if (/undefined|NaN|null|Infinity/.test(JSON.stringify([a.lei, a.linhas, a.aviso ?? ''])))
        f(q, 'texto estragado', JSON.stringify(a.linhas));
      const lei = le(a.lei.split(' = ').slice(1).join(' = '));
      const xs = Array.from({ length: 14 }, () => Math.random() * 24 - 12);
      if (!a.invalida)
        for (const x of xs) {
          const u = lei(x),
            v = g(x);
          if (
            (Number.isFinite(v) !== Number.isFinite(u) &&
              !(id === 'raiz' && P.a === 0) &&
              !((id === 'racional' || id === 'log') && P.a === 0)) ||
            (Number.isFinite(v) && !perto(u, v, 1e-7))
          )
            f(q, 'lei', a.lei, x, u, v);
        }
      ok('leis');
      if (a.invalida) {
        if (P.b !== 1) f(q, 'inválida à toa');
        continue;
      }
      const L = Object.fromEntries(a.linhas.map((l) => [l[0].replace(/<[^>]+>/g, ''), l[1]]));
      const t = id === 'sen' || id === 'cos';
      const R = 60;
      const am = Array.from({ length: 500 }, () => Math.random() * 2 * R - R),
        fin = am.filter((x) => Number.isFinite(g(x)));
      if (id === 'raiz') fin.push(P.m);
      const dom = cond(L['Domínio'], 'x');
      for (const x of am) if (dom(x) !== Number.isFinite(g(x))) f(q, 'domínio', L['Domínio'], x);
      ok('domínios');
      // imagem: todo valor cabe e as pontas são atingidas ou aproximadas
      const imC = L['Imagem'].match(/^<i>y<\/i> ≈ (.*)$/),
        im = imC ? (y) => Math.abs(y - V(imC[1])) < 0.0051 : cond(L['Imagem'].replace(/ ≈ [\d−,]+$/, ''), 'y'),
        ys = fin.map(g);
      for (const y of ys)
        if (!im(y) && !(Math.abs(y) > 1e12) && !a.assint.some((s) => s.y && Math.abs(s.y.v - y) < 1e-9)) {
          const z = L['Imagem'];
          if (!z.includes('≈')) {
            f(q, 'imagem', z, y);
            break;
          }
        }
      ok('imagens');
      if (!L['Imagem'].startsWith('todo') && !imC && !/≠|=/.test(L['Imagem'])) {
        const n = L['Imagem']
          .split(/ (?:&lt;|&gt;|≤|≥) /)
          .filter((z) => z !== '<i>y</i>')
          .map(V);
        const larg = [...ys];
        const T = t && P.c ? Math.abs((2 * Math.PI) / P.c) : 0;
        if (T) for (let i = 0; i < 4000; i++) larg.push(g((i / 4000) * T));
        if (a.extremo) larg.push(g(a.extremo.x.v));
        if (id === 'exp') larg.push(g(4000), g(-4000));
        for (const v of n)
          if (!larg.some((y) => Math.abs(y - v) <= 2e-2 * Math.max(1, Math.abs(v)))) f(q, 'imagem não chega em', L['Imagem'], v);
      }
      // corte em y
      const cy = L['Corta o eixo y'];
      if (cy === 'não corta') {
        if (Number.isFinite(g(0))) f(q, 'corte y sumiu');
      } else {
        const m = cy.match(/^\(0[,;] (.*)\)$/);
        if (!m || !igualOuAp(m[1], g(0))) f(q, 'corte y', cy, g(0));
      }
      ok('cortes');
      // zeros
      const z = L['Zeros'] ?? L['Zero'] ?? L['Zero (raiz dupla)'];
      const conta = (x0, x1, n = 6000) => {
        let k = 0,
          l = [];
        const h = (x1 - x0) / n;
        let ant = g(x0 + h * 0.37);
        for (let i = 1; i <= n; i++) {
          const x = x0 + h * (i + 0.37),
            y = g(x);
          if (Number.isFinite(y) && Number.isFinite(ant) && y * ant < 0 && Math.abs(y - ant) < 1e3 * Math.max(1, h * 1e3)) {
            k++;
            l.push(x);
          }
          ant = y;
        }
        return l;
      };
      if (z.startsWith('todo')) {
        if (!fin.every((x) => Math.abs(g(x)) < 1e-9)) f(q, 'todo x não zera');
      } else if (z.startsWith('não')) {
        if (conta(-50, 50).filter((x) => !(id === 'racional' && Math.abs(x - P.m) < 0.1)).length)
          f(q, 'não tem zero?', conta(-50, 50)[0]);
      } else if (!t) {
        const l = z.split(/; | e (?=<i>x)/).map((y) => {
          const m = y.match(/^<i>x<\/i> (=|≈) (.*?)(?: ≈ (−?\d.*))?$/);
          const v = V(m[2]);
          if (m[3] && !igualOuAp('≈ ' + m[3], v)) f(q, 'decimal do zero', y, v);
          return [v, m[1]];
        });
        for (const [v, s] of l) {
          if (id === 'log') {
            if (
              !perto(Math.log(P.b) * (-P.n / P.a), Math.log(a.raizes[0].v - P.m), 1e-5) &&
              Math.abs(v - P.m) > 1e-6 * Math.max(1, Math.abs(P.m))
            )
              f(q, 'zero do log', z);
            continue;
          }
          const y = g(v),
            incl = Math.max(1, Math.abs(g(v + 1e-4) - y) / 1e-4, Math.abs(g(v - 1e-4) - y) / 1e-4) || 1;
          if (!(Math.abs(y) < (s === '=' ? 1e-7 : 0.0051) * (Number.isFinite(incl) ? incl : 1e4) * Math.max(1, Math.abs(v))))
            f(q, 'zero', z, v, y);
        }
        const mx = Math.min(60, Math.max(...l.map((y) => Math.abs(y[0]))) * 1.2 + 3);
        const cr = conta(-mx, mx).filter((x) => !(id === 'racional' && Math.abs(x - P.m) < 0.1));
        for (const x of cr) if (!l.some((y) => Math.abs(y[0] - x) < mx / 500)) f(q, 'zero que faltou', z, x);
      } else {
        const T = V(L['Período'].split(' = ')[1]);
        if (z.includes('inteiro')) {
          const pt = z
            .replace(/, com.*/, '')
            .split(' ou ')
            .map((y) => le(y.replace(/^<i>x<\/i> = /, '').replace(/<i>k<\/i>/g, 'k')));
          const todos = [];
          for (let k = -6; k <= 6; k++) {
            inteiro.k = k;
            for (const e of pt) {
              const v = e(0);
              todos.push(v);
              if (Math.abs(g(v)) > 1e-8 * Math.max(1, Math.abs(P.b * P.c * v))) f(q, 'zero trig', z, v, g(v));
            }
          }
          const cr = conta(0.01 * T, 2.01 * T);
          for (const x of cr) if (!todos.some((v) => Math.abs(v - x) < T / 1000)) f(q, 'zero trig que faltou', z, x);
        } else {
          const v = [...z.matchAll(/≈ (−?\d+(?:,\d+)?)/g)].map((m) => V(m[1]));
          if (!v.length) f(q, 'zeros trig', z);
          const cr = conta(0, T * 1.0001);
          if (cr.length !== 2 && Math.abs(Math.abs(P.a) - Math.abs(P.b)) > 1e-3) f(q, 'conta', z, cr);
          for (const x of cr)
            if (!v.some((y) => Math.abs(y - x) < 0.0052 + T / 3000 || Math.abs(Math.abs(y - x) - T) < 0.0052 + T / 3000))
              f(q, 'zero aprox', z, x);
        }
      }
      ok('zeros');
      // intervalos
      for (const [k, s] of [
        ['f(x) &gt; 0', 1],
        ['f(x) &lt; 0', -1],
      ])
        if (L['Crescimento'] || L['Cresce']) {
          const pr = L[k] ? cond(L[k], 'x') : () => false;
          for (const x of fin.concat(xs.filter((x) => Number.isFinite(g(x))))) {
            const y = g(x);
            if (Math.abs(y) < 1e-6) continue;
            const apr = (L[k] ?? '').includes('≈');
            if (pr(x) !== (Math.sign(y) === s) && !(apr && a.raizes.some((r) => Math.abs(r.v - x) < 0.01))) {
              f(q, 'sinal', k, L[k] ?? '(sem linha)', x, y);
              break;
            }
          }
          ok('sinais');
        }
      const D = (x) => {
        const h = 1e-4;
        return Math.sign(Math.round((g(x + h) - g(x - h)) * 1e11));
      };
      if (L['Crescimento']) {
        const s = /ente$|decrescente|crescente/.test(L['Crescimento']) && L['Crescimento'].includes('decrescente') ? -1 : 1;
        for (const x of fin)
          if (
            Number.isFinite(g(x + 1e-4)) &&
            Number.isFinite(g(x - 1e-4)) &&
            !(id === 'racional' && Math.abs(x - P.m) < 1e-3) &&
            D(x) === -s
          ) {
            f(q, 'crescimento', L['Crescimento'], x);
            break;
          }
        ok('ritmos');
      }
      if (L['Cresce']) {
        const c1 = cond(L['Cresce'], 'x'),
          c2 = cond(L['Decresce'], 'x');
        for (const x of fin) {
          const d = D(x);
          if (d && a.crit.every((e) => Math.abs(e.v - x) > 0.02) && (c1(x) !== d > 0 || c2(x) !== d < 0)) {
            f(q, 'cresce', L['Cresce'], L['Decresce'], x);
            break;
          }
        }
        ok('ritmos');
      }
      // outras formas
      for (const k of ['Forma canônica', 'Forma fatorada', 'Forma desenvolvida'])
        if (L[k] && !L[k].startsWith('não')) {
          const e = le(L[k]);
          for (const x of xs)
            if (!perto(e(x), g(x), 1e-6)) {
              f(q, k, L[k], x, e(x), g(x));
              break;
            }
          ok('formas');
        }
      if (L['Discriminante']) {
        if (!igualOuAp(L['Discriminante'].slice(4), P.b * P.b - 4 * P.a * P.c)) f(q, 'delta', L['Discriminante']);
      }
      if (L['Soma e produto']) {
        const [s, o] = [...L['Soma e produto'].matchAll(/ = (.*?)(?= e <i>c|$)/g)].map((m) => V(m[1]));
        if (!perto(s, -P.b / P.a) || !perto(o, P.c / P.a)) f(q, 'soma e produto', L['Soma e produto']);
      }
      for (const k of ['Vértice', 'Ponto inicial'])
        if (L[k]) {
          const m = L[k].slice(1, -1).split(/[,;] (?=[≈−\d<])/);
          const e = a.extremo;
          if (m.length !== 2 || !igualOuAp(m[0], e.x.v) || !igualOuAp(m[1], g(e.x.v))) f(q, k, L[k]);
          for (const x of fin) if (k === 'Vértice' && (g(x) - g(e.x.v)) * P.a < -1e-6) f(q, 'vértice não é extremo');
          ok('vértices');
        }
      for (const k of ['Máximo local', 'Mínimo local'])
        if (L[k]) {
          const m = L[k]
              .replace(/^≈ /, '')
              .slice(1, -1)
              .split(/[,;] (?=[≈−\d<])/),
            s = k[1] === 'á' && k.startsWith('Máx') ? 1 : -1,
            x = a.locais.find((e) => e.max === s > 0).x.v;
          if (
            Math.abs(V(m[0]) - x) > 0.0051 ||
            Math.abs(V(m[1]) - g(x)) > 0.0051 ||
            (g(x) - g(x + 1e-3)) * s < -1e-9 ||
            (g(x) - g(x - 1e-3)) * s < -1e-9
          )
            f(q, k, L[k], x, g(x));
          ok('locais');
        }
      if (L['Sem o módulo']) {
        const [u, v] = L['Sem o módulo'].split('<br>').map((l) => l.split(', se '));
        for (const x of xs) {
          const e = cond(u[1], 'x')(x) ? u : v;
          if (!cond(e[1], 'x')(x) || !perto(le(e[0])(x), g(x), 1e-8)) f(q, 'partes', L['Sem o módulo'], x);
        }
      }
      for (const s of a.assint) {
        if (s.x && !(Math.abs(g(s.x.v + 1e-9) - g(s.x.v + 1e-5)) > Math.abs(P.a))) f(q, 'assíntota x', s.x.v, g(s.x.v + 1e-9));
        if (s.y && Math.min(Math.abs(g(1e7) - s.y.v), Math.abs(g(-1e7) - s.y.v)) > 1e-3) f(q, 'assíntota y', s.y.v);
        ok('assíntotas');
      }
      if (L['Período'] && P.b) {
        const T = V(L['Período'].split(' = ')[1]);
        for (const x of xs) {
          if (!perto(g(x), g(x + T), 1e-6)) f(q, 'período', T);
        }
        if ([2, 3].some((d) => xs.every((x) => Math.abs(g(x) - g(x + T / d)) < 1e-6))) f(q, 'período maior que o menor', T);
      }
      // tabela
      for (let i = 0; i < 5; i++) {
        const x = t ? Q(ri(-24, 24), 12) : Q(ri(-16, 16), esc([1, 1, 2, 3])),
          xv = (x.n / x.d) * (t ? Math.PI : 1),
          e = M.valorEm(id, p, x),
          y = g(xv);
        if (!e) {
          if (Number.isFinite(y)) f(q, 'tabela sem valor', xv, y);
        } else {
          const h = M.hh(e);
          if (!igualOuAp(h, y)) f(q, 'tabela', xv, h, y);
          const m = /√|π/.test(h);
          ok(e.ap ? 'valores aproximados' : 'valores exatos');
        }
      }
    } catch (e) {
      f(q, 'erro ao ler:', e.message);
    }
  }
// encontros
for (let c = 0; c < NC * 3; c++) {
  const A = {},
    B = {};
  const mk = (o) => {
    o.id = esc(Object.keys(G));
    o.p = {};
    o.P = {};
    for (const { k } of M.FAMILIAS[o.id].params) {
      o.p[k] = esc([Q(ri(-6, 6)), Q(ri(-9, 9), 2)]);
      if (k === 'b' && /exp|log/.test(o.id)) o.p[k] = esc([Q(2), Q(1, 2), Q(3)]);
      if (k === 'd' && /sen|cos/.test(o.id)) o.p[k] = Q(ri(-6, 6), 6);
      o.P[k] = o.p[k].n / o.p[k].d;
    }
    o.g = G[o.id](o.P);
  };
  mk(A);
  mk(B);
  const r = M.encontros(A, B, -10, 10),
    d = (x) => A.g(x) - B.g(x);
  ok('pares');
  if (r.mesmas) {
    for (let i = 0; i < 40; i++) {
      const x = Math.random() * 20 - 10;
      if (Number.isFinite(A.g(x)) && Number.isFinite(B.g(x)) && Math.abs(d(x)) > 1e-6) R.falha('mesmas?', JSON.stringify([A, B]));
    }
    continue;
  }
  for (const e of r.l) {
    const inc = Math.max(1, Math.abs(d(e.x.v + 1e-5) - d(e.x.v)) / 1e-5 || 1);
    if (!(Math.abs(d(e.x.v)) < 1e-6 * inc) || (e.y && Math.abs(A.g(e.x.v) - e.y.v) > 1e-6 * Math.max(1, Math.abs(e.y.v))))
      R.falha('encontro', JSON.stringify([A.id, A.P, B.id, B.P]), e.x.v, d(e.x.v));
  }
  let ant = d(-10 + 0.0013);
  for (let i = 1; i < 5000; i++) {
    const x = -10 + 0.0013 + i * 0.004;
    if (x > 10) break;
    const y = d(x);
    if (Number.isFinite(y) && Number.isFinite(ant) && ant * y < 0 && Math.abs(y - ant) < 2) {
      if (!r.l.some((e) => Math.abs(e.x.v - x) < 0.02))
        R.falha('encontro que faltou', JSON.stringify([A.id, A.P, B.id, B.P]), x, r.l.map((e) => e.x.v).join());
    }
    ant = y;
  }
}
// números digitados
for (const [s, pi, e] of [
  ['0,75', 0, 0.75],
  ['3/4', 0, 0.75],
  ['−2', 0, -2],
  ['-1/3', 0, -1 / 3],
  ['.5', 0, 0.5],
  ['1,5/3', 0, 0.5],
  ['abc', 0, null],
  ['1/0', 0, null],
  ['', 0, null],
  ['π/6', 1, 1 / 6],
  ['2pi/3', 1, 2 / 3],
  ['-π', 1, -1],
  ['30°', 1, 1 / 6],
  ['-45°', 1, -0.25],
  ['0', 1, 0],
  ['1', 1, null],
  ['π', 1, 1],
  ['3π/2', 1, 1.5],
  ['1,2,3', 0, null],
  ['2x', 0, null],
]) {
  const r = M.leNumero(s, !!pi);
  if ((r ? r.n / r.d : null) !== e && !(r && e !== null && perto(r.n / r.d, e))) R.falha('digitado', s, JSON.stringify(r), e);
}
for (const id in G)
  for (const par of M.FAMILIAS[id].params)
    for (let v = Math.round(par.min / par.passo); v <= Math.round(par.max / par.passo); v++) {
      const q = M.doPasso(par, v * par.passo),
        s = M.escreveNumero(q, par.pi),
        r = M.leNumero(s, par.pi);
      if (!r || r.n !== q.n || r.d !== q.d) R.falha('ida e volta', id, par.k, s);
    }
for (let i = 0; i < 300; i++)
  for (const id in G) {
    const p = M.desafio(id);
    for (const par of M.FAMILIAS[id].params) {
      const v = p[par.k].n / p[par.k].d / par.passo;
      if (Math.abs(v - Math.round(v)) > 1e-9) R.falha('desafio fora do passo', id, par.k, v);
    }
    ok('desafios');
  }
R.fim(`${mil(cont['funções'])} funções e ${mil(cont.pares)} comparações`);
