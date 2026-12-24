/* As funções do explorador-de-funcoes: a lei escrita, a conta exata e o que o gráfico diz.
   Sem DOM: dá para testar no Node.

   Cada família é uma entrada em FAMILIAS. `analisa(id, p)` devolve tudo que a página mostra:
   a lei em HTML, a função numérica `f`, as raízes, os pontos notáveis, as assíntotas e as linhas
   do painel. Os coeficientes `p` são racionais de matematica.js, e todo número mostrado é um
   "exato": { v: valor, h: HTML, t: texto puro }, com `ap` quando só há decimal e `s` quando é
   irracional e vale a pena mostrar também o decimal. */
import {
  MENOS, rac, rSoma, rSub, rMul, rDiv, rNeg, rVal, rZero, rIgual, mdc, htmlRac, txtRac, htmlNum, txtNum,
  numQ, numR, numVal, htmlLado, htmlFrac, htmlRadical, raizQuadratica, simplificaRadical,
} from './matematica.js';

const X = '<i>x</i>', F = '<i>f</i>(<i>x</i>)';
const R0 = rac(0), R1 = rac(1), R2 = rac(2);
const r = (n, d = 1) => rac(n, d);
const abs = (q) => (q.n < 0 ? rNeg(q) : q);

/** Decimal curto, com vírgula. */
export function dec(v, casas = 2) {
  const k = 10 ** casas, a = Math.round(Math.abs(v) * k) / k;
  return (v < 0 && a ? MENOS : '') + String(a).replace('.', ',');
}
/* ---------- números para mostrar ---------- */
export const exR = (q) => ({ v: rVal(q), h: htmlRac(q), t: txtRac(q), r: q });
const exN = (n) => (n.t === 'r' ? exR(n.v) : { v: numVal(n), h: htmlNum(n), t: txtNum(n), s: true });
/** Decimal aproximado em HTML: 0,0031 em vez de 0, e notação científica para os muito grandes ou pequenos. */
export function aprox(v) {
  const a = Math.abs(v), e = a ? Math.floor(Math.log10(a)) : 0;
  if (a < 1e7 && (a >= 0.01 || a < 1e-12)) return dec(v);
  if (a >= 1e-4 && a < 1) return dec(v, 1 - e);
  return `${dec(v / 10 ** e)} · 10<sup>${e < 0 ? MENOS : ''}${Math.abs(e)}</sup>`;
}
export const exAp = (v) => ({ v, h: aprox(v), t: dec(v), ap: true });
export const exPi = (q) => {
  if (rZero(q)) return exR(R0);
  const n = Math.abs(q.n), s = q.n < 0 ? MENOS : '', cima = `${n === 1 ? '' : n}π`;
  return { v: rVal(q) * Math.PI, h: s + (q.d === 1 ? cima : htmlFrac(cima, q.d)), t: s + cima + (q.d === 1 ? '' : `/${q.d}`), pi: q };
};
/** Um exato só vale se bater com a conta em decimal: com frações enormes o inteiro do JS estoura. */
const confirma = (e, v) => (e && Math.abs(e.v - v) <= 1e-9 * Math.max(1, Math.abs(v)) ? e : exAp(v));
/** O número sozinho, com ≈ se for só aproximação. */
export const hh = (e) => (e.ap ? `≈ ${e.h}` : e.h);
const igual = (nome, e, comDec = true) => `${nome} ${e.ap ? '≈' : '='} ${e.h}${e.s && comDec ? ` ≈ ${aprox(e.v)}` : ''}`;
// com decimais, o ponto e vírgula separa melhor do que outra vírgula
export const parOrd = (a, b) => (a.ap || b.ap ? `(${hh(a)}; ${hh(b)})` : `(${a.h}, ${b.h})`);

/* base + coef·√n, simplificado */
function comRaiz(base, coef, n) {
  const { f, d } = simplificaRadical(n), c = rMul(coef, r(f));
  if (d === 1 || rZero(c) || n === 0) return numR(rSoma(base, n === 0 ? R0 : c));
  const s = (base.d * c.d) / mdc(base.d, c.d);
  return numQ(base.n * (s / base.d), c.n * (s / c.d), d, s);
}
/* ---------- potências e logaritmos exatos ---------- */
const big = (q) => [BigInt(q.n), BigInt(q.d)];
const bigPot = ([n, d], e) => (e >= 0 ? [n ** BigInt(e), d ** BigInt(e)] : [d ** BigInt(-e), n ** BigInt(-e)]);
const deBig = ([n, d]) => (n < 10n ** 9n && d < 10n ** 9n ? rac(Number(n), Number(d)) : null);
/** log_b(t) quando é racional (4 na base 8 dá 2/3), ou null. */
export function logExato(b, t) {
  for (let q = 1; q <= 6; q++) {
    const p = Math.round((q * Math.log(rVal(t))) / Math.log(rVal(b)));
    if (Math.abs(p) > 60) return null;
    const [a, c] = bigPot(big(b), p), [e, g] = bigPot(big(t), q);
    if (a * g === c * e) return rac(p, q);
  }
  return null;
}
/** b elevado a um racional quando o resultado é racional, ou null. */
export function potExata(b, e) {
  if (Math.abs(e.n) > 40) return null;
  const raiz = (n) => { const x = BigInt(Math.round(Number(n) ** (1 / e.d))); return x ** BigInt(e.d) === n ? x : null; };
  const [n, d] = big(b), a = raiz(n), c = raiz(d);
  return a === null || c === null ? null : deBig(bigPot([a, c], e.n));
}
/** Seno de q·π quando o ângulo é notável: { coef, raiz } com sen = coef·√raiz. */
export function senoExato(q) {
  const m = rac(((q.n % (2 * q.d)) + 2 * q.d) % (2 * q.d), q.d), s = rVal(m) > 1 ? -1 : 1, a = rVal(m) > 1 ? rSub(m, R1) : m;
  const p = rVal(a) > 0.5 ? rSub(R1, a) : a;                      // reduz ao 1º quadrante
  const t = { '0/1': [R0, 1], '1/6': [r(1, 2), 1], '1/4': [r(1, 2), 2], '1/3': [r(1, 2), 3], '1/2': [R1, 1] }[`${p.n}/${p.d}`];
  return t ? { coef: s < 0 ? rNeg(t[0]) : t[0], raiz: t[1] } : null;
}

