/* As contas da circunferencia-trigonometrica: ângulos, valores exatos, redução ao 1º quadrante,
   equações e inequações, e os desafios. Sem DOM: dá para testar no Node.

   Um ângulo é { u: 'g', q } (q graus, racional: o caso exato, já que π/6 são 30 graus),
   { u: 'r', q } (q radianos sem π, como 2 rad) ou { u: 'x', v } (v graus, só aproximado).
   Todo número mostrado é um "exato" como o de funcoes.js: { v, h: HTML, t: texto, ap, s }. */
import { MENOS, rac, rSoma, rSub, rMul, rDiv, rVal, rZero, htmlFrac, htmlRac, txtRac, htmlRadical, simplificaRadical } from './matematica.js';
import { dec, exPi, hh, leNumero } from './funcoes.js';

const PI = Math.PI, C180 = rac(180);
export const LIMITE = 3600;                                      // dez voltas para cada lado

/* ---------- ângulos ---------- */
export const graus = (n, d = 1) => ({ u: 'g', q: rac(n, d) });
const gr = (q) => ({ u: 'g', q });
export const gDe = (a) => (a.u === 'g' ? rVal(a.q) : a.u === 'r' ? (rVal(a.q) * 180) / PI : a.v);
export const radDe = (a) => (a.u === 'r' ? rVal(a.q) : (gDe(a) * PI) / 180);
const zero = (a) => Math.abs(gDe(a)) < 1e-12;

