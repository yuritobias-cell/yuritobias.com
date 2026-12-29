/* ==========================================================================
   As questões do gerador de inteiros e frações: sorteio, resolução e gabarito.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js), sem DOM — dá
   para testar no Node. A página cuida dos controles e da folha.

   cfg traz { basico, neg, regra }: nível introdutório, frações negativas
   também, e lembrar a regra no gabarito comentado. `regra` nunca muda o
   sorteio — a URL de uma lista guarda só a semente.
   ========================================================================== */
import {
  MENOS, inteiro, escolhe, moeda, embaralha, mdc,
  rac, rSoma, rSub, rMul, rDiv, rNeg, rVal, rIgual, htmlFrac, mat, nota,
} from './matematica.js';

export const mmc = (a, b) => (a / mdc(a, b)) * b;
export const milhar = (n) => n.toLocaleString('pt-BR');
/* Trecho que não pode partir no fim da linha, como o menos e a fração dele. */
export const junto = (html) => `<span class="nw">${html}</span>`;
export const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l[l.length - 1]}`);
/** Palavras do enunciado, com o espaço que as separa da conta. */
export const ordem = (txt) => `${txt.startsWith(' ') ? ' ' : ''}<span class="ordem">${txt.trim()}</span> `;
const LACUNA = '<span class="lacuna"></span>';
export const CAIXA = '<span class="caixa"></span>';

/** Escreve n/d como está, sem simplificar. */
export function bruto(n, d = 1) {
  const a = d === 1 ? milhar(Math.abs(n)) : htmlFrac(milhar(Math.abs(n)), milhar(d));
  return n < 0 ? junto(MENOS + a) : a;
}
export const num = (r) => bruto(r.n, r.d);
/** Parênteses ou colchetes, altos quando há fração dentro. */
function cerca(html, q = '()') {
  const [a, b] = html.includes('"fr"') ? [...q].map((c) => `<span class="alto">${c}</span>`) : q;
  return a + html + b;
}
const modulo = (r) => ({ n: Math.abs(r.n), d: r.d });
/** Número misto: 7/4 = 1 3/4. Só para frações impróprias positivas. */
const misto = (r) => `<span class="nw misto">${Math.floor(r.n / r.d)}${htmlFrac(r.n % r.d, r.d)}</span>`;

/* ==========================================================================
   1) A CONTA, COMO ÁRVORE
   É dela que saem o enunciado, a resposta e cada linha do gabarito.

   n  número n/d (`par`: entre parênteses mesmo no começo; `cru`: a simplificar)
   s  soma de termos [sinal, nó]      p  produto de fatores [operação, nó]
   w  potência                        g  parênteses ou colchetes
   q  produto de frações ainda por fazer: (2·9)/(3·4)
   ========================================================================== */
const N = (r, par = false) => ({ t: 'n', n: r.n, d: r.d, par });
const I = (n, par = false) => N({ n, d: 1 }, par);
const S = (...ts) => ({ t: 's', ts });
const P = (...fs) => ({ t: 'p', fs });
const W = (b, k) => ({ t: 'w', b, k });
const G = (e, q = '()') => ({ t: 'g', e, q });

const filhos = (e) => (e.t === 's' ? e.ts.map((x) => x[1]) : e.t === 'p' ? e.fs.map((x) => x[1])
  : e.t === 'w' ? [e.b] : e.t === 'g' ? [e.e] : []);
const comFilhos = (e, f) => (e.t === 's' ? { ...e, ts: e.ts.map(([s, x]) => [s, f(x)]) }
  : e.t === 'p' ? { ...e, fs: e.fs.map(([o, x]) => [o, f(x)]) }
    : e.t === 'w' ? { ...e, b: f(e.b) } : e.t === 'g' ? { ...e, e: f(e.e) } : e);
const existe = (e, teste) => teste(e) || filhos(e).some((x) => existe(x, teste));

function escreve(e, noComeco = true) {
  if (e.t === 'n') return e.n < 0 && (!noComeco || e.par) ? junto(cerca(bruto(e.n, e.d))) : bruto(e.n, e.d);
  if (e.t === 's') {
    return e.ts.map(([s, x], i) => (i ? (s < 0 ? ` ${MENOS} ` : ' + ') + escreve(x, false)
      : s > 0 ? escreve(x, noComeco) : x.t === 'n' ? bruto(-x.n, x.d) : MENOS + escreve(x, false))).join('');
  }
  if (e.t === 'p') return e.fs.map(([o, x], i) => (i ? (o === '*' ? ' · ' : ' ÷ ') + escreve(x, false) : escreve(x, noComeco))).join('');
  if (e.t === 'q') {
    const f = htmlFrac(e.ns.join('·'), e.ds.join('·'));
    return e.s < 0 ? junto(MENOS + f) : f;
  }
  if (e.t === 'w') {
    const base = e.b.t === 'n' && (e.b.n < 0 || e.b.d !== 1) ? cerca(bruto(e.b.n, e.b.d)) : escreve(e.b, false);
    return junto(`${base}<sup>${e.k}</sup>`);
  }
  return cerca(escreve(e.e), e.q);
}

const potencia = (r, k) => rac(r.n ** k, r.d ** k);
const opera = (o, a, b) => (o === '*' ? rMul(a, b) : rDiv(a, b));

/** O valor exato. `olha` recebe cada resultado parcial, para recusar conta feia. */
function valor(e, olha = () => {}) {
  let r;
  if (e.t === 'n') return rac(e.n, e.d);
  if (e.t === 'g') return valor(e.e, olha);
  if (e.t === 'w') r = potencia(valor(e.b, olha), e.k);
  if (e.t === 's') r = e.ts.reduce((ac, [s, x]) => { const v = valor(x, olha); return rSoma(ac, s < 0 ? rNeg(v) : v); }, rac(0));
  if (e.t === 'p') {
    r = valor(e.fs[0][1], olha);
    for (const [o, x] of e.fs.slice(1)) {
      const v = valor(x, olha);
      if (o === '/' && v.n === 0) throw new Error('divisão por zero');
      r = opera(o, r, v);
      olha(r);
    }
  }
  olha(r);
  return r;
}

/** A conta cabe na folha: sem zero no divisor, parciais inteiros (se `soInt`) e números pequenos. */
function cabe(e, { max = 200, den = 60, soInt = false } = {}) {
  let bom = true;
  try {
    valor(e, (r) => { if (Math.abs(r.n) > max || r.d > den || (soInt && r.d !== 1)) bom = false; });
  } catch { return false; }
  return bom;
}

/* --- um passo de cada vez, na ordem das operações -------------------------- */
const simples = (e) => { const r = rac(e.n, e.d); return N(r); };
const cru = (n, d) => { const e = N({ n, d }); if (mdc(n, d) > 1) e.cru = true; return e; };

function passoProduto(e, detalhe) {
  const fs = e.fs.map(([o, x]) => [o, x]);
  const inteiros = fs.every(([, x]) => x.d === 1)
    && fs.slice(1).reduce((ac, [o, x]) => (ac === null || (o === '/' && ac % x.n) ? null : o === '*' ? ac * x.n : ac / x.n), fs[0][1].n) !== null;
  if (inteiros) {
    const [[, a], [o, b], ...resto] = fs;
    const r = I(o === '*' ? a.n * b.n : a.n / b.n);
    return resto.length ? P([null, r], ...resto) : r;
  }
  if (fs.some(([o]) => o === '/')) {
    return P(...fs.map(([o, x]) => [o && '*', o === '/' ? N(rac(x.d, x.n)) : x]));
  }
  const n = fs.reduce((t, [, x]) => t * x.n, 1), d = fs.reduce((t, [, x]) => t * x.d, 1);
  if (!detalhe) return cru(n, d);
  const um = (l) => { const s = l.filter((x) => x !== 1); return s.length ? s : [1]; };
  return { t: 'q', s: Math.sign(n) || 1, ns: um(fs.map(([, x]) => Math.abs(x.n))), ds: um(fs.map(([, x]) => x.d)) };
}

function passoSoma(e) {
  const abertos = S(...e.ts.map(([s, x]) => [s * x.n < 0 ? -1 : 1, N({ n: Math.abs(x.n), d: x.d })]));
  if (escreve(abertos) !== escreve(e)) return abertos;
  const ts = abertos.ts.map(([s, x]) => ({ s, n: x.n, d: x.d }));
  const d = ts.reduce((t, x) => mmc(t, x.d), 1);
  if (ts.some((x) => x.d !== d)) return S(...ts.map((x) => [x.s, N({ n: x.n * (d / x.d), d })]));
  const mais = ts.filter((x) => x.s > 0), menos = ts.filter((x) => x.s < 0);
  const soma = (l) => l.reduce((t, x) => t + x.n, 0);
  if (ts.length > 2 && mais.length && menos.length) {
    return S([1, N({ n: soma(mais), d })], [-1, N({ n: soma(menos), d })]);
  }
  return cru(soma(mais) - soma(menos), d);
}

/* Conta sem parênteses: potências, depois × e ÷ da esquerda para a direita, depois + e −. */
function passoPlano(e, detalhe) {
  const troca = (x, qual, f) => (qual(x) ? f(x) : comFilhos(x, (y) => troca(y, qual, f)));
  if (e.t === 'q') return cru(e.s * e.ns.reduce((a, b) => a * b, 1), e.ds.reduce((a, b) => a * b, 1));
  if (existe(e, (x) => x.cru)) return troca(e, (x) => x.cru, simples);
  if (existe(e, (x) => x.t === 'w')) return troca(e, (x) => x.t === 'w', (x) => N(potencia(rac(x.b.n, x.b.d), x.k)));
  if (existe(e, (x) => x.t === 'p')) return troca(e, (x) => x.t === 'p', (x) => passoProduto(x, detalhe && e.t === 'p'));
  return e.t === 's' ? passoSoma(e) : e;
}

/* Com parênteses: um passo dentro dos mais internos; pronto o de dentro, eles somem. */
const temGrupo = (e) => existe(e, (x) => x.t === 'g');
function passo(e, detalhe) {
  if (!temGrupo(e)) return passoPlano(e, detalhe);
  if (e.t !== 'g' || temGrupo(e.e)) return comFilhos(e, (x) => (temGrupo(x) ? passo(x) : x));
  const r = passoPlano(e.e);
  return r.t === 'n' ? r : { ...e, e: r };
}

/** Todas as linhas depois do enunciado, da primeira ao resultado: ["−7 + 3", "−4"]. */
function linhas(e, detalhe = false) {
  let l = [escreve(e)];
  for (let i = 0; i < 24 && (e.t !== 'n' || e.cru); i++) {
    e = passo(e, detalhe);
    const html = escreve(e), ja = l.indexOf(html);
    // 4/4 − 3/4 → 1 − 3/4 → 4/4 − 3/4: a volta sai
    l = ja < 0 ? [...l, html] : l.slice(0, ja + 1);
  }
  return l.slice(1);
}

/* ==========================================================================
   2) A QUESTÃO PRONTA
   ========================================================================== */
export const questao = (html, resposta, passos, final = resposta) =>
  ({ html, resposta, passos: [...passos, mat(final, true)] });
export const lembra = (cfg, ...txt) => (cfg.regra ? txt.filter(Boolean).map((t) => nota(t)) : []);

/** Questão de conta: o enunciado é a própria conta, e o gabarito, as linhas dela. */
function conta(e, cfg, regras = [], detalhe = false) {
  const l = linhas(e, detalhe), r = num(valor(e));
  return questao(escreve(e), r, [...lembra(cfg, ...regras), ...l.slice(0, -1).map((x) => mat(`= ${x}`))], `= ${r}`);
}

/** Sorteia até `faz` devolver algo que sirva. */
export function tenta(faz, vezes = 200) {
  for (let i = 0; i < vezes; i++) { const q = faz(); if (q) return q; }
  return null;
}

/* ==========================================================================
   3) OS NÚMEROS
   ========================================================================== */
const DENS = { basico: [2, 3, 4, 5, 6, 8, 10], padrao: [2, 3, 4, 5, 6, 7, 8, 9, 10, 12] };
const densDe = (cfg) => (cfg.basico ? DENS.basico : DENS.padrao);
const sinal = (cfg, p = 0.5) => (cfg.neg && moeda(p) ? -1 : 1);

/** Fração irredutível e positiva; `imp`: às vezes maior que 1. */
function fr(dens, imp = true) {
  const d = escolhe(dens);
  for (;;) {
    const n = inteiro(1, imp && moeda(0.3) ? 2 * d - 1 : d - 1);
    if (mdc(n, d) === 1) return rac(n, d);
  }
}
const comSinal = (r, s) => (s < 0 ? rNeg(r) : r);
const inteiroCom = (a, b, p = 0.5) => inteiro(a, b) * (moeda(p) ? -1 : 1);

/* ==========================================================================
   4) CONTAS
   ========================================================================== */
const R_SOMA = {
  iguais: 'Sinais iguais: some os módulos e repita o sinal.',
  difer: 'Sinais diferentes: subtraia os módulos e fique com o sinal do número de maior módulo.',
  tira: 'Mais antes dos parênteses mantém o sinal de dentro; menos troca.',
  junta: 'Junte os positivos de um lado e os negativos do outro.',
  den: 'Para somar ou subtrair, as frações precisam do mesmo denominador.',
};

/** Só o que vem depois de um sinal pede a regra: em (−7) − 3 basta apagar os parênteses. */
const tiraParenteses = (e) => e.ts.slice(1).some(([, x]) => x.n < 0);

function somaInt(cfg) {
  return tenta(() => {
    const max = cfg.basico ? 10 : 30;
    const k = cfg.basico ? 2 : escolhe([2, 3, 3, 4]);
    const par = moeda(cfg.basico ? 0.7 : 0.5);
    const ts = Array.from({ length: k }, () => inteiroCom(2, max, 0.55));
    const e = par
      ? S(...ts.map((n, i) => [i && moeda(0.45) ? -1 : 1, I(n, true)]))
      : S(...ts.map((n) => [Math.sign(n), I(Math.abs(n))]));
    const real = e.ts.map(([s, x]) => s * x.n);
    if (ts.every((n) => n > 0) && (par || real.every((n) => n > 0))) return null;
    let parcial = 0;
    if (!par && real.every((n) => (parcial += n) >= 0)) return null;      // 10 − 9 é conta de naturais
    const iguais = real.every((n) => n > 0) || real.every((n) => n < 0);
    return conta(e, cfg, [
      tiraParenteses(e) && R_SOMA.tira,
      k > 2 && !iguais ? R_SOMA.junta : iguais ? R_SOMA.iguais : R_SOMA.difer,
    ]);
  });
}

function somaFrac(cfg) {
  return tenta(() => {
    const dens = densDe(cfg);
    const k = !cfg.basico && moeda(0.25) ? 3 : 2;
    let fs = Array.from({ length: k }, () => fr(dens));
    if (cfg.basico) {
      // um denominador é múltiplo do outro, ou os dois são iguais
      const d = escolhe([2, 3, 4, 5]), m = escolhe([1, 1, 2, 3]);
      if (d * m > 12) return null;
      fs = [fr([d]), fr([d * m])];
      if (moeda()) fs.reverse();
    } else if (moeda(0.2)) fs[inteiro(0, k - 1)] = rac(inteiro(1, 4));
    const e = S(...fs.map((f, i) => [i && moeda() ? -1 : 1, N(comSinal(f, sinal(cfg, 0.4)), true)]));
    const v = valor(e), d = fs.reduce((t, f) => mmc(t, f.d), 1);
    if (d > 60 || (!cfg.neg && v.n <= 0) || v.n === 0 || !cabe(e, { max: 150 })) return null;
    return conta(e, cfg, [
      tiraParenteses(e) && R_SOMA.tira,
      fs.some((f) => f.d !== fs[0].d) ? `${R_SOMA.den} Aqui, ${d}.` : 'Mesmo denominador: some ou subtraia só os numeradores.',
    ]);
  });
}

const R_MULT = {
  iguais: 'Sinais iguais: resultado positivo.',
  difer: 'Sinais diferentes: resultado negativo.',
  varios: (k) => `São ${k} fatores negativos: ${k % 2 ? 'quantidade ímpar, resultado negativo' : 'quantidade par, resultado positivo'}.`,
  mult: 'Multiplique numerador por numerador e denominador por denominador.',
  div: 'Dividir por uma fração é multiplicar pela inversa dela.',
};
const regraSinais = (ns) => {
  const k = ns.filter((n) => n < 0).length;
  if (!k) return '';
  return ns.length === 2 ? (k === 2 ? R_MULT.iguais : R_MULT.difer) : R_MULT.varios(k).replace('São 1 fatores negativos', 'Há 1 fator negativo');
};

function multInt(cfg) {
  return tenta(() => {
    const max = cfg.basico ? 9 : 12;
    const a = inteiroCom(2, max), b = inteiroCom(2, max), c = inteiroCom(2, 6);
    const forma = cfg.basico ? escolhe(['m', 'd']) : escolhe(['m', 'd', 'mm', 'md', 'dm']);
    const e = {
      m: () => P([null, I(a, true)], ['*', I(b)]),
      d: () => P([null, I(a * b, true)], ['/', I(b)]),
      mm: () => P([null, I(a, true)], ['*', I(b)], ['*', I(c)]),
      md: () => P([null, I(a * c, true)], ['*', I(b)], ['/', I(c)]),
      dm: () => P([null, I(a * b, true)], ['/', I(b)], ['*', I(c)]),
    }[forma]();
    const ns = e.fs.map(([, x]) => x.n);
    if (ns.every((n) => n > 0) || !cabe(e, { max: 400, soInt: true })) return null;
    return conta(e, cfg, [regraSinais(ns), ns.length > 2 && 'Faça as contas na ordem em que aparecem.']);
  });
}

function multFrac(cfg) {
  return tenta(() => {
    const dens = densDe(cfg);
    const [a, b] = [fr(dens), fr(dens)];
    if (moeda(0.25)) b.n = inteiro(2, 9), b.d = 1;
    const div = moeda(0.45);
    const fs = [comSinal(a, sinal(cfg, 0.4)), comSinal(b, sinal(cfg, 0.4))];
    if (moeda(0.3)) fs.reverse();
    const e = P([null, N(fs[0], true)], [div ? '/' : '*', N(fs[1])]);
    const v = valor(e);
    if (rIgual(modulo(a), modulo(b)) || v.d > 90 || Math.abs(v.n) > 90) return null;
    if (cfg.basico && Math.max(a.n * b.n, a.d * b.d, a.n * b.d, a.d * b.n) > 60) return null;
    return conta(e, cfg, [div ? R_MULT.div : R_MULT.mult, regraSinais(fs.map((f) => f.n))], true);
  });
}

const vezes = (html, k) => Array(k).fill(html).join('·');
function umaPotencia(b, k, fora, cfg) {
  const e = fora ? S([-1, W(N(b), k)]) : W(N(b), k);
  const r = valor(e), a = modulo(b);
  const passos = [];
  if (fora) {
    passos.push(...lembra(cfg, 'O expoente é só do número. O sinal de menos está fora da potência e continua na frente.'));
  } else if (b.n < 0) {
    passos.push(...lembra(cfg, `Base negativa e expoente ${k % 2 ? 'ímpar: resultado negativo' : 'par: resultado positivo'}.`));
  }
  const s = r.n < 0 ? MENOS : '';
  passos.push(mat(`= ${b.d !== 1 ? junto(s + htmlFrac(vezes(a.n, k), vezes(a.d, k)))
    : fora ? `${MENOS}(${vezes(a.n, k)})` : vezes(b.n < 0 ? `(${num(b)})` : num(b), k)}`));
  return questao(escreve(e), num(r), passos, `= ${num(r)}`);
}

const TETO = { 2: 12, 3: 6, 4: 3, 5: 2 };                // maior base para cada expoente
function potInt(cfg) {
  if (!cfg.basico && moeda(0.4)) {
    return tenta(() => {
      const w = () => { const k = escolhe([2, 2, 3, 4]); return W(I(inteiroCom(2, TETO[k] > 9 ? 9 : TETO[k])), k); };
      const [a, b] = [w(), w()];
      if (a.b.n > 0 && b.b.n > 0) return null;
      const e = S([1, a], [moeda() ? 1 : -1, b]);
      return cabe(e, { max: 150 }) ? conta(e, cfg, ['Base negativa: expoente par dá positivo, expoente ímpar dá negativo.']) : null;
    });
  }
  const k = cfg.basico ? escolhe([2, 2, 3]) : escolhe([2, 2, 3, 3, 4, 5]);
  const b = moeda(0.12) && k < 5 ? 10 : inteiro(2, cfg.basico ? Math.min(9, TETO[k] - (k === 3 ? 1 : 0)) : TETO[k]);
  const forma = escolhe(['dentro', 'dentro', 'fora', 'fora', 'positiva']);
  return umaPotencia(rac(forma === 'dentro' ? -b : b), k, forma === 'fora', cfg);
}

function potFrac(cfg) {
  const k = cfg.basico ? escolhe([2, 2, 3]) : escolhe([2, 2, 3, 3, 4]);
  const max = { 2: cfg.basico ? 6 : 10, 3: cfg.basico ? 3 : 5, 4: 3 }[k];
  return tenta(() => {
    const [n, d] = [inteiro(1, max), inteiro(2, max)];
    if (mdc(n, d) !== 1) return null;
    const s = sinal(cfg, 0.65), fora = s < 0 && moeda(0.35);
    return umaPotencia(rac(fora ? n : s * n, d), k, fora, cfg);
  });
}

const R_ORDEM = 'Primeiro o que está entre parênteses; depois potências, multiplicações e divisões, e por último somas e subtrações.';
function exprInt(cfg) {
  return tenta(() => {
    const z = (max, p) => I(inteiroCom(2, max, p));
    const s = () => (moeda() ? 1 : -1);
    const modelos = cfg.basico ? [
      () => S([1, z(10)], [s(), P([null, z(6)], ['*', z(6)])]),
      () => P([null, G(S([1, z(9)], [s(), z(9, 0.3)]))], ['*', z(6)]),
      () => S([1, z(12)], [s(), P([null, I(inteiroCom(2, 7) * 6)], ['/', I(inteiroCom(2, 6))])]),
      () => S([1, P([null, z(6)], ['*', z(6)])], [s(), z(12, 0.3)]),
      () => S([1, z(12)], [-1, G(S([1, z(9)], [s(), z(9, 0.3)]))]),
    ] : [
      () => S([1, P([null, z(6)], ['*', G(S([1, z(9)], [-1, W(z(4), 2)]), '[]')])], [1, P([null, I(inteiroCom(2, 9) * 6)], ['/', I(inteiroCom(2, 6))])]),
      () => S([1, W(G(S([1, z(9)], [s(), z(9, 0.3)])), 2)], [s(), P([null, z(9)], ['*', z(6)])]),
      () => S([1, z(15)], [-1, G(S([1, z(12)], [-1, G(S([1, z(9)], [s(), z(9, 0.3)]))]), '[]')]),
      () => S([1, P([null, I(inteiroCom(2, 9) * 6)], ['/', I(inteiroCom(2, 6))])], [s(), P([null, z(6)], ['*', G(S([1, z(9)], [s(), z(9, 0.3)]))])]),
      () => S([1, W(z(5), 3)], [s(), P([null, I(inteiroCom(2, 12) * 4)], ['/', W(I(-2), 2)])]),
      () => P([null, G(S([1, W(z(6), 2)], [s(), P([null, z(6)], ['*', z(6)])]), '[]')], ['/', z(6)]),
    ];
    const e = escolhe(modelos)();
    if (!existe(e, (x) => x.t === 'n' && x.n < 0) || !cabe(e, { max: cfg.basico ? 60 : 150, soInt: true })) return null;
    return conta(e, cfg, [R_ORDEM]);
  });
}

function exprFrac(cfg) {
  return tenta(() => {
    const dens = cfg.basico ? [2, 3, 4, 5, 6] : DENS.basico;
    const f = (p = 0.4) => N(comSinal(fr(dens, !cfg.basico), sinal(cfg, p)));
    const z = () => I(inteiro(2, 6));
    const s = () => (moeda() ? 1 : -1);
    const modelos = [
      () => S([1, f()], [s(), P([null, f(0)], ['*', f()])]),
      () => P([null, G(S([1, f()], [s(), f(0.2)]))], ['*', f()]),
      () => S([1, P([null, f()], ['*', z()])], [s(), f(0.2)]),
      ...(cfg.basico ? [] : [
        () => P([null, G(S([1, f()], [s(), f(0.2)]))], ['/', f()]),
        () => S([1, P([null, f()], ['/', f()])], [s(), f(0.2)]),
        () => S([1, W(f(), 2)], [s(), P([null, f(0)], ['*', f()])]),
        () => S([1, I(1)], [-1, P([null, f(0)], ['*', G(S([1, f(0.2)], [s(), f(0.2)]))])]),
      ]),
    ];
    const e = escolhe(modelos)();
    let positivo = true;
    try { valor(e, (r) => { if (r.n <= 0) positivo = false; }); } catch { return null; }
    if ((!cfg.neg && !positivo) || valor(e).n === 0 || !cabe(e, { max: 90, den: cfg.basico ? 30 : 60 })) return null;
    return conta(e, cfg, [R_ORDEM]);
  });
}

/* ==========================================================================
   5) RETA E ORDEM
   ========================================================================== */
const sgnDe = (a, b) => (rIgual(a, b) ? '=' : rVal(a) < rVal(b) ? '&lt;' : '&gt;');

/** "2/3 = 8/12", ou só "8/12" quando o denominador já é d. */
const comDen = (r, d) => (r.d === d ? num(r) : `${num(r)} = ${bruto(r.n * (d / r.d), d)}`);

/** Racionais diferentes, para comparar ou ordenar. */
function variados(q, num_, cfg) {
  if (num_ === 'int') {
    const max = cfg.basico ? 12 : 40, s = new Set();
    while (s.size < q) s.add(inteiroCom(0, max, 0.6) || 0);
    return [...s].map((n) => rac(n));
  }
  return tenta(() => {
    const dens = cfg.basico ? [2, 3, 4, 6] : [2, 3, 4, 5, 6, 8, 10, 12];
    const l = Array.from({ length: q }, () => comSinal(fr(dens), sinal(cfg, 0.5)));
    const d = l.reduce((t, r) => mmc(t, r.d), 1);
    return new Set(l.map(rVal)).size === q && d <= (cfg.basico ? 24 : 60) ? l : null;
  });
}

function comparar(num_, cfg) {
  const pares = [];
  const quantos = num_ === 'int' ? 3 : 2;
  while (pares.length < quantos) {
    const [a, b] = variados(2, num_, cfg);
    let par = [num(a), num(b), a, b];
    if (moeda(0.2)) {
      if (num_ === 'frac') { const k = inteiro(2, 4); par = [num(a), bruto(a.n * k, a.d * k), a, a]; }
      else if (!cfg.basico && a.n) par = [`|${num(rNeg(modulo(a)))}|`, num(modulo(a)), modulo(a), modulo(a)];
      if (moeda()) par = [par[1], par[0], par[3], par[2]];
    }
    if (!pares.some((p) => p.includes(par[0]) && p.includes(par[1]))) pares.push(par);
  }
  const SEP = '&nbsp;&nbsp;&nbsp;&nbsp; ';      // o espaço que quebra a linha vem por último
  const pronto = pares.map(([x, y, a, b]) => junto(`${x} ${sgnDe(a, b)} ${y}`)).join(SEP);
  const passos = num_ === 'int'
    ? lembra(cfg, 'Na reta, o maior é o que está mais à direita. Entre dois negativos, é maior o de menor módulo.')
    : pares.filter(([, , a, b]) => rIgual(a, b) || a.d !== b.d).map(([x, y, a, b]) => {
      if (rIgual(a, b)) return mat(`${x === num(a) ? y : x} = ${num(a)}`);
      return mat(`${comDen(a, mmc(a.d, b.d))} &nbsp;e&nbsp; ${comDen(b, mmc(a.d, b.d))}`);
    });
  if (num_ === 'frac') passos.unshift(...lembra(cfg, 'Com o mesmo denominador, basta comparar os numeradores.'));
  return questao(`${ordem('Complete com &lt;, &gt; ou =:')}${pares.map(([x, y]) => junto(`${x} ${CAIXA} ${y}`)).join(SEP)}`, pronto, passos);
}

function ordenar(num_, cfg) {
  const l = variados(num_ === 'int' ? (cfg.basico ? 4 : 6) : (cfg.basico ? 3 : 4), num_, cfg);
  if (!l) return null;
  const cresce = moeda(0.65);
  const certo = [...l].sort((a, b) => (cresce ? 1 : -1) * (rVal(a) - rVal(b)));
  if (certo.every((r, i) => r === l[i])) return null;
  const d = l.reduce((t, r) => mmc(t, r.d), 1);
  const passos = num_ === 'int'
    ? lembra(cfg, 'Entre os negativos, quanto maior o módulo, menor é o número.')
    : [...lembra(cfg, `Escreva todas com o mesmo denominador, ${d}, e compare os numeradores.`),
      mat(l.map((r) => comDen(r, d)).join(' &nbsp;&nbsp; '))];
  return questao(`${ordem(`Escreva em ordem ${cresce ? 'crescente' : 'decrescente'}:`)}${l.map(num).join(',&nbsp; ')}`,
    certo.map(num).join(cresce ? ' &lt; ' : ' &gt; '), passos);
}

const ordemDe = (num_) => (cfg) => tenta(() => (moeda() ? comparar(num_, cfg) : ordenar(num_, cfg)));

/** A reta em SVG: tracinhos de i0 a i1, cada um valendo `u`. */
function desenhaReta({ i0, i1, u, rotulos, pontos }) {
  const L = 300, x = (i) => (14 + ((i - i0) * 264) / (i1 - i0)).toFixed(1).replace(/\.0$/, '');
  const txt = (r) => (r.n < 0 ? MENOS : '') + Math.abs(r.n);
  const s = [`<line x1="4" y1="26" x2="292" y2="26" stroke="#1a1a1a" stroke-width="1.2"/><path d="M296 26l-7 -3.4v6.8z" fill="#1a1a1a"/>`];
  for (let i = i0; i <= i1; i++) {
    const forte = rotulos.includes(i), h = forte ? 6 : 4;
    s.push(`<line class="t" x1="${x(i)}" y1="${26 - h}" x2="${x(i)}" y2="${26 + h}" stroke="#1a1a1a" stroke-width="${forte ? 1.3 : 0.9}"/>`);
    if (forte) s.push(`<text class="v" x="${x(i)}" y="44" text-anchor="middle" font-size="13" fill="#1a1a1a">${txt(rMul(rac(i), u))}</text>`);
  }
  for (const [letra, i] of pontos) {
    s.push(`<circle cx="${x(i)}" cy="26" r="3.6" fill="#1B4F4F"/><text class="p" x="${x(i)}" y="13" text-anchor="middle" font-size="13" font-weight="700" fill="#1B4F4F">${letra}</text>`);
  }
  return `<svg class="reta-num" viewBox="0 0 ${L} 48" role="img" aria-label="Reta numérica">${s.join('')}</svg>`;
}

const LETRAS = ['A', 'B', 'C'];
const retaDe = (num_) => (cfg) => tenta(() => {
  let i0, i1, u, rotulos, regra;
  if (num_ === 'int') {
    const p = cfg.basico ? escolhe([1, 1, 2]) : escolhe([2, 3, 5, 10, 20, 25]);
    const esq = inteiro(4, 8);
    u = rac(p); i0 = -esq; i1 = 12 - esq;
    // sempre o zero e mais uma marca, longe o bastante para o aluno ter de contar
    rotulos = [0, cfg.basico ? 1 : escolhe([2, 3, 4].filter((i) => i <= i1))];
    regra = `Cada tracinho vale ${p}.`;
    if (!cfg.basico) regra = `De 0 a ${rotulos[1] * p} há ${rotulos[1]} espaços iguais: cada um vale ${p}.`;
  } else {
    const d = escolhe(cfg.basico ? [2, 3, 4] : [3, 4, 5, 6, 8]);
    const total = d <= 3 ? 4 : d <= 5 ? 3 : 2;
    const esq = cfg.neg ? inteiro(1, total - 1) : 0;
    u = rac(1, d); i0 = -esq * d; i1 = (total - esq) * d;
    rotulos = Array.from({ length: total + 1 }, (_, i) => i0 + i * d);
    regra = `De um inteiro ao outro há ${d} partes iguais: cada uma vale ${num(u)}.`;
  }
  const livres = [];
  for (let i = i0; i <= i1; i++) if (!rotulos.includes(i)) livres.push(i);
  const is = embaralha(livres).slice(0, 3);
  if (is.length < 3) return null;
  const temNeg = num_ === 'int' || cfg.neg;
  if (temNeg && !is.some((i) => i < 0)) return null;
  is.sort((a, b) => a - b);
  if (is.some((i, k) => k && i - is[k - 1] < (i1 - i0) / 22)) return null;
  const v = is.map((i) => rMul(rac(i), u));
  const base = { i0, i1, u, rotulos }, passos = [nota(regra)];
  const nomes = lista(LETRAS.map((l, k) => junto(`${l} = ${num(v[k])}`)));
  if (moeda(0.6)) {
    return questao(`${ordem('Que números os pontos A, B e C representam?')}${desenhaReta({ ...base, pontos: LETRAS.map((l, k) => [l, is[k]]) })}`, nomes, passos);
  }
  const troca = embaralha([0, 1, 2]);
  const pontos = LETRAS.map((l, k) => [l, is[troca[k]]]);
  const pede = lista(LETRAS.map((l, k) => junto(`${l} = ${num(v[troca[k]])}`)));
  return questao(`${ordem('Marque na reta:')}${pede}.${desenhaReta({ ...base, pontos: [] })}`, desenhaReta({ ...base, pontos }), passos);
});

const moduloDe = (num_) => (cfg) => tenta(() => {
  const max = cfg.basico ? 10 : 40;
  const s1 = num_ === 'int' ? (moeda(0.6) ? -1 : 1) : sinal(cfg, 0.6), s2 = num_ === 'int' ? (moeda() ? -1 : 1) : sinal(cfg, 0.5);
  const [a, b] = num_ === 'int' ? [rac(s1 * inteiro(2, max)), rac(s2 * inteiro(2, max))]
    : [comSinal(fr(densDe(cfg)), s1), comSinal(fr(densDe(cfg)), s2)];
  if (rIgual(modulo(a), modulo(b)) || mmc(a.d, b.d) > 60) return null;
  const forma = escolhe(cfg.basico ? ['oposto', 'conta', 'dist'] : ['oposto', 'conta', 'conta', 'dist', 'dist', 'longe']);
  if (forma === 'oposto') {
    return questao(`${ordem('Escreva o oposto e o módulo de')}${num(a)}.`, `Oposto: ${num(rNeg(a))}. Módulo: ${num(modulo(a))}.`,
      lembra(cfg, 'O oposto fica do outro lado do zero, à mesma distância. O módulo é essa distância, e nunca é negativo.'));
  }
  if (forma === 'conta') {
    const s = moeda() ? 1 : -1, e = S([1, N(modulo(a))], [s, N(modulo(b))]);
    if (a.n > 0 && b.n > 0) return null;
    const r = num(valor(e)), l = linhas(e);
    return questao(`${cerca(num(a), '||')} ${s < 0 ? MENOS : '+'} ${cerca(num(b), '||')}`, r,
      [...lembra(cfg, 'Primeiro tire cada número do módulo; depois faça a conta.'), mat(`= ${escreve(e)}`), ...l.slice(0, -1).map((x) => mat(`= ${x}`))], `= ${r}`);
  }
  if (forma === 'dist') {
    if (num_ === 'int' && a.n > 0 && b.n > 0) return null;
    const [p, q] = rVal(a) < rVal(b) ? [a, b] : [b, a];
    const e = S([1, N(q)], [-1, N(p)]), l = linhas(e);
    return questao(`${ordem('Na reta numérica, qual é a distância entre')}${num(a)} e ${num(b)}?`, num(valor(e)),
      [...lembra(cfg, 'A distância é o maior menos o menor.'), mat(escreve(e)), ...l.slice(0, -1).map((x) => mat(`= ${x}`))], `= ${num(valor(e))}`);
  }
  const d = modulo(b), [x, y] = [rSub(a, d), rSoma(a, d)];
  if (num_ === 'frac' && !cfg.neg && x.n <= 0) return null;
  const partes = num_ === 'int' ? `a ${num(d)} unidades` : `à distância ${num(d)}`;
  return questao(`${ordem(`Que números estão ${partes} de`)}${num(a)}${ordem(' na reta?')}`, `${num(x)} e ${num(y)}`, [
    ...lembra(cfg, 'Há um de cada lado: ande a distância para a esquerda e para a direita.'),
    mat(`${num(a)} ${MENOS} ${num(d)} = ${num(x)} &nbsp;&nbsp;e&nbsp;&nbsp; ${num(a)} + ${num(d)} = ${num(y)}`),
  ]);
});

/* ==========================================================================
   6) SÓ FRAÇÕES
   ========================================================================== */
function equivalentes(cfg) {
  return tenta(() => {
    const f = fr(densDe(cfg)), k = inteiro(2, cfg.basico ? 6 : 12), s = sinal(cfg, 0.25);
    if (f.d * k > (cfg.basico ? 40 : 144) || f.n * k > 144) return null;
    if (moeda(0.55)) {
      const g = `${f.n * k} ÷ ${k}`, h = `${f.d * k} ÷ ${k}`;
      return questao(`${ordem('Simplifique até a forma irredutível:')}${bruto(s * f.n * k, f.d * k)}`, num(comSinal(f, s)), [
        ...lembra(cfg, `O maior número que divide ${f.n * k} e ${f.d * k} é ${k}. Também dá para simplificar aos poucos.`),
        mat(`= ${s < 0 ? junto(MENOS + htmlFrac(g, h)) : htmlFrac(g, h)}`),
      ], `= ${num(comSinal(f, s))}`);
    }
    const cima = moeda(), volta = !cfg.basico && moeda(0.4);
    const grande = [f.n * k, f.d * k], pequena = [f.n, f.d];
    const [cheia, furada] = volta ? [grande, pequena] : [pequena, grande];
    const falta = furada[cima ? 0 : 1], de = cheia[cima ? 1 : 0], para = furada[cima ? 1 : 0], op = volta ? '÷' : '·';
    return questao(`${ordem('Complete a igualdade:')}${junto(`${htmlFrac(cheia[0], cheia[1])} = ${htmlFrac(cima ? CAIXA : furada[0], cima ? furada[1] : CAIXA)}`)}`,
      String(falta), [
        ...lembra(cfg, `${volta ? 'Divida' : 'Multiplique'} em cima e embaixo pelo mesmo número. De ${de} para ${para}, ele é ${k}.`),
        mat(`${cheia[cima ? 0 : 1]} ${op} ${k} = ${falta}`),
      ]);
  });
}

/** Decimal exato, com vírgula: 7/4 → 1,75. */
function decimal(r) {
  let c = 0, n = Math.abs(r.n) * 1, d = r.d;
  while (n % d) { n *= 10; c++; }
  const t = String(n / d).padStart(c + 1, '0');
  return (r.n < 0 ? MENOS : '') + (c ? `${t.slice(0, -c)},${t.slice(-c)}` : t);
}
function converter(cfg) {
  return tenta(() => {
    const forma = escolhe(['misto', 'impropria', 'dec', 'frac']);
    if (forma === 'misto' || forma === 'impropria') {
      const d = escolhe(cfg.basico ? [2, 3, 4, 5] : DENS.padrao), q = inteiro(1, cfg.basico ? 4 : 9), n = inteiro(1, d - 1);
      if (mdc(n, d) !== 1) return null;
      const f = rac(q * d + n, d);
      if (forma === 'misto') {
        return questao(`${ordem('Escreva como número misto:')}${num(f)}`, misto(f), [
          ...lembra(cfg, 'Divida o numerador pelo denominador: o quociente é a parte inteira, e o resto fica no numerador.'),
          mat(`${f.n} = ${q} · ${d} + ${n}`)]);
      }
      return questao(`${ordem('Escreva em uma fração só:')}${misto(f)}`, num(f), [
        ...lembra(cfg, 'A parte inteira também vira fração, com o mesmo denominador.'),
        mat(`${q} + ${htmlFrac(n, d)} = ${htmlFrac(`${q}·${d} + ${n}`, d)}`)]);
    }
    const f = comSinal(fr(cfg.basico ? [2, 4, 5, 10] : [4, 5, 8, 20, 25, 40, 50]), sinal(cfg, 0.3));
    let pot = 10;
    while (pot % f.d) pot *= 10;
    const k = pot / f.d, cheia = bruto(f.n * k, pot);
    if (forma === 'dec') {
      return questao(`${ordem('Escreva na forma decimal:')}${num(f)}`, decimal(f), [
        ...lembra(cfg, `Procure a fração igual com denominador 10, 100 ou 1.000, ou divida ${Math.abs(f.n)} por ${f.d}.`),
        ...(k > 1 ? [mat(`${num(f)} = ${cheia}`)] : [])]);
    }
    return questao(`${ordem('Escreva como fração irredutível:')}${decimal(f)}`, num(f), [
      ...lembra(cfg, `O número de casas decimais diz quantos zeros vão no denominador. Aqui, ${String(pot).length - 1}.`),
      ...(k > 1 ? [mat(`${decimal(f)} = ${cheia}`)] : [])]);
  });
}

function parteDe(cfg) {
  return tenta(() => {
    const f = fr(densDe(cfg), false), k = inteiro(2, cfg.basico ? 10 : 25), todo = f.d * k, parte = f.n * k;
    if (todo > (cfg.basico ? 60 : 240)) return null;
    const forma = escolhe(cfg.basico ? ['parte', 'parte', 'qual'] : ['parte', 'todo', 'qual']);
    if (forma === 'parte') {
      return questao(`${ordem('Calcule')}${num(f)} de ${todo}.`, String(parte), [
        ...lembra(cfg, `Divida ${todo} em ${f.d} partes iguais e tome ${f.n}.`), mat(`${todo} ÷ ${f.d} = ${k}`), ...(f.n === 1 ? [] : [mat(`${f.n} · ${k} = ${parte}`)])]);
    }
    if (forma === 'todo') {
      return questao(`${num(f)}${ordem(' de um número é')}${parte}. ${ordem('Qual é esse número?')}`, String(todo), [
        ...lembra(cfg, f.n === 1 ? `Uma das ${f.d} partes iguais vale ${parte}.` : `${f.n} partes valem ${parte}: ache quanto vale uma e depois junte as ${f.d}.`),
        ...(f.n === 1 ? [] : [mat(`${parte} ÷ ${f.n} = ${k}`)]), mat(`${f.d} · ${k} = ${todo}`)]);
    }
    return questao(`${ordem('Que fração de')}${todo}${ordem(' é')}${parte}?`, num(f), [
      ...lembra(cfg, 'A parte vai no numerador, e o todo, no denominador. Depois, simplifique.'), mat(bruto(parte, todo))]);
  });
}

/* ==========================================================================
   7) PENSAR SOBRE A CONTA
   ========================================================================== */
const lacunaDe = (num_) => (cfg) => tenta(() => {
  const forma = escolhe(['+', '-', 'x-', '*', '/']);
  const multiplica = forma === '*' || forma === '/';
  let a, x;
  if (num_ === 'int') {
    const max = multiplica ? (cfg.basico ? 9 : 12) : (cfg.basico ? 10 : 30);
    [a, x] = [rac(inteiroCom(2, max)), rac(inteiroCom(2, max))];
    if (a.n > 0 && x.n > 0) return null;
  } else {
    const dens = cfg.basico ? [2, 3, 4, 6] : densDe(cfg);
    [a, x] = [comSinal(fr(dens, !cfg.basico), sinal(cfg, 0.4)), comSinal(fr(dens, !cfg.basico), sinal(cfg, 0.4))];
  }
  /* c é o resultado que aparece; `volta` é a conta que descobre a lacuna. */
  const [c, volta, regra] = {
    '+': () => { const v = rSoma(a, x); return [v, S([1, N(v)], [-1, N(a)]), 'Desfaça a soma com uma subtração.']; },
    '-': () => { const v = rSub(a, x); return [v, S([1, N(a)], [-1, N(v)]), 'O número que se tirou é o de antes menos o que sobrou.']; },
    'x-': () => { const v = rSub(x, a); return [v, S([1, N(v)], [1, N(a)]), 'Desfaça a subtração com uma soma.']; },
    '*': () => { const v = rMul(a, x); return [v, P([null, N(v)], ['/', N(a)]), 'Desfaça a multiplicação com uma divisão.']; },
    '/': () => { const v = rDiv(x, a); return [v, P([null, N(v)], ['*', N(a)]), 'Desfaça a divisão com uma multiplicação.']; },
  }[forma]();
  if (num_ === 'int' && c.d !== 1) {
    // "___ ÷ a = c" com inteiros: sorteie o quociente, e a lacuna é o dividendo
    x = rMul(a, x);
    return mostra(rDiv(x, a), P([null, N(rDiv(x, a))], ['*', N(a)]), 'Desfaça a divisão com uma multiplicação.');
  }
  return mostra(c, volta, regra);

  function mostra(res, e, txt) {
    if (res.n === 0 || Math.abs(res.n) > 160 || res.d > 60 || (num_ === 'frac' && !cfg.neg && res.n < 0) || !cabe(e, { max: 400 })) return null;
    const A = N(a, false), m = (n) => escreve(n, false);
    const html = {
      '+': `${escreve(A)} + ${LACUNA} = ${num(res)}`, '-': `${escreve(A)} ${MENOS} ${LACUNA} = ${num(res)}`,
      'x-': `${LACUNA} ${MENOS} ${m(A)} = ${num(res)}`, '*': `${escreve(A)} · ${LACUNA} = ${num(res)}`,
      '/': `${LACUNA} ÷ ${m(A)} = ${num(res)}`,
    }[forma];
    const l = linhas(e), r = num(valor(e));
    return questao(`${ordem('Complete:')}${html}`, r,
      [...lembra(cfg, txt), mat(escreve(e)), ...l.slice(0, -1).map((y) => mat(`= ${y}`))], `= ${r}`);
  }
});

/* Cada molde devolve [esquerda, relação, direita, valor da esquerda, por quê]; a direita é
   { n, d } como vai escrita, sem simplificar. Os falsos são os enganos de sempre, mas quem
   decide se a frase é verdadeira é a conta, não o molde. */
const VF_INT = [
  (max) => {
    const [a, b] = [inteiro(2, max), inteiro(2, max)];
    return a !== b && [num(rac(-a)), moeda() ? '&gt;' : '&lt;', rac(-b), rac(-a), 'Entre dois negativos, é maior o de menor módulo.'];
  },
  () => {
    const a = inteiro(2, 12), v = a * a;
    return [`(${num(rac(-a))})<sup>2</sup>`, '=', rac(moeda() ? v : -v), rac(v), 'O sinal está dentro dos parênteses: negativo vezes negativo dá positivo.'];
  },
  () => {
    const a = inteiro(2, 12), v = a * a;
    return [`${MENOS}${a}<sup>2</sup>`, '=', rac(moeda(0.4) ? -v : v), rac(-v), `Sem parênteses, o expoente é só do ${a}.`];
  },
  (max) => {
    const [a, b] = [inteiroCom(2, max, 0.4), inteiro(2, max)];
    return [`${num(rac(a))} ${MENOS} (${num(rac(-b))})`, '=', rac(moeda() ? a + b : a - b), rac(a + b), 'Subtrair um negativo é somar o oposto dele.'];
  },
  () => {
    const [a, b, s] = [inteiro(2, 9), inteiro(2, 9), moeda() ? 1 : -1];
    return [`(${num(rac(-a))}) · ${s < 0 ? `(${num(rac(-b))})` : b}`, '=', rac(moeda() ? a * b : -a * b), rac(-s * a * b), s < 0 ? R_MULT.iguais : R_MULT.difer];
  },
  (max) => {
    const [a, b] = [inteiro(2, max), inteiro(2, max)];
    return [`${num(rac(-a))} ${MENOS} ${b}`, '=', rac(moeda() ? -a - b : a + b), rac(-a - b), '“Menos com menos dá mais” vale para multiplicar. Aqui, dois negativos se somam.'];
  },
  (max) => {
    const a = inteiro(2, max);
    return [`|${num(rac(-a))}|`, '=', rac(moeda() ? a : -a), rac(a), 'O módulo é uma distância: nunca é negativo.'];
  },
];
const VF_FRAC = [
  () => {
    const [f, g] = [fr(DENS.basico, false), fr(DENS.basico, false)], v = rSoma(f, g);
    return f.d !== g.d && mmc(f.d, g.d) <= 40 && [`${num(f)} + ${num(g)}`, '=', moeda() ? v : { n: f.n + g.n, d: f.d + g.d }, v,
      'Não se somam os denominadores: é preciso escrever as duas com o mesmo.'];
  },
  () => {
    const n = inteiro(1, 5), [b, c] = embaralha([2, 3, 4, 5, 6, 7, 8, 9]);
    return mdc(n, b) === 1 && mdc(n, c) === 1 && n < Math.min(b, c) && [htmlFrac(n, b), moeda() ? '&gt;' : '&lt;', rac(n, c), rac(n, b),
      'Com o mesmo numerador, é maior a de menor denominador: o inteiro foi dividido em menos partes, e cada uma é maior.'];
  },
  () => {
    const f = fr([2, 3, 4, 5, 6, 7], false), v = potencia(f, 2);
    return f.n > 1 && [junto(`${cerca(num(f))}<sup>2</sup>`), '=', moeda() ? v : { n: v.n, d: f.d }, v, 'O expoente vale para o numerador e para o denominador.'];
  },
  () => {
    const [f, g] = [fr([2, 3, 4, 5], false), fr([2, 3, 4, 5], false)];
    return !rIgual(f, g) && [`${num(f)} ÷ ${num(g)}`, '=', moeda() ? rDiv(f, g) : rMul(f, g), rDiv(f, g), R_MULT.div];
  },
  () => {
    const f = fr([3, 4, 5, 6, 7, 8], false), k = inteiro(2, 5);
    return moeda() ? [num(f), '=', { n: f.n * k, d: f.d * k }, f, 'Multiplicar em cima e embaixo pelo mesmo número não muda a fração.']
      : [num(f), '=', { n: f.n + k, d: f.d + k }, f, 'Somar o mesmo número em cima e embaixo muda a fração.'];
  },
  () => {
    const f = fr([3, 4, 5, 7, 8, 9], false), k = inteiro(2, 6), v = rac(k * f.n, f.d);
    return [`${k} · ${num(f)}`, '=', moeda() ? v : { n: k * f.n, d: k * f.d }, v, `O ${k} multiplica só o numerador.`];
  },
];

const vfDe = (num_) => (cfg) => tenta(() => {
  const m = escolhe(num_ === 'int' ? VF_INT : VF_FRAC)(cfg.basico ? 10 : 25);
  if (!m) return null;
  const [esq, rel, dir, a, porque] = m, b = rac(dir.n, dir.d);
  const certa = sgnDe(a, b), escrita = bruto(dir.n, dir.d);
  const html = `${ordem('Verdadeiro ou falso?')}${esq} ${rel} ${escrita}`;
  const correto = rel !== '=' ? `${esq} ${certa} ${escrita}` : esq === num(a) ? `${esq} ≠ ${escrita}` : `${esq} = ${num(a)}`;
  return questao(html, certa === rel ? 'Verdadeira' : `Falsa. O certo é ${junto(correto)}`, lembra(cfg, porque));
});

/* ==========================================================================
   8) PROBLEMAS
   Cada molde devolve { texto, passos: [html], resposta }. Molde novo vai no fim
   da lista; um a mais muda o sorteio, então só antes de divulgar listas dele.
   ========================================================================== */
const graus = (n) => `${junto(`${num(rac(n))} °C`)}`;
const reais = (n) => junto(`${n < 0 ? MENOS : ''}R$ ${milhar(Math.abs(n))},00`);
const igual = (e) => `${escreve(e)} = ${num(valor(e))}`;
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;

const PROB_INT = [
  (b) => { // temperatura ao longo do dia
    const [a, s, d] = [-inteiro(1, b ? 5 : 12), inteiro(4, b ? 10 : 18), inteiro(3, b ? 10 : 18)];
    const e = S([1, I(a)], [1, I(s)], [-1, I(d)]);
    return { texto: `Às 6 horas, um termômetro marcava ${graus(a)}. Até o meio-dia, a temperatura subiu ${graus(s)} e, à noite, caiu ${graus(d)}. Quanto o termômetro marcava no fim?`, passos: [igual(e)], resposta: graus(valor(e).n) };
  },
  (b) => { // saldo da conta
    const [s, c, k, d] = [10 * inteiro(3, b ? 9 : 25), 5 * inteiro(4, b ? 12 : 30), inteiro(2, b ? 2 : 4), 10 * inteiro(2, 9)];
    const e = S([1, I(s)], [-1, P([null, I(k)], ['*', I(c)])], [1, I(d)]), r = valor(e).n;
    if (r === 0 || r > 60 || s <= c) return null;
    return { texto: `Uma conta tinha ${reais(s)}. Saíram dela ${k} pagamentos de ${reais(c)} cada e, depois, entrou um depósito de ${reais(d)}. Qual é o saldo agora?`, passos: [`${s} ${MENOS} ${k}·${c} + ${d} = ${s} ${MENOS} ${k * c} + ${d} = ${num(rac(r))}`], resposta: reais(r) };
  },
  () => { // elevador
    const [a, d, s] = [inteiro(1, 9), inteiro(3, 12), inteiro(1, 5)], e = S([1, I(a)], [-1, I(d)], [1, I(s)]), r = valor(e).n;
    if (a - d < -5 || a - d >= 0 || r === 0) return null;
    return { texto: `Num prédio, o térreo é o andar 0 e os subsolos têm números negativos. Um elevador sai do andar ${a}, desce ${plural(d, 'andar', 'andares')} e sobe ${s}. Em que andar ele para?`, passos: [igual(e)], resposta: `Andar ${num(rac(r))}` };
  },
  (b) => { // saldo de gols
    const m = () => inteiro(5, b ? 15 : 35), [a, c, x, y] = [m(), m(), m(), m()];
    if (a - c >= -1 || x - y <= 1) return null;
    const e = S([1, I(x - y)], [-1, I(a - c)]);
    return { texto: `Num campeonato, o time azul marcou ${a} gols e sofreu ${c}; o time verde marcou ${x} e sofreu ${y}. Quantos gols de saldo o verde tem a mais que o azul?`, passos: [`Azul: ${a} ${MENOS} ${c} = ${num(rac(a - c))} &nbsp;&nbsp; Verde: ${x} ${MENOS} ${y} = ${x - y}`, `${escreve(e)} = ${x - y} + ${c - a} = ${valor(e).n}`], resposta: `${valor(e).n} gols` };
  },
  (b) => { // robô submarino
    const [v, t, f] = [inteiro(2, b ? 5 : 9), inteiro(3, b ? 6 : 12), inteiro(2, b ? 10 : 40)], p = v * t + f;
    return { texto: `Um robô submarino está ${p} metros abaixo do nível do mar, que é a altitude zero, e sobe ${v} metros por minuto. Em que altitude ele estará depois de ${t} minutos?`, passos: [`${MENOS}${p} + ${t}·${v} = ${MENOS}${p} + ${t * v} = ${num(rac(-f))}`], resposta: junto(`${num(rac(-f))} m`) };
  },
  (b) => { // jogo de perguntas
    const [g, p, a, r] = [inteiro(3, b ? 5 : 10), inteiro(2, 5), inteiro(3, b ? 8 : 15), inteiro(3, b ? 8 : 15)], t = a * g - r * p;
    if (t === 0 || Math.abs(t) > 90) return null;
    return { texto: `Num jogo de perguntas, cada acerto vale ${g} pontos e cada erro vale ${MENOS}${p}. Quantos pontos faz quem acerta ${a} perguntas e erra ${r}?`, passos: [`${a}·${g} + ${r}·(${MENOS}${p}) = ${a * g} ${MENOS} ${r * p} = ${num(rac(t))}`], resposta: `${num(rac(t))} ${Math.abs(t) === 1 ? 'ponto' : 'pontos'}` };
  },
  (b) => { // câmara fria
    const [v, t, a] = [inteiro(2, b ? 4 : 6), inteiro(3, b ? 6 : 9), inteiro(-4, 8)], f = a - v * t;
    if (a === 0 || f > -5 || f < -40) return null;
    return { texto: `Uma câmara fria está a ${graus(a)}, e a temperatura dela baixa ${graus(v)} por hora. Em quantas horas chega a ${graus(f)}?`, passos: [`${num(rac(f))} ${MENOS} ${a < 0 ? `(${num(rac(a))})` : a} = ${num(rac(f - a))}`, `${num(rac(f - a))} ÷ (${MENOS}${v}) = ${t}`], resposta: `${t} horas` };
  },
  (b) => { // variação de temperatura
    const [a, m] = [-inteiro(2, b ? 8 : 19), inteiro(3, b ? 10 : 24)], e = S([1, I(m)], [-1, I(a)]);
    return { texto: `Num dia de inverno, a temperatura mínima foi de ${graus(a)}, e a máxima, de ${graus(m)}. De quantos graus foi a variação?`, passos: [`${escreve(e)} = ${m} + ${-a} = ${m - a}`], resposta: graus(m - a) };
  },
];

const somaDe = (l) => l.reduce(rSoma, rac(0));
const PROB_FRAC = [
  (b) => { // leitura
    const ds = b ? [2, 3, 4, 6, 8] : [3, 4, 5, 6, 8, 9, 10], [f, g] = [fr(ds, false), fr(ds, false)], s = rSoma(f, g), r = rSub(rac(1), s);
    if (r.n <= 0 || mmc(f.d, g.d) > 60 || rIgual(f, g)) return null;
    return { texto: `Caio leu ${num(f)} de um livro no sábado e ${num(g)} no domingo. Que fração do livro ainda falta ler?`, passos: [`${num(f)} + ${num(g)} = ${num(s)}`, `1 ${MENOS} ${num(s)} = ${num(r)}`], resposta: `${num(r)} do livro` };
  },
  (b) => { // reservatório
    const f = fr(b ? [2, 3, 4, 5] : [3, 4, 5, 6, 8, 10], false), t = f.d * 10 * inteiro(3, b ? 15 : 30), r = rSub(rac(1), f);
    if (t > 1500) return null;
    return { texto: `Um reservatório de ${milhar(t)} litros está com ${num(f)} da capacidade. Quantos litros faltam para encher?`, passos: [`1 ${MENOS} ${num(f)} = ${num(r)}`, `${num(r)} de ${milhar(t)} = ${r.n} · ${t / r.d} = ${milhar((t / r.d) * r.n)}`], resposta: `${milhar((t / r.d) * r.n)} litros` };
  },
  () => { // receita
    const f = fr([2, 3, 4], false), k = inteiro(3, 10), r = rMul(rac(k), f);
    return { texto: `Uma receita leva ${num(f)} de xícara de açúcar. Quantas xícaras de açúcar são necessárias para ${k} receitas?`, passos: [r.d === 1 || r.n < r.d ? `${k} · ${num(f)} = ${num(r)}` : `${k} · ${num(f)} = ${num(r)} = ${misto(r)}`], resposta: `${num(r)}${r.n === 1 && r.d > 1 ? ' xícara' : r.n < 2 * r.d ? ' xícara' : ' xícaras'}` };
  },
  (b) => { // fita em pedaços
    const f = fr(b ? [2, 3, 4] : [3, 4, 5, 8], false), t = f.n * inteiro(1, b ? 5 : 6), k = rDiv(rac(t), f).n;
    if (t < 2 || k > 40) return null;
    return { texto: `Uma fita de ${t} metros vai ser cortada em pedaços de ${num(f)} de metro. Quantos pedaços dá para cortar?`, passos: [`${t} ÷ ${num(f)} = ${t} · ${num(rac(f.d, f.n))} = ${k}`], resposta: `${k} pedaços` };
  },
  (b) => { // fração de fração
    const ds = b ? [2, 3, 4] : [2, 3, 4, 5, 6], [f, g] = [fr(ds, false), fr(ds, false)], r = rMul(f, g);
    return { texto: `Numa turma, ${num(f)} dos alunos praticam algum esporte, e ${num(g)} deles jogam vôlei. Que fração da turma joga vôlei?`, passos: [`${num(g)} de ${num(f)} = ${num(g)} · ${num(f)} = ${num(r)}`], resposta: `${num(r)} da turma` };
  },
  (b) => { // quanto tinha
    const f = fr(b ? [2, 3, 4, 5] : [3, 4, 5, 6, 7, 8], false), t = f.d * inteiro(b ? 5 : 8, b ? 20 : 40), r = rSub(rac(1), f), resto = (t / r.d) * r.n;
    return { texto: `Lia gastou ${num(f)} do dinheiro que tinha e ficou com ${reais(resto)}. Quanto dinheiro Lia tinha no começo?`, passos: [`1 ${MENOS} ${num(f)} = ${num(r)}, que valem ${reais(resto)}`, ...(r.n === 1 ? [] : [`${num(rac(1, r.d))} vale ${resto} ÷ ${r.n} = ${t / r.d}`]), `${r.d} · ${t / r.d} = ${t}`], resposta: reais(t) };
  },
  (b) => { // caminhada
    const ds = b ? [2, 4, 8] : [2, 3, 4, 5, 6, 8], [f, g] = [fr(ds), fr(ds)], r = rSoma(f, g), d = mmc(f.d, g.d);
    if (rIgual(f, g) || r.d === 1) return null;
    return { texto: `Uma pessoa caminhou ${num(f)} de quilômetro de manhã e ${num(g)} de quilômetro à tarde. Quantos quilômetros caminhou ao todo?`, passos: [f.d === g.d ? `${num(f)} + ${num(g)} = ${num(r)}` : `${num(f)} + ${num(g)} = ${bruto((f.n * d) / f.d, d)} + ${bruto((g.n * d) / g.d, d)} = ${num(r)}`], resposta: `${num(r)} km` };
  },
  (b) => { // terreno
    const ds = b ? [2, 3, 4, 6] : [3, 4, 5, 6, 8], [f, g] = [fr(ds, false), fr(ds, false)], s = somaDe([f, g]), r = rSub(rac(1), s), d = mmc(f.d, g.d);
    if (r.n <= 0 || rIgual(f, g)) return null;
    const t = d * 10 * inteiro(1, 6);
    if (t < 60 || t > 960) return null;
    return { texto: `Num terreno de ${t} m², ${num(f)} da área é horta e ${num(g)} é pomar. Quantos metros quadrados sobram?`, passos: [`Horta: ${num(f)} de ${t} = ${(t / f.d) * f.n} &nbsp;&nbsp; Pomar: ${num(g)} de ${t} = ${(t / g.d) * g.n}`, `${t} ${MENOS} ${(t / f.d) * f.n} ${MENOS} ${(t / g.d) * g.n} = ${rMul(rac(t), r).n}`], resposta: `${rMul(rac(t), r).n} m²` };
  },
];

const problemaDe = (moldes) => (cfg) => tenta(() => {
  const p = escolhe(moldes)(cfg.basico);
  return p && questao(`<span class="prob">${p.texto}</span>`, p.resposta, p.passos.map((h) => mat(h)));
});

/* ==========================================================================
   9) AS FAMÍLIAS
   `int` e `frac` são as fábricas de cada conjunto; quem não tem uma delas fica
   de fora quando só o outro conjunto está marcado.
   ========================================================================== */
export const FAMILIAS = {
  soma:   { nome: 'Somar e subtrair', int: somaInt, frac: somaFrac },
  mult:   { nome: 'Multiplicar e dividir', int: multInt, frac: multFrac },
  pot:    { nome: 'Potências', int: potInt, frac: potFrac },
  expr:   { nome: 'Expressões numéricas', int: exprInt, frac: exprFrac },
  reta:   { nome: 'Reta numérica', int: retaDe('int'), frac: retaDe('frac') },
  ordem:  { nome: 'Comparar e ordenar', int: ordemDe('int'), frac: ordemDe('frac') },
  modulo: { nome: 'Módulo, oposto e distância', int: moduloDe('int'), frac: moduloDe('frac'), pedeNeg: true },
  equiv:  { nome: 'Simplificar e completar', frac: equivalentes },
  conv:   { nome: 'Misto, decimal e fração', frac: converter },
  parte:  { nome: 'Fração de uma quantidade', frac: parteDe },
  lacuna: { nome: 'Número que falta', int: lacunaDe('int'), frac: lacunaDe('frac') },
  vf:     { nome: 'Verdadeiro ou falso', int: vfDe('int'), frac: vfDe('frac') },
  prob:   { nome: 'Problemas', int: problemaDe(PROB_INT), frac: problemaDe(PROB_FRAC) },
};

/** Os conjuntos marcados que a família sabe usar. Módulo e oposto de fração só têm graça com negativas. */
export const conjuntosDe = (k, marcados, neg) =>
  marcados.filter((c) => FAMILIAS[k][c] && !(c === 'frac' && FAMILIAS[k].pedeNeg && !neg));