/* ---------- pedaços da lei ---------- */
const coef = (a) => (rIgual(a, R1) ? '' : rIgual(a, r(-1)) ? MENOS : htmlRac(a));
const mais = (n) => (rZero(n) ? '' : ` ${n.n < 0 ? MENOS : '+'} ${htmlRac(abs(n))}`);
const xMenos = (m) => htmlLado([{ c: R1, g: 1 }, { c: rNeg(m), g: 0 }], 'x');
const fator = (m) => (rZero(m) ? X : `(${xMenos(m)})`);
const base = (b) => (b.d === 1 ? htmlRac(b) : `(${htmlRac(b)})`);
const sub = (b) => `<sub>${txtRac(b)}</sub>`;

/* ---------- intervalos ----------
   { de, ate, fecha }: extremos exatos ou null para o infinito; `fecha` inclui o começo. */
function escreveIntervalos(l) {
  if (!l.length) return '';
  if (l.length === 1 && !l[0].de && !l[0].ate) return 'todo <i>x</i> real';
  if (l.length === 2 && !l[0].de && !l[1].ate && l[0].ate === l[1].de) return `${X} ≠ ${hh(l[0].ate)}`;
  return l.map(({ de, ate, fecha }) => {
    if (!de) return `${X} &lt; ${hh(ate)}`;
    if (!ate) return `${X} ${fecha ? '≥' : '&gt;'} ${hh(de)}`;
    return `${hh(de)} ${fecha ? '≤' : '&lt;'} ${X} &lt; ${hh(ate)}`;
  }).join(' ou ');
}
/* Divide o domínio nos cortes e classifica cada pedaço pelo sinal de g no meio dele. */
function pedacos(cortes, comeco, g) {
  const c = [...cortes].sort((a, b) => a.v - b.v).filter((e, i, l) => (!i || e.v - l[i - 1].v > 1e-12) && (!comeco || e.v > comeco.ex.v + 1e-12));
  const lim = [comeco ? comeco.ex : null, ...c, null], out = [];
  for (let i = 0; i + 1 < lim.length; i++) {
    const de = lim[i], ate = lim[i + 1];
    const m = de && ate ? (de.v + ate.v) / 2 : de ? de.v + 1 : ate ? ate.v - 1 : 0.123;
    out.push({ de, ate, fecha: i === 0 && !!comeco?.fecha, s: Math.sign(g(m, de && ate ? (ate.v - de.v) / 8 : 0.25)) });
  }
  return out;
}

/* ---------- equação do 2º grau com coeficientes racionais ---------- */
/** Raízes de ax² + bx + c = 0, em ordem; `todas` se 0 = 0. */
export function resolve2(a, b, c) {
  if (rZero(a)) return rZero(b) ? { todas: rZero(c), l: [] } : { l: [exR(rDiv(rNeg(c), b))] };
  const mmc = (x, y) => (x * y) / mdc(x, y), k = mmc(a.d, mmc(b.d, c.d));
  const [A, B, C] = [a, b, c].map((q) => q.n * (k / q.d)), D = B * B - 4 * A * C;
  if (D < 0) return { l: [] };
  if (D === 0) return { l: [exR(rac(-B, 2 * A))], dupla: true };
  const v = [-1, 1].map((s) => (-B + s * Math.sqrt(D)) / (2 * A));
  // √Δ enorme: simplificar custaria caro demais e o resultado não caberia na tela
  const l = D > 1e12 ? v.map(exAp) : [-1, 1].map((s, i) => confirma(exN(raizQuadratica(A, B, D, s)), v[i]));
  return { l: l.sort((x, y) => x.v - y.v) };
}

/* ---------- as famílias ---------- */
const P = (k, padrao, o = {}) => ({ k, padrao: r(...[].concat(padrao)), min: -10, max: 10, passo: 0.5, limite: 100, ...o });
const BASE = { min: 0.25, max: 5, passo: 0.25, piso: 0.01, limite: 100 };
const constante = (n) => ({ props: [['Tipo', 'função constante: a reta é horizontal']], todas: rZero(n), raizes: [], crit: [], corteY: exR(n), imagem: `${'<i>y</i>'} = ${htmlRac(n)}` });
const num = (p) => Object.fromEntries(Object.entries(p).map(([k, q]) => [k, rVal(q)]));