/** O ângulo escrito na unidade `un` ('g' ou 'r'). Em radianos, "rad" só aparece quando não há π. */
export function escreve(a, un, casas = 2) {
  if (un === 'g') {
    const v = gDe(a), exato = zero(a) || (a.u === 'g' && 100 % a.q.d === 0), t = `${dec(v, casas)}°`;
    return { v, h: t, t, ap: !exato };
  }
  if (zero(a)) return { v: 0, h: '0', t: '0' };
  if (a.u === 'g') return exPi(rDiv(a.q, C180));
  if (a.u === 'r') return { v: rVal(a.q), h: `${htmlRac(a.q)} rad`, t: `${txtRac(a.q)} rad` };
  const t = dec(radDe(a), casas);
  return { v: radDe(a), h: t, t, ap: true };
}
/** Lê 30, 30°, 30°15', 2π/3, 2pi/3 e 2 rad. Sem unidade, vale a que está na tela. */
export function leAngulo(texto, un = 'g') {
  const s = String(texto).trim().toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/º/g, '°').replace(/graus?$/, '°');
  const m = s.match(/^(-?)(\d+)°(\d{1,2})['’′]$/);
  let a = null;
  if (m) { if (+m[3] < 60) a = graus((m[1] ? -1 : 1) * (+m[2] * 60 + +m[3]), 60); }
  else if (/π|pi/.test(s)) { const q = leNumero(s.replace(/rad(ianos?)?$/, ''), true); a = q && gr(rMul(q, C180)); }
  else {
    const rd = /rad(ianos?)?$/.test(s) || (un === 'r' && !s.endsWith('°')), q = leNumero(s.replace(/rad(ianos?)?$|°$/, ''));
    a = q && (rd && !rZero(q) ? { u: 'r', q } : gr(q));
  }
  return a && Math.abs(gDe(a)) <= LIMITE ? a : null;
}
/** Texto que leAngulo entende, para a caixa de digitar e para o link. */
export function paraTexto(a, un) {
  if (a.u === 'x') return un === 'r' ? `${dec(radDe(a))} rad` : `${dec(a.v)}°`;
  if (a.u === 'r') return `${txtRac(a.q)} rad`;
  const pi = rDiv(a.q, C180), min = 60 % a.q.d === 0 ? Math.abs(a.q.n) * (60 / a.q.d) : 0;
  if (un === 'r' && pi.d <= 360) return zero(a) ? '0' : exPi(pi).t;
  if (100 % a.q.d === 0) return `${dec(rVal(a.q))}°`;
  return min ? `${a.q.n < 0 ? MENOS : ''}${Math.floor(min / 60)}°${min % 60}'` : exPi(pi).t;
}
/** Soma graus inteiros a um ângulo. */
export const gira = (a, n) => (a.u === 'g' ? gr(rSoma(a.q, rac(n))) : { u: 'x', v: gDe(a) + n });

/** Voltas inteiras e a primeira determinação positiva: 480° dá { k: 1, a0: 120° }. */
export function principal(a) {
  const k = Math.floor(gDe(a) / 360 + 1e-12);
  return { k, a0: k === 0 ? a : a.u === 'g' ? gr(rSub(a.q, rac(360 * k))) : { u: 'x', v: gDe(a) - 360 * k } };
}
const menos = (a, b) => (a.u === 'g' && b.u === 'g' ? gr(rSub(a.q, b.q)) : { u: 'x', v: gDe(a) - gDe(b) });

/** Onde o ponto cai: quadrante (0 se está sobre um eixo) e ângulo de referência no 1º quadrante. */
export function posicao(a) {
  const { k, a0 } = principal(a), g = gDe(a0), eixo = Math.abs(g / 90 - Math.round(g / 90)) < 1e-12 ? Math.round(g / 90) % 4 : null;
  if (eixo !== null) return { k, a0, g, eixo, quad: 0, ref: graus(eixo % 2 ? 90 : 0) };
  const quad = Math.floor(g / 90) + 1, ref = quad === 1 ? a0 : quad === 2 ? menos(graus(180), a0) : quad === 3 ? menos(a0, graus(180)) : menos(graus(360), a0);
  return { k, a0, g, eixo, quad, ref };
}
/** O ponto e seus simétricos, do 1º ao 4º quadrante. Sobre um eixo não há o que refletir. */
export function simetricos(a) {
  const { quad, ref } = posicao(a);
  return quad ? [ref, menos(graus(180), ref), ref.u === 'g' ? gr(rSoma(C180, ref.q)) : { u: 'x', v: 180 + gDe(ref) }, menos(graus(360), ref)] : [];
}

/* ---------- valores exatos, de 15 em 15 graus ---------- */
const radicais = (s) => s.replace(/√(\d+)/g, (_, n) => htmlRadical(n));
const E = (v, cima, d = 1) => {
  const soma = / /.test(cima), h = radicais(cima);
  return { v, h: d === 1 ? h : htmlFrac(h, d), t: d === 1 ? cima : `${soma ? `(${cima})` : cima}/${d}`, soma: soma && d === 1, s: cima.includes('√') };
};
const R2 = Math.SQRT2, R3 = Math.sqrt(3), R6 = Math.sqrt(6);
const SEN = { 0: E(0, '0'), 15: E((R6 - R2) / 4, `√6 ${MENOS} √2`, 4), 30: E(0.5, '1', 2), 45: E(R2 / 2, '√2', 2), 60: E(R3 / 2, '√3', 2), 75: E((R6 + R2) / 4, '√6 + √2', 4), 90: E(1, '1') };
const TG = { 0: E(0, '0'), 15: E(2 - R3, `2 ${MENOS} √3`), 30: E(R3 / 3, '√3', 3), 45: E(1, '1'), 60: E(R3, '√3'), 75: E(2 + R3, '2 + √3') };
const SEC = { 0: E(1, '1'), 15: E(R6 - R2, `√6 ${MENOS} √2`), 30: E((2 * R3) / 3, '2√3', 3), 45: E(R2, '√2'), 60: E(2, '2'), 75: E(R6 + R2, '√6 + √2') };
const QUADRADO = { 0: E(0, '0'), 15: E((2 - R3) / 4, `2 ${MENOS} √3`, 4), 30: E(0.25, '1', 4), 45: E(0.5, '1', 2), 60: E(0.75, '3', 4), 75: E((2 + R3) / 4, '2 + √3', 4), 90: E(1, '1') };
const nega = (e) => (e.v === 0 ? e : { ...e, v: -e.v, h: MENOS + (e.soma ? `(${e.h})` : e.h), t: MENOS + (e.soma ? `(${e.t})` : e.t) });

const comp = (g) => 90 - g;
export const FUNCOES = {
  sen: { nome: 'seno', f: Math.sin, tab: SEN, de: (g) => g, sinais: [1, 1, -1, -1] },
  cos: { nome: 'cosseno', f: Math.cos, tab: SEN, de: comp, sinais: [1, -1, -1, 1] },
  tg: { nome: 'tangente', f: Math.tan, tab: TG, de: (g) => g, sinais: [1, -1, 1, -1] },
  cotg: { nome: 'cotangente', f: (x) => Math.cos(x) / Math.sin(x), tab: TG, de: comp, sinais: [1, -1, 1, -1] },
  sec: { nome: 'secante', f: (x) => 1 / Math.cos(x), tab: SEC, de: (g) => g, sinais: [1, -1, -1, 1] },
  cossec: { nome: 'cossecante', f: (x) => 1 / Math.sin(x), tab: SEC, de: comp, sinais: [1, 1, -1, -1] },
};
/** Ângulo de referência em graus quando ele está nas tabelas (0, 15, …, 90), ou null. */
const refTabela = (p) => (p.ref.u === 'g' && p.ref.q.d === 1 && p.ref.q.n % 15 === 0 ? p.ref.q.n : null);

/** Sempre quatro casas, para as colunas baterem. */
export const dec4 = (v) => { const t = Math.abs(v).toFixed(4); return (v < 0 && +t ? MENOS : '') + t.replace('.', ','); };

/** O valor de uma função no ângulo; null quando ela não existe ali. */
export function valor(fn, a) {
  const F = FUNCOES[fn], p = posicao(a), g = refTabela(p);
  if (g !== null) {
    const e = F.tab[F.de(g)];
    if (!e) return null;
    const negativo = p.quad ? F.sinais[p.quad - 1] < 0 : F.f(radDe(p.a0)) < -1e-9;
    return negativo ? nega(e) : e;
  }
  const v = F.f((p.g * PI) / 180), t = dec4(v);
  return { v, h: t, t, ap: true };
}

/* ---------- textos do painel ---------- */
const nomeAng = (fn, a, un) => { const e = escreve(a, un, 4); return `${fn} ${e.h.includes(' rad') || e.h.startsWith(MENOS) ? `(${e.h})` : e.h}`; };
const EIXOS = ['sobre o eixo dos cossenos, à direita', 'sobre o eixo dos senos, em cima', 'sobre o eixo dos cossenos, à esquerda', 'sobre o eixo dos senos, embaixo'];
export const volta = (un, meia = false) => (un === 'g' ? (meia ? '180°' : '360°') : meia ? 'π' : '2π');

/** Tudo que a página diz sobre um ângulo. */
export function analisa(a, un) {
  const p = posicao(a), g = refTabela(p), out = { ...p, onde: p.quad ? `${p.quad}º quadrante` : EIXOS[p.eixo] };
  out.valores = Object.fromEntries(Object.keys(FUNCOES).map((fn) => [fn, valor(fn, a)]));
  if (p.k) {
    const n = Math.abs(p.k), A = escreve(a, un), B = escreve(p.a0, un);
    out.voltas = `${A.h} ${A.ap || B.ap ? '≈' : '='} ${B.h} ${p.k < 0 ? MENOS : '+'} ${n === 1 ? '' : `${n} · `}${volta(un)}`;
  }
  if (p.quad) {
    const R = escreve(p.ref, un, 4), A = escreve(p.a0, un), sinal = R.ap ? '≈' : '=';
    out.conta = p.quad === 1 ? null : p.quad === 2 ? `${volta(un, true)} ${MENOS} ${A.h} ${sinal} ${R.h}` : p.quad === 3 ? `${A.h} ${MENOS} ${volta(un, true)} ${sinal} ${R.h}` : `${volta(un)} ${MENOS} ${A.h} ${sinal} ${R.h}`;
    if (p.quad > 1 || p.k) out.reducao = ['sen', 'cos', 'tg'].map((fn) => {
      const e = out.valores[fn], neg = FUNCOES[fn].sinais[p.quad - 1] < 0;
      return `${nomeAng(fn, a, un)} ${escreve(p.ref, un).ap ? '≈' : '='} ${neg ? MENOS : ''}${nomeAng(fn, p.ref, un)} ${e.ap ? '≈' : '='} ${e.h}`;
    });
  }
  const { sen, cos } = out.valores, s2 = g !== null ? QUADRADO[g] : null, c2 = g !== null ? QUADRADO[90 - g] : null;
  const q = (e) => `${/^\d$/.test(e.h) ? e.h : `(${e.h})`}<sup>2</sup>`;
  out.pitagoras = s2 ? `${q(sen)} + ${q(cos)} = ${s2.h} + ${c2.h} = 1` : `(${sen.h})<sup>2</sup> + (${cos.h})<sup>2</sup> ≈ 1`;
  return out;
}

/* ---------- equações e inequações: fn(x) rel k, com k = c·√d ---------- */
export const RELS = { eq: '=', gt: '&gt;', ge: '≥', lt: '&lt;', le: '≤' };
export const NOTAVEIS = {
  sen: ['-1', '-√3/2', '-√2/2', '-1/2', '0', '1/2', '√2/2', '√3/2', '1'],
  tg: ['-√3', '-1', '-√3/3', '0', '√3/3', '1', '√3'],
};
NOTAVEIS.cos = NOTAVEIS.sen;
/** Lê 0,3, 1/2, √3/2, 2√3/3 e raiz(3)/2. */
export function leValor(texto) {
  const s = String(texto).trim().toLowerCase().replace(/\s+/g, '').replace(/[−–]/g, '-').replace(/raiz|sqrt/g, '√');
  if (!s.includes('√')) { const q = leNumero(s); return q && Math.abs(rVal(q)) <= 100 ? { c: q, d: 1 } : null; }
  const m = s.match(/^(-?)(\d{0,3})√\(?(\d{1,4})\)?(?:\/(\d{1,3}))?$/);
  if (!m || (m[4] !== undefined && !+m[4]) || !+m[3]) return null;
  const { f, d } = simplificaRadical(+m[3]), c = rac((m[1] ? -1 : 1) * (m[2] === '' ? 1 : +m[2]) * f, +(m[4] ?? 1));
  return Math.abs(rVal(c)) * Math.sqrt(d) <= 100 ? { c, d: rZero(c) ? 1 : d } : null;
}
export const numK = (k) => rVal(k.c) * Math.sqrt(k.d);
export function exK(k) {
  if (k.d === 1 && 100 % k.c.d === 0 && k.c.d > 4) { const t = dec(rVal(k.c)); return { v: rVal(k.c), h: t, t }; }   // 0,3 fica 0,3
  if (k.d === 1) return { v: rVal(k.c), h: htmlRac(k.c), t: txtRac(k.c) };
  const n = Math.abs(k.c.n), e = E(Math.abs(numK(k)), `${n === 1 ? '' : n}√${k.d}`, k.c.d);
  return k.c.n < 0 ? nega(e) : e;
}
/** Texto que leValor entende. */
export const textoK = (k) => { const n = Math.abs(k.c.n), raiz = k.d === 1 ? '' : `√${k.d}`; return `${k.c.n < 0 ? MENOS : ''}${raiz && n === 1 ? '' : n}${raiz}${k.c.d === 1 ? '' : `/${k.c.d}`}`; };

/* arcsen ou arctg de |k|, em graus: exato se o quadrado de k estiver na tabela */
function arco(fn, k) {
  const q = rMul(rMul(k.c, k.c), rac(k.d)), g = (fn === 'tg' ? { '0/1': 0, '1/3': 30, '1/1': 45, '3/1': 60 } : { '0/1': 0, '1/4': 30, '1/2': 45, '3/4': 60, '1/1': 90 })[`${q.n}/${q.d}`];
  const v = Math.abs(numK(k));
  return g !== undefined ? graus(g) : { u: 'x', v: ((fn === 'tg' ? Math.atan(v) : Math.asin(v)) * 180) / PI };
}
const mod360 = (a) => { const { a0 } = principal(a); return a0; };
const poe = (a, un) => hh(escreve(a, un));
/* a + 2kπ, ou só 2kπ quando a é zero */
const mais = (a, per, un) => (zero(a) ? per : `${poe(a, un)} + ${per}`);
const periodo = (un, meia) => (un === 'g' ? `<i>k</i> · ${meia ? '180°' : '360°'}` : meia ? '<i>k</i>π' : '2<i>k</i>π');
const VAR = '<i>x</i>', igual = (s) => (s.startsWith('≈ ') ? `${VAR} ${s}` : `${VAR} = ${s}`);

/** Resolve na 1ª volta e em geral. `raizes` e `arcos` servem ao desenho. */
export function resolve(fn, rel, k, un) {
  const v = numK(k), F = FUNCOES[fn], neg = v < 0, r = Math.abs(v) > 1 && fn !== 'tg' ? null : arco(fn, k);
  let raizes = [], base = null;
  if (r) {
    if (fn === 'sen') raizes = [mod360(neg ? menos(graus(0), r) : r), neg ? menos(graus(180), menos(graus(0), r)) : menos(graus(180), r)];
    if (fn === 'cos') { base = neg ? menos(graus(90), menos(graus(0), r)) : menos(graus(90), r); raizes = [base, mod360(menos(graus(360), base))]; }
    if (fn === 'tg') { base = neg && !zero(r) ? menos(graus(180), r) : r; raizes = [base, menos(base, graus(-180))]; }
    raizes = raizes.sort((a, b) => gDe(a) - gDe(b)).filter((a, i, l) => !i || gDe(a) - gDe(l[i - 1]) > 1e-9);
  }
  const p1 = periodo(un, false), p2 = periodo(un, true), com = `, com <i>k</i> inteiro`, out = { raizes, arcos: [], abertos: [], v };
  if (rel === 'eq') {
    if (!r) return { ...out, volta1: 'S = ∅', geral: 'não tem solução' };
    out.volta1 = `S = { ${raizes.map((a) => poe(a, un)).join(' ; ')} }`;
    out.geral = (fn === 'tg' ? igual(mais(base, p2, un))
      : v === 0 ? `${VAR} = ${mais(raizes[0], p2, un)}`
      : raizes.length === 1 ? `${VAR} = ${mais(raizes[0], p1, un)}`
      : fn === 'cos' ? `${VAR} = ±${escreve(base, un).ap ? `(${poe(base, un)})` : poe(base, un)} + ${p1}`
      : raizes.map((a) => igual(mais(a, p1, un))).join(' ou ')) + com;
    return out;
  }
  // inequação: percorre 0, os pontos críticos e 360, alternando pontos e arcos
  const inc = rel === 'ge' || rel === 'le', maior = rel === 'gt' || rel === 'ge', vale = (g) => { const y = F.f((g * PI) / 180); return maior ? y > v : y < v; };
  const raizEm = (g) => raizes.some((a) => Math.abs(gDe(a) - g) < 1e-9);
  const meio = [...raizes.filter((a) => gDe(a) > 1e-9).map((a) => ({ a, ok: inc })), ...(fn === 'tg' ? [90, 270].map((g) => ({ a: graus(g), ok: false, assint: true })) : [])].sort((x, y) => gDe(x.a) - gDe(y.a));
  const pts = [{ a: graus(0), ok: raizEm(0) ? inc : vale(0) }, ...meio, { a: graus(360), ok: false }];
  let cur = null;
  pts.forEach((p, i) => {
    if (p.ok) cur ??= { de: p.a, deInc: true };
    else if (cur) { out.arcos.push({ ...cur, ate: p.a, ateInc: false }); cur = null; }
    if (i + 1 === pts.length) return;
    const ok = vale((gDe(p.a) + gDe(pts[i + 1].a)) / 2);
    if (ok) cur ??= { de: p.a, deInc: false };
    else if (cur) { out.arcos.push({ ...cur, ate: p.a, ateInc: true }); cur = null; }
  });
  out.fechados = inc ? raizes : []; out.abertos = [...(inc ? [] : raizes), ...meio.filter((p) => p.assint).map((p) => p.a)];
  const L = out.arcos, faixa = (o, f) => (gDe(o.de) === gDe(o.ate) ? `${VAR} = ${f(o.de)}` : `${f(o.de)} ${o.deInc ? '≤' : '&lt;'} ${VAR} ${o.ateInc ? '≤' : '&lt;'} ${f(o.ate)}`);
  const cheio = L.length === 1 && zero(L[0].de) && L[0].deInc && gDe(L[0].ate) === 360;
  if (!L.length) return { ...out, volta1: 'S = ∅', geral: 'não tem solução' };
  if (cheio) return { ...out, volta1: 'todo <i>x</i> da volta', geral: 'todo <i>x</i> real' };
  out.volta1 = L.map((o) => faixa(o, (a) => poe(a, un))).join(' ou ');
  if (fn === 'tg') {
    const al = neg ? menos(graus(0), r) : r, o = maior ? { de: al, deInc: inc, ate: graus(90) } : { de: graus(-90), ate: al, ateInc: inc };
    out.geral = faixa(o, (a) => mais(a, p2, un)) + com;
  } else {
    const fora = !inc && raizes.length === 1 && L.every((o) => zero(o.de) || raizEm(gDe(o.de))) ? raizes[0] : null;
    let C = [...L];
    if (C.length > 1 && zero(C[0].de) && C[0].deInc && gDe(C.at(-1).ate) === 360) { const u = C.pop(); C[0] = { ...C[0], de: menos(u.de, graus(360)), deInc: u.deInc }; }
    out.geral = (fora ? `${VAR} ≠ ${mais(fora, p1, un)}` : C.map((o) => faixa(o, (a) => mais(a, p1, un))).join(' ou ')) + com;
  }
  return out;
}
/** Por que há tantas soluções, em uma frase. */
export function porque(fn, k, un) {
  const v = numK(k), h = exK(k).h;
  if (fn === 'tg') return `A reta que passa pelo centro e pelo ponto ${h} do eixo das tangentes corta a circunferência em dois pontos opostos, a ${volta(un, true)} um do outro.`;
  const reta = fn === 'sen' ? 'horizontal' : 'vertical', eixo = fn === 'sen' ? 'dos senos' : 'dos cossenos';
  if (Math.abs(v) > 1) return `O ${FUNCOES[fn].nome} vai só de ${MENOS}1 a 1. A reta ${reta} em ${h} passa fora da circunferência.`;
  if (Math.abs(v) === 1) return `A reta ${reta} em ${h} encosta na circunferência em um ponto só.`;
  return `A reta ${reta} em ${h} corta a circunferência em dois pontos, simétricos em relação ao eixo ${eixo}.`;
}

/* ---------- desafios ---------- */
const NOTAVEL16 = [0, 30, 45, 60, 90, 120, 135, 150, 180, 210, 225, 240, 270, 300, 315, 330];
const FORA_EIXO = NOTAVEL16.filter((g) => g % 90);
const congruo = (a, g) => Math.abs(((gDe(a) - g) % 360 + 540) % 360 - 180) < 1e-6;
/** Sorteia uma tarefa: { html, confere(ângulo), resposta (em graus), porque }. */
export function desafio(un, rng = Math.random, tipo = null) {
  const esc = (l) => l[Math.floor(rng() * l.length)], w = (g, u = un) => escreve(graus(g), u).h, t = tipo ?? esc(['lugar', 'valor', 'simetrico', 'voltas', 'sinais']);
  const pronto = (g, html, pq) => ({ tipo: t, html, resposta: g, confere: (a) => congruo(a, g), porque: pq });
  if (t === 'lugar') { const g = esc(NOTAVEL16.slice(1)), o = un === 'g' ? 'r' : 'g'; return pronto(g, `Leve o ponto até <b>${w(g, o)}</b>.`, `${w(g, 'r')} rad = ${w(g, 'g')}.`); }
  if (t === 'valor') {
    const g = esc(FORA_EIXO), fn = esc(['sen', 'cos', 'tg']), q = Math.floor(g / 90) + 1;
    return pronto(g, `Ache o ângulo do <b>${q}º quadrante</b> que tem <b>${fn} θ = ${valor(fn, graus(g)).h}</b>.`, `${fn} ${w(g)} = ${valor(fn, graus(g)).h}.`);
  }
  if (t === 'simetrico') {
    const g = esc(FORA_EIXO), [nome, r] = esc([['ao eixo dos senos', (540 - g) % 360], ['ao eixo dos cossenos', 360 - g], ['ao centro', (g + 180) % 360]]);
    return pronto(r, `Leve o ponto ao simétrico de <b>${w(g)}</b> em relação <b>${nome}</b>.`, `O simétrico é ${w(r)}.`);
  }
  if (t === 'voltas') {
    const g = esc(NOTAVEL16), k = esc([-2, -1, 1, 2, 3]), a = g + 360 * k, n = Math.abs(k);
    return pronto(g, `Partindo de ${w(0)}, gire <b>${w(a)}</b>. Onde o ponto para?`, `${w(a)} = ${w(g)} ${k < 0 ? MENOS : '+'} ${n === 1 ? '' : `${n} · `}${volta(un)}.`);
  }
  const q = esc([1, 2, 3, 4]), [f1, f2] = esc([['sen', 'cos'], ['sen', 'tg'], ['cos', 'tg']]), s = (f) => `${f} θ ${FUNCOES[f].sinais[q - 1] > 0 ? '&gt;' : '&lt;'} 0`;
  return { tipo: t, html: `Leve o ponto a um lugar onde <b>${s(f1)}</b> e <b>${s(f2)}</b>.`, resposta: 90 * q - 45, confere: (a) => posicao(a).quad === q, porque: `Isso só acontece no ${q}º quadrante.` };
}