export const FAMILIAS = {
  afim: {
    nome: '1º grau', geral: '<i>ax</i> + <i>b</i>', params: [P('a', 2), P('b', -3)],
    lei: ({ a, b }) => htmlLado([{ c: a, g: 1 }, { c: b, g: 0 }], 'x'),
    f: ({ a, b }) => (x) => a * x + b,
    exato: ({ a, b }, x) => exR(rSoma(rMul(a, x), b)),
    fatos({ a, b }) {
      if (rZero(a)) return { ...constante(b), aviso: 'Com <b>a = 0</b> a reta fica horizontal: a função é constante, e não do 1º grau.' };
      return { raizes: [exR(rDiv(rNeg(b), a))], crit: [], corteY: exR(b), imagem: 'todo <i>y</i> real', props: [['Taxa de variação', `a cada 1 em ${X}, <i>y</i> ${a.n > 0 ? 'aumenta' : 'diminui'} ${htmlRac(abs(a))}`]] };
    },
    alcas: ({ a, b }) => [{ x: R0, y: b, move: (_, y) => ({ a, b: y }) }, { x: R1, y: rSoma(a, b), move: (_, y) => ({ a: rSub(y, b), b }) }],
  },
  quad: {
    nome: '2º grau', geral: '<i>ax</i>² + <i>bx</i> + <i>c</i>', params: [P('a', 1), P('b', 0), P('c', -4)],
    lei: ({ a, b, c }) => htmlLado([{ c: a, g: 2 }, { c: b, g: 1 }, { c, g: 0 }], 'x'),
    f: ({ a, b, c }) => (x) => a * x * x + b * x + c,
    exato: ({ a, b, c }, x) => exR(rSoma(rMul(rSoma(rMul(a, x), b), x), c)),
    fatos({ a, b, c }) {
      if (rZero(a)) return { ...FAMILIAS.afim.fatos({ a: b, b: c }), aviso: 'Com <b>a = 0</b> o termo do 2º grau some e sobra uma função do 1º grau: a parábola vira reta. É o caso que a definição exclui.', };
      const D = rSub(rMul(b, b), rMul(r(4), rMul(a, c))), xv = rDiv(rNeg(b), rMul(R2, a)), yv = rDiv(rNeg(D), rMul(r(4), a));
      const n = num({ a, b, c }), V = [confirma(exR(xv), -n.b / (2 * n.a)), confirma(exR(yv), n.c - (n.b * n.b) / (4 * n.a))];
      const s = resolve2(a, b, c), props = [
        ['Concavidade', `para ${a.n > 0 ? 'cima' : 'baixo'}, porque <i>a</i> ${a.n > 0 ? '&gt;' : '&lt;'} 0`],
        ['Discriminante', `Δ = ${hh(confirma(exR(D), n.b * n.b - 4 * n.a * n.c))}`, 1],
        ['Eixo de simetria', igual(X, V[0]), 1]];
      if (!V[0].ap && !V[1].ap) props.push(['Forma canônica', `${coef(a)}${rZero(xv) ? `${X}<sup>2</sup>` : `(${xMenos(xv)})<sup>2</sup>`}${mais(yv)}`, 1]);
      if (s.l.length && !s.l.some((e) => e.ap)) {
        const q = s.l.map((e) => (e.r ? fator(e.r) : `(${X} ${MENOS} ${e.h.includes('class="fr"') || !/ [+−] /.test(e.h) && !e.h.startsWith(MENOS) ? e.h : `(${e.h})`})`));
        props.push(['Forma fatorada', `${coef(a)}${s.dupla ? `${q[0]}<sup>2</sup>` : q.join('')}`, 1]);
      } else if (!s.l.length) props.push(['Forma fatorada', 'não existe nos reais: Δ &lt; 0']);
      if (s.l.length) props.push(['Soma e produto', `${MENOS}<i>b</i>/<i>a</i> = ${htmlRac(rDiv(rNeg(b), a))} e <i>c</i>/<i>a</i> = ${htmlRac(rDiv(c, a))}`, 1]);
      return { raizes: s.l, dupla: s.dupla, crit: [V[0]], extremo: { nome: 'Vértice', x: V[0], y: V[1] }, eixo: V[0].v, corteY: exR(c), imagem: `<i>y</i> ${a.n > 0 ? '≥' : '≤'} ${hh(V[1])}`, props };
    },
    alcas: ({ a, b, c }) => (rZero(a) ? [] : [{ x: rDiv(rNeg(b), rMul(R2, a)), y: rSub(c, rDiv(rMul(b, b), rMul(r(4), a))), move: (x, y) => ({ a, b: rNeg(rMul(R2, rMul(a, x))), c: rSoma(rMul(a, rMul(x, x)), y) }) }]),
  },
  cubica: {
    nome: '3º grau', geral: '<i>a</i>(<i>x</i> − <i>r</i>)(<i>x</i> − <i>s</i>)(<i>x</i> − <i>t</i>)', params: [P('a', [1, 2]), P('r', -3), P('s', 1), P('t', 4)],
    lei({ a, r: p, s, t }) {
      if (rZero(a)) return '0';
      const l = [p, s, t].sort((x, y) => rVal(x) - rVal(y)), m = [];
      for (const q of l) { const u = m.find((z) => rIgual(z[0], q)); if (u) u[1]++; else m.push([q, 1]); }
      m.sort((x, y) => rZero(y[0]) - rZero(x[0]));                 // o fator x vem na frente
      return coef(a) + m.map(([q, k]) => fator(q) + (k > 1 ? `<sup>${k}</sup>` : '')).join('');
    },
    f: ({ a, r: p, s, t }) => (x) => a * (x - p) * (x - s) * (x - t),
    exato: ({ a, r: p, s, t }, x) => exR(rMul(rMul(a, rSub(x, p)), rMul(rSub(x, s), rSub(x, t)))),
    fatos(p) {
      const { a, r: q, s, t } = p;
      if (rZero(a)) return { ...constante(R0), aviso: 'Com <b>a = 0</b> sobra a função nula: o gráfico é o próprio eixo <i>x</i>.' };
      const S = rSoma(q, rSoma(s, t)), D = rSoma(rMul(q, s), rSoma(rMul(q, t), rMul(s, t))), T = rMul(q, rMul(s, t));
      const l = [q, s, t].sort((x, y) => rVal(x) - rVal(y)), un = l.filter((x, i) => !i || !rIgual(x, l[i - 1])), f = FAMILIAS.cubica.f(num(p));
      const mult = (x) => l.filter((y) => rIgual(x, y)).length;
      const props = [['Forma desenvolvida', htmlLado([{ c: a, g: 3 }, { c: rNeg(rMul(a, S)), g: 2 }, { c: rMul(a, D), g: 1 }, { c: rNeg(rMul(a, T)), g: 0 }], 'x'), 1]];
      for (const x of un) if (mult(x) > 1) props.push([`Raiz ${mult(x) === 2 ? 'dupla' : 'tripla'}`, mult(x) === 2 ? `em ${X} = ${htmlRac(x)} o gráfico encosta no eixo e volta` : `em ${X} = ${htmlRac(x)} o gráfico atravessa o eixo achatado`]);
      const crit = mult(l[0]) === 3 ? [] : resolve2(r(3), rNeg(rMul(R2, S)), D).l;
      const locais = crit.map((x, i) => ({ x, y: exAp(f(x.v)), max: (a.n > 0) === (i === 0) }));
      for (const e of locais) props.push([e.max ? 'Máximo local' : 'Mínimo local', Math.abs(e.y.v) < 1e-9 ? parOrd(e.x, exR(R0)) : `≈ (${dec(e.x.v)}; ${dec(e.y.v)})`, 1]);
      return { raizes: un.map(exR), crit, locais, corteY: exR(rNeg(rMul(a, T))), imagem: 'todo <i>y</i> real', props };
    },
    alcas: ({ a, r: q, s, t }) => (rZero(a) ? [] : [{ x: q, y: R0, move: (x) => ({ a, r: x, s, t }) }, { x: s, y: R0, move: (x) => ({ a, r: q, s: x, t }) }, { x: t, y: R0, move: (x) => ({ a, r: q, s, t: x }) }]),
  },
  modular: {
    nome: 'Modular', geral: '<i>a</i>|<i>x</i> − <i>m</i>| + <i>n</i>', params: [P('a', 1), P('m', 2), P('n', -3)],
    lei: ({ a, m, n }) => (rZero(a) ? htmlRac(n) : `${coef(a)}|${xMenos(m)}|${mais(n)}`),
    f: ({ a, m, n }) => (x) => a * Math.abs(x - m) + n,
    exato: ({ a, m, n }, x) => exR(rSoma(rMul(a, abs(rSub(x, m))), n)),
    fatos({ a, m, n }) {
      if (rZero(a)) return { ...constante(n), aviso: 'Com <b>a = 0</b> o módulo some e a função fica constante.' };
      const k = rDiv(rNeg(n), a), passo = (s) => `${htmlLado([{ c: rMul(a, r(s)), g: 1 }, { c: rSoma(rMul(rMul(a, r(-s)), m), n), g: 0 }], 'x')}`;
      return {
        raizes: k.n < 0 ? [] : rZero(k) ? [exR(m)] : [exR(rSub(m, k)), exR(rSoma(m, k))], crit: [exR(m)],
        extremo: { nome: 'Vértice', x: exR(m), y: exR(n) }, eixo: rVal(m), corteY: exR(rSoma(rMul(a, abs(m)), n)), imagem: `<i>y</i> ${a.n > 0 ? '≥' : '≤'} ${htmlRac(n)}`,
        props: [['Sem o módulo', `${passo(1)}, se ${X} ≥ ${htmlRac(m)}<br>${passo(-1)}, se ${X} &lt; ${htmlRac(m)}`, 1], ['Eixo de simetria', `${X} = ${htmlRac(m)}`, 1]],
      };
    },
    alcas: ({ a, m, n }) => [{ x: m, y: n, move: (x, y) => ({ a, m: x, n: y }) }],
  },
  raiz: {
    nome: 'Raiz quadrada', geral: '<i>a</i>√(<i>x</i> − <i>m</i>) + <i>n</i>', params: [P('a', 2), P('m', -4), P('n', -2)],
    lei: ({ a, m, n }) => (rZero(a) ? htmlRac(n) : `${coef(a)}${htmlRadical(xMenos(m))}${mais(n)}`),
    f: ({ a, m, n }) => (x) => (x < m ? NaN : a * Math.sqrt(x - m) + n),
    exato({ a, m, n }, x) { const t = rSub(x, m); return t.n < 0 ? null : exN(comRaiz(n, rDiv(a, r(t.d)), t.n * t.d)); },
    fatos({ a, m, n }) {
      const comeco = { ex: exR(m), fecha: true }, dominio = `${X} ≥ ${htmlRac(m)}`, corteY = FAMILIAS.raiz.exato({ a, m, n }, R0);
      if (rZero(a)) return { ...constante(n), comeco, dominio, corteY, aviso: 'Com <b>a = 0</b> a raiz some e a função fica constante no seu domínio.' };
      const k = rDiv(rNeg(n), a);
      return { comeco, dominio, raizes: k.n < 0 ? [] : [exR(rSoma(m, rMul(k, k)))], crit: [], corteY, extremo: { nome: 'Ponto inicial', x: exR(m), y: exR(n) }, imagem: `<i>y</i> ${a.n > 0 ? '≥' : '≤'} ${htmlRac(n)}`, props: [] };
    },
    alcas: ({ a, m, n }) => [{ x: m, y: n, move: (x, y) => ({ a, m: x, n: y }) }],
  },
  racional: {
    nome: 'Racional', geral: '<i>a</i>/(<i>x</i> − <i>m</i>) + <i>n</i>', params: [P('a', 4), P('m', 1), P('n', 2)],
    lei({ a, m, n }) {
      if (rZero(a)) return htmlRac(n);
      const baixo = a.d === 1 ? xMenos(m) : `${a.d}${fator(m)}`;
      return `${a.n < 0 ? MENOS : ''}${htmlFrac(Math.abs(a.n), baixo)}${mais(n)}`;
    },
    f: ({ a, m, n }) => (x) => (x === m ? NaN : a / (x - m) + n),
    exato: ({ a, m, n }, x) => (rIgual(x, m) ? null : exR(rSoma(rDiv(a, rSub(x, m)), n))),
    fatos({ a, m, n }) {
      const c = { quebra: exR(m), dominio: `${X} ≠ ${htmlRac(m)}`, corteY: rZero(m) ? null : exR(rSub(n, rDiv(a, m))) };
      if (rZero(a)) return { ...constante(n), ...c, aviso: 'Com <b>a = 0</b> a fração some e a função fica constante, com um furo no domínio.' };
      return { ...c, assint: [{ x: exR(m) }, { y: exR(n) }], raizes: rZero(n) ? [] : [exR(rSub(m, rDiv(a, n)))], crit: [], imagem: `<i>y</i> ≠ ${htmlRac(n)}`, props: [] };
    },
    alcas: ({ a, m, n }) => [{ x: m, y: n, move: (x, y) => ({ a, m: x, n: y }) }],
  },
  exp: {
    nome: 'Exponencial', geral: '<i>a</i> · <i>b</i><sup><i>x</i></sup> + <i>c</i>', params: [P('a', 1), P('b', 2, BASE), P('c', -4)],
    lei: ({ a, b, c }) => (rZero(a) ? htmlRac(c) : `${coef(a)}${abs(a).n === 1 && a.d === 1 ? '' : ' · '}${base(b)}<sup>${X}</sup>${mais(c)}`),
    f: ({ a, b, c }) => (x) => a * b ** x + c,
    exato({ a, b, c }, x) { const p = potExata(b, x); return p && exR(rSoma(rMul(a, p), c)); },
    fatos({ a, b, c }) {
      if (rZero(a)) return { ...constante(c), aviso: 'Com <b>a = 0</b> a potência some e a função fica constante.' };
      if (rIgual(b, R1)) return { ...constante(rSoma(a, c)), aviso: 'Com <b>b = 1</b> a potência vale sempre 1 e a função fica constante. Por isso a definição pede base positiva e diferente de 1.' };
      const t = rDiv(rNeg(c), a), k = t.n > 0 && logExato(b, t);
      const raiz = t.n <= 0 ? [] : [k ? exR(k) : { v: Math.log(rVal(t)) / Math.log(rVal(b)), h: `log${sub(b)} ${t.d === 1 ? htmlRac(t) : `(${htmlRac(t)})`}`, t: '', s: true }];
      return {
        raizes: raiz, crit: [], corteY: exR(rSoma(a, c)), assint: [{ y: exR(c) }], imagem: `<i>y</i> ${a.n > 0 ? '&gt;' : '&lt;'} ${htmlRac(c)}`,
        props: [[`Quando ${X} aumenta 1`, rZero(c) ? `${F} fica multiplicado por ${htmlRac(b)}` : `a distância até a assíntota fica multiplicada por ${htmlRac(b)}`]],
      };
    },
    alcas: ({ a, b, c }) => [{ x: R0, y: rSoma(a, c), move: (_, y) => ({ a: rSub(y, c), b, c }) }],
  },
  log: {
    nome: 'Logarítmica', geral: '<i>a</i> log<sub><i>b</i></sub>(<i>x</i> − <i>m</i>) + <i>n</i>', params: [P('a', 1), P('b', 2, BASE), P('m', 0), P('n', 0)],
    lei: ({ a, b, m, n }) => (rZero(a) ? htmlRac(n) : `${coef(a)}${coef(a) && coef(a) !== MENOS ? ' ' : ''}log${sub(b)}${rZero(m) ? ` ${X}` : `(${xMenos(m)})`}${mais(n)}`),
    f: ({ a, b, m, n }) => (x) => (x <= m || b === 1 ? NaN : (a * Math.log(x - m)) / Math.log(b) + n),
    exato({ a, b, m, n }, x) { const t = rSub(x, m); if (t.n <= 0 || rIgual(b, R1)) return null; const k = logExato(b, t); return k && exR(rSoma(rMul(a, k), n)); },
    fatos(p) {
      const { a, b, m, n } = p, comeco = { ex: exR(m) }, dominio = `${X} &gt; ${htmlRac(m)}`;
      if (rIgual(b, R1)) return { invalida: true, raizes: [], crit: [], props: [], corteY: null, imagem: '', aviso: 'Não existe logaritmo de <b>base 1</b>: toda potência de 1 é 1. Escolha outra base.' };
      const corteY = m.n < 0 ? FAMILIAS.log.exato(p, R0) ?? exAp(FAMILIAS.log.f(num(p))(0)) : null;
      if (rZero(a)) return { ...constante(n), comeco, dominio, corteY, aviso: 'Com <b>a = 0</b> o logaritmo some e a função fica constante no seu domínio.' };
      const e = rDiv(rNeg(n), a), q = potExata(b, e), pot = `${base(b)}<sup>${txtRac(e)}</sup>`;
      const raiz = q ? exR(rSoma(m, q)) : { v: rVal(m) + rVal(b) ** rVal(e), h: rZero(m) ? pot : `${htmlRac(m)} + ${pot}`, t: '', s: true };
      return { comeco, dominio, raizes: [raiz], crit: [], corteY, assint: [{ x: exR(m) }], imagem: 'todo <i>y</i> real', props: [[`Quando ${rZero(m) ? X : xMenos(m)} é multiplicado por ${htmlRac(b)}`, `<i>y</i> ${a.n > 0 ? 'aumenta' : 'diminui'} ${htmlRac(abs(a))}`]] };
    },
    alcas: ({ a, b, m, n }) => [{ x: rSoma(m, R1), y: n, move: (x, y) => ({ a, b, m: rSub(x, R1), n: y }) }],
  },
  sen: trigonometrica('Seno', 'sen', R0),
  cos: trigonometrica('Cosseno', 'cos', r(1, 2)),
};

/* a + b·sen(cx + d), com d em múltiplos de π. O cosseno é o seno adiantado de π/2. */
function trigonometrica(nome, fn, avanco) {
  const eixo = (p) => ({ ...p, d: rSoma(p.d, avanco) });
  return {
    nome, trig: true, geral: `<i>a</i> + <i>b</i> ${fn}(<i>cx</i> + <i>d</i>)`,
    params: [P('a', 0), P('b', 2), P('c', 1), P('d', 0, { min: -2, max: 2, passo: 1 / 12, limite: 20, pi: true })],
    lei({ a, b, c, d }) {
      if (rZero(b)) return htmlRac(a);
      const cx = rZero(c) ? '' : htmlLado([{ c, g: 1 }], 'x'), e = exPi(abs(d)).h;
      const arg = rZero(d) ? cx || '0' : cx ? `${cx} ${d.n < 0 ? MENOS : '+'} ${e}` : exPi(d).h;
      const s = `${fn}${arg === X || arg === '0' ? ` ${arg}` : `(${arg})`}`, k = coef(abs(b)), corpo = `${k}${k ? ' ' : ''}${s}`;
      return rZero(a) ? (b.n < 0 ? MENOS : '') + corpo : `${htmlRac(a)} ${b.n < 0 ? MENOS : '+'} ${corpo}`;
    },
    f: ({ a, b, c, d }) => (x) => a + b * Math[fn === 'sen' ? 'sin' : 'cos'](c * x + d * Math.PI),
    /* aqui x vem em múltiplos de π */
    exato(p, x) { const { a, b, c, d } = eixo(p), s = senoExato(rSoma(rMul(c, x), d)); return s && exN(comRaiz(a, rMul(b, s.coef), s.raiz)); },
    fatos(p) {
      const { a, b, c, d } = eixo(p);
      const corteY = this.exato(p, R0) ?? exAp(this.f(num(p))(0));
      if (rZero(b) || rZero(c)) {
        const v = rZero(b) ? exR(a) : corteY;
        return { props: [['Tipo', 'função constante: a reta é horizontal']], todas: Math.abs(v.v) < 1e-12, raizes: [], crit: [], corteY, imagem: igual('<i>y</i>', v), aviso: rZero(b) ? 'Com <b>b = 0</b> a onda some e a função fica constante.' : 'Com <b>c = 0</b> o ângulo não depende de <i>x</i>: a função fica constante.' };
      }
      const T = rDiv(R2, abs(c)), min = rSub(a, abs(b)), max = rSoma(a, abs(b));
      const props = [['Período', `2π/|<i>c</i>| = ${exPi(T).h}`, 1], ['Amplitude', htmlRac(abs(b)), 1], ['Máximo e mínimo', `${htmlRac(max)} e ${htmlRac(min)}`, 1]];
      // sen θ = k; as soluções são θ = α + 2kπ e θ = π − α + 2kπ
      const k = rDiv(rNeg(a), b), arcos = { '0/1': [0, 1], '1/2': [1, 6], '1/1': [1, 2], '-1/2': [-1, 6], '-1/1': [-1, 2] }[`${k.n}/${k.d}`];
      const volta = (t) => { const x = rDiv(rSub(t, d), c), n = Math.floor(rVal(x) / rVal(T)); return rSub(x, rMul(T, r(n))); };       // na primeira volta positiva
      let zeros = '', familia = [];
      if (Math.abs(rVal(k)) > 1) zeros = 'não tem: a onda não chega ao eixo <i>x</i>';
      else if (arcos) {
        const al = r(...arcos); familia = [volta(al), volta(rSub(R1, al))];
        if (rIgual(familia[0], familia[1])) familia.pop();
        let passo = T;
        if (rZero(k)) { passo = rDiv(T, R2); familia = [familia.sort((x, y) => rVal(x) - rVal(y))[0]]; }
        zeros = `${familia.sort((x, y) => rVal(x) - rVal(y)).map((x) => `${X} = ${rZero(x) ? '' : `${exPi(x).h} + `}${rIgual(passo, R1) ? '<i>k</i>π' : `<i>k</i> · ${exPi(passo).h}`}`).join(' ou ')}, com <i>k</i> inteiro`;
      } else {
        const al = Math.asin(rVal(k)), v = [al, Math.PI - al].map((t) => { const T0 = rVal(T) * Math.PI, x = (t - rVal(d) * Math.PI) / rVal(c); return x - Math.floor(x / T0) * T0; }).sort((x, y) => x - y);
        zeros = `${v.map((x) => `${X} ≈ ${dec(x)}`).join(' ou ')}, e depois a cada ${exPi(T).h}`;
      }
      return { raizes: [], zeros, periodo: rVal(T) * Math.PI, crit: [], corteY, eixoOnda: rVal(a), imagem: `${htmlRac(min)} ≤ <i>y</i> ≤ ${htmlRac(max)}`, props };
    },
    alcas: () => [],
  };
}

export const paramsPadrao = (id) => Object.fromEntries(FAMILIAS[id].params.map((p) => [p.k, p.padrao]));
export const leiHtml = (id, p, nome = 'f') => `<i>${nome}</i>(<i>x</i>) = ${FAMILIAS[id].lei(p)}`;
export const funcao = (id, p) => FAMILIAS[id].f(num(p));

/** f(x) exato, ou aproximado se não houver forma simples; null fora do domínio. Nas trigonométricas x vem em múltiplos de π. */
export function valorEm(id, p, x) {
  const v = funcao(id, p)(FAMILIAS[id].trig ? rVal(x) * Math.PI : rVal(x));
  return Number.isFinite(v) ? confirma(FAMILIAS[id].exato(p, x), v) : null;
}

/** Tudo que a página mostra sobre uma função. */
export function analisa(id, p) {
  const F0 = FAMILIAS[id], f = funcao(id, p), a = { assint: [], ...F0.fatos(p) };
  const linhas = [], quebras = a.quebra ? [a.quebra] : [];
  a.f = f; a.lei = leiHtml(id, p);
  if (a.invalida) return { ...a, pontos: [], linhas, sinal: [], ritmo: [] };
  linhas.push(['Domínio', a.dominio ?? 'todo <i>x</i> real'], ['Imagem', a.imagem]);
  // raízes
  const rz = a.raizes;
  if (a.todas) linhas.push(['Zeros', a.dominio ? 'todo <i>x</i> do domínio' : 'todo <i>x</i> real']);
  else if (a.zeros) linhas.push(['Zeros', a.zeros, !a.zeros.startsWith('não')]);
  else if (!rz.length) linhas.push(['Zeros', 'não tem: o gráfico não corta o eixo <i>x</i>']);
  else linhas.push([rz.length > 1 ? 'Zeros' : a.dupla ? 'Zero (raiz dupla)' : 'Zero', rz.map((e) => igual(X, e)).join(rz.length > 2 ? '; ' : ' e '), 1]);
  linhas.push(['Corta o eixo <i>y</i>', a.corteY ? parOrd(exR(R0), a.corteY) : 'não corta', a.corteY ? 1 : 0]);
  if (a.extremo) linhas.push([a.extremo.nome, parOrd(a.extremo.x, a.extremo.y), 1]);
  if (a.assint.length) linhas.push([a.assint.length > 1 ? 'Assíntotas' : 'Assíntota', a.assint.map((s) => (s.x ? igual(X, s.x) : igual('<i>y</i>', s.y))).join(' e '), 1]);
  // crescimento e sinal, por pedaços do domínio
  const plana = a.props.some(([k]) => k === 'Tipo');
  a.ritmo = F0.trig || plana ? [] : pedacos([...a.crit, ...quebras], a.comeco, (m, h) => f(m + h / 2) - f(m - h / 2));
  a.sinal = F0.trig || plana ? [] : pedacos([...rz, ...quebras], a.comeco, (m) => f(m));
  if (a.ritmo.length) {
    const sobe = a.ritmo.filter((x) => x.s > 0), desce = a.ritmo.filter((x) => x.s < 0), so = !sobe.length || !desce.length;
    if (so && !quebras.length) linhas.push(['Crescimento', `sempre ${sobe.length ? 'crescente' : 'decrescente'}`]);
    else if (so) linhas.push(['Crescimento', `${sobe.length ? 'crescente' : 'decrescente'} de cada lado da assíntota`]);
    else linhas.push(['Cresce', `para ${escreveIntervalos(sobe)}`], ['Decresce', `para ${escreveIntervalos(desce)}`]);
    for (const [s, sinal] of [[1, '&gt;'], [-1, '&lt;']]) { const l = a.sinal.filter((x) => x.s === s); if (l.length) linhas.push([`${F} ${sinal} 0`, `para ${escreveIntervalos(l)}`]); }
  }
  a.linhas = [...linhas, ...a.props];
  // pontos notáveis
  a.pontos = [];
  if (a.extremo) a.pontos.push({ tipo: 'extremo', x: a.extremo.x, y: a.extremo.y });
  for (const e of a.locais ?? []) a.pontos.push({ tipo: 'extremo', x: e.x, y: e.y });
  for (const e of rz) a.pontos.push({ tipo: 'raiz', x: e, y: exR(R0) });
  if (a.corteY) a.pontos.push({ tipo: 'corte', x: exR(R0), y: a.corteY });
  return a;
}

/** Zeros de f na janela, por amostras e bissecção. Perto dos `cantos` (começo do domínio e
    assíntotas) as amostras se adensam: o logaritmo faz tudo muito perto da assíntota. */
export function zerosNaJanela(f, x0, x1, cantos = [], n = 1600) {
  const out = [], h = (x1 - x0) / n, xs = Array.from({ length: n + 1 }, (_, i) => x0 + i * h);
  for (const c of cantos) for (let j = 0; j < 36; j++) xs.push(c - h * 2 ** -j, c + h * 2 ** -j);
  xs.sort((a, b) => a - b);
  const bissecta = (a, b) => { for (let i = 0; i < 60; i++) { const m = (a + b) / 2; if (f(a) * f(m) <= 0) b = m; else a = m; } return (a + b) / 2; };
  const poe = (x) => { if (!out.length || Math.abs(x - out.at(-1)) > h * 1e-6) out.push(x); };
  for (let i = 0; i + 1 < xs.length; i++) {
    const a = xs[i], b = xs[i + 1], fa = f(a), fb = f(b);
    if (!Number.isFinite(fa) || !Number.isFinite(fb)) continue;
    if (Math.abs(fa) < 1e-12) { poe(a); continue; }
    if (fa * fb < 0) { const x = bissecta(a, b); if (Math.abs(f(x)) < 1e-6 * Math.max(1, Math.abs(fa) + Math.abs(fb))) poe(x); continue; }
    // encosta sem atravessar: procura o ponto mais próximo de zero entre três amostras
    const c = xs[i + 2], fc = f(c);
    if (Number.isFinite(fc) && Math.abs(fb) <= Math.abs(fa) && Math.abs(fb) <= Math.abs(fc) && fb * fc > 0) {
      let u = a, v = c;
      for (let k = 0; k < 80; k++) { const m1 = u + (v - u) / 3, m2 = v - (v - u) / 3; if (Math.abs(f(m1)) < Math.abs(f(m2))) v = m2; else u = m1; }
      if (Math.abs(f((u + v) / 2)) < 1e-9) poe((u + v) / 2);
    }
  }
  return out;
}

/** Onde duas funções se encontram: exato entre retas e parábolas, numérico na janela nos outros casos. */
export function encontros(a, b, x0, x1) {
  const pol = ({ id, p }) => (id === 'afim' ? [R0, p.a, p.b] : id === 'quad' ? [p.a, p.b, p.c] : null), A = pol(a), B = pol(b);
  const f = funcao(a.id, a.p), g = funcao(b.id, b.p);
  if (A && B) {
    const s = resolve2(...A.map((q, i) => rSub(q, B[i])));
    if (s.todas) return { mesmas: true, l: [] };
    return { exato: true, l: s.l.map((x) => ({ x, y: x.r ? valorEm(a.id, a.p, x.r) : exAp(f(x.v)) })) };
  }
  const xs = Array.from({ length: 60 }, (_, i) => x0 + ((i + 0.37) * (x1 - x0)) / 60).filter((x) => Number.isFinite(f(x)) || Number.isFinite(g(x)));
  if (xs.length && xs.every((x) => Math.abs(f(x) - g(x)) < 1e-9 * Math.max(1, Math.abs(f(x))))) return { mesmas: true, l: [] };
  const trig = FAMILIAS[a.id].trig || FAMILIAS[b.id].trig;
  const cantos = [a, b].filter(({ id }) => ['log', 'raiz', 'racional'].includes(id)).map(({ p }) => rVal(p.m));
  return {
    l: zerosNaJanela((x) => f(x) - g(x), x0, x1, cantos).map((x) => {
      // um encontro em número redondo é conferido na conta exata
      const q = rac(Math.round(x * 12), 12);
      if (!trig && Math.abs(rVal(q) - x) < 1e-6) { const y = valorEm(a.id, a.p, q), z = valorEm(b.id, b.p, q); if (y?.r && z?.r && rIgual(y.r, z.r)) return { x: exR(q), y }; }
      return { x: exAp(x), y: exAp(f(x)) };
    }),
  };
}

/* ---------- leitura do que se digita ---------- */
/** "0,75", "−3/4" ou "2" em racional; com pi, também "π/6", "2pi/3" e "30°". null se não der. */
export function leNumero(texto, pi = false) {
  let s = String(texto).trim().toLowerCase().replaceAll(MENOS, '-').replaceAll(',', '.').replace(/\s+/g, ''), k = R1;
  if (pi) {
    if (/°$/.test(s)) { s = s.slice(0, -1); k = r(1, 180); }
    else if (/π|pi/.test(s)) s = s.replace(/\*?(π|pi)/, (_t, _pi, i) => (i && /\d/.test(s[i - 1]) ? '' : '1'));
    else if (s !== '0') return null;
  }
  const m = s.match(/^([+-]?)(\d{1,6})?(?:\.(\d{1,4}))?(?:\/(\d{1,4}))?$/);
  if (!m || (!m[2] && !m[3]) || m[4] === '0' || Number(m[4]) === 0) return null;
  const casas = (m[3] ?? '').length, n = Number((m[2] ?? '0') + (m[3] ?? ''));
  return rMul(rac((m[1] === '-' ? -1 : 1) * n, 10 ** casas * Number(m[4] ?? 1)), k);
}
/** O coeficiente como aparece no campo: decimal se for curto, fração se não. */
export function escreveNumero(q, pi = false) {
  if (pi) return exPi(q).t;
  return 100 % q.d === 0 ? dec(rVal(q)) : txtRac(q);
}
/** Aceita um valor digitado para o parâmetro, ou null. */
export function valida(par, q) {
  if (!q || q.d > 100 || Math.abs(rVal(q)) > par.limite || (par.piso && rVal(q) < par.piso)) return null;
  return q;
}
export const doPasso = (par, v) => rac(Math.round(v / par.passo), Math.round(1 / par.passo));

/* ---------- desafio ---------- */
/** Sorteia uma função da família com pontos notáveis dentro da janela de −10 a 10. */
export function desafio(id, rng = Math.random) {
  const esc = (l) => l[Math.floor(rng() * l.length)], int = (a, b) => r(a + Math.floor(rng() * (b - a + 1)));
  const A = [r(-3), r(-2), r(-1), r(-1, 2), r(1, 2), R1, R2, r(3)], B = [r(1, 2), R2, r(3), R2];
  for (;;) {
    const p = {
      afim: () => ({ a: esc(A), b: int(-6, 6) }),
      quad: () => { const a = esc(A.slice(1, -1)), m = int(-4, 4), k = int(-6, 6); return { a, b: rNeg(rMul(R2, rMul(a, m))), c: rSoma(rMul(a, rMul(m, m)), k) }; },
      cubica: () => ({ a: esc([r(-1, 2), r(1, 2), R1, r(-1)]), r: int(-5, -1), s: int(-1, 2), t: int(2, 5) }),
      modular: () => ({ a: esc(A), m: int(-5, 5), n: int(-6, 6) }),
      raiz: () => ({ a: esc(A), m: int(-7, 2), n: int(-5, 5) }),
      racional: () => ({ a: esc([r(-6), r(-4), r(-2), r(-1), R1, R2, r(4), r(6)]), m: int(-4, 4), n: int(-4, 4) }),
      exp: () => ({ a: esc([r(-2), r(-1), R1, R2]), b: esc(B), c: int(-5, 5) }),
      log: () => ({ a: esc([r(-2), r(-1), R1, R2]), b: esc([r(1, 2), R2, r(3)]), m: int(-6, 3), n: int(-3, 3) }),
    }[id]?.() ?? { a: int(-3, 3), b: esc([R1, R2, r(3)]), c: esc([r(1, 2), R1, R2]), d: r(esc([-1, 0, 0, 1]), 2) };
    const an = analisa(id, p), dentro = (e) => Math.abs(e.x.v) <= 9 && Math.abs(e.y.v) <= 9, pts = an.pontos.filter((e) => e.tipo !== 'raiz' || id === 'cubica');
    if (pts.every(dentro) && FAMILIAS[id].params.every((q) => rVal(p[q.k]) >= q.min && rVal(p[q.k]) <= q.max)) return p;
  }
}
/** As duas leis dão o mesmo gráfico? (sen x e cos(x − π/2) contam como iguais) */
export function mesmaFuncao(a, b) {
  const f = funcao(a.id, a.p), g = funcao(b.id, b.p);
  for (let i = 0; i < 97; i++) { const x = -9.7 + i * 0.2031, u = f(x), v = g(x); if (Number.isFinite(u) !== Number.isFinite(v) || (Number.isFinite(u) && Math.abs(u - v) > 1e-7 * Math.max(1, Math.abs(u)))) return false; }
  return true;
}
