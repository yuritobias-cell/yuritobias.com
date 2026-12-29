/* ==========================================================================
   AS CONTAS DE reta-e-circunferencia, sem DOM.

   Ponto é { x, y } com frações exatas de fracoes.js. Reta é { a, b, c }, os
   inteiros de ax + by + c = 0 sem divisor comum e com o primeiro coeficiente
   positivo. Circunferência é { C, R2 }: o centro e o QUADRADO do raio, que é
   racional mesmo quando o raio é √5. Distâncias e interseções saem como
   p + q√r, e só o que vem depois de "≈" é arredondado.
   ========================================================================== */
import { MENOS, htmlFrac, htmlRadical } from './matematica.js';
import { F, fSoma, fSub, fMul, fDiv, fNeg, fAbs, fCmp, fIgual, fVal, mdcDe, raizInteira } from './fracoes.js';

export const LIM = 100;                                             // maior coordenada aceita, em módulo
const Z = F(0), UM = F(1), abs = (n) => (n < 0n ? -n : n);
const quad = (f) => fMul(f, f);
export const pt = (x, y) => ({ x: typeof x === 'object' ? x : F(x), y: typeof y === 'object' ? y : F(y) });
export const mesmo = (A, B) => fIgual(A.x, B.x) && fIgual(A.y, B.y);

/* ---------- escrever ---------- */
/** Fração em HTML, com o sinal na frente. */
export const hF = (f) => (f.n < 0n ? MENOS : '') + (f.d === 1n ? String(abs(f.n)) : htmlFrac(abs(f.n), f.d));
/** Fração em texto puro: 3/2. */
export const tF = (f) => (f.n < 0n ? MENOS : '') + abs(f.n) + (f.d === 1n ? '' : `/${f.d}`);
const emPar = (f) => (f.n < 0n ? `(${hF(f)})` : hF(f));               // o negativo entre parênteses
const nw = (h) => `<span class="nw">${h}</span>`;
export const hPar = (P) => nw(`(${hF(P.x)}, ${hF(P.y)})`);
export const tPar = (P) => `(${tF(P.x)}, ${tF(P.y)})`;
export const dec = (v, casas = 2) => { const t = Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: casas }); return (v < 0 && t !== '0' ? MENOS : '') + t; };

/** Soma de termos [coeficiente, símbolo]: 2x − 3y + 6. O coeficiente 1 some diante de letra. */
export function hSoma(termos) {
  const l = termos.filter(([c]) => c.n !== 0n);
  if (!l.length) return '0';
  return l.map(([c, s], i) => {
    const m = fAbs(c), corpo = s && fIgual(m, UM) ? s : hF(m) + s;
    return (i ? (c.n < 0n ? ` ${MENOS} ` : ' + ') : c.n < 0n ? MENOS : '') + corpo;
  }).join('');
}
const X = '<i>x</i>', Y = '<i>y</i>', X2 = `${X}<sup>2</sup>`, Y2 = `${Y}<sup>2</sup>`;

/* ---------- p + q√r ---------- */
/** √f = q√r, com r sem fator quadrado (procurado até 1000). */
export function raizS(f) {
  let r = f.n * f.d, k = 1n;                                        // √(n/d) = √(n·d)/d
  const s = raizInteira(r);
  if (s * s === r) return { p: F(s, f.d), q: Z, r: 1n };
  for (let i = 2n; i <= 1000n && i * i <= r; i++) while (r % (i * i) === 0n) { r /= i * i; k *= i; }
  return { p: Z, q: F(k, f.d), r };
}
export const sVal = (s) => fVal(s.p) + fVal(s.q) * Math.sqrt(Number(s.r));
const sVezes = (s, f) => ({ p: fMul(s.p, f), q: fMul(s.q, f), r: s.r });
const sMais = (s, f) => ({ ...s, p: fSoma(s.p, f) });
export const sIgual = (a, b) => fIgual(a.p, b.p) && fIgual(a.q, b.q) && (a.q.n === 0n || a.r === b.r);
export const deF = (f) => ({ p: f, q: Z, r: 1n });
export function hS(s) {
  if (s.q.n === 0n) return hF(s.p);
  const L = (s.p.d * s.q.d) / mdcDe(s.p.d, s.q.d), P = s.p.n * (L / s.p.d), Q = s.q.n * (L / s.q.d);
  if ([abs(P), abs(Q), s.r, L].some((n) => n > 10n ** 6n)) return `≈ ${dec(sVal(s))}`;
  const rad = (abs(Q) === 1n ? '' : abs(Q)) + htmlRadical(s.r), sinal = Q < 0n ? MENOS : '+';
  if (P === 0n) return (Q < 0n ? MENOS : '') + (L === 1n ? rad : htmlFrac(rad, L));
  const cima = `${P < 0n ? MENOS : ''}${abs(P)} ${sinal} ${rad}`;
  return L === 1n ? cima : htmlFrac(cima, L);
}
/** Com o decimal ao lado, quando é irracional. */
export const hSap = (s) => { const t = hS(s); return s.q.n === 0n || t.startsWith('≈') ? t : `${t} ≈ ${dec(sVal(s))}`; };
/** Como hSap, e a fração ganha o decimal dela: 42/5 = 8,4. */
export const hSdec = (s) => (s.q.n === 0n && s.p.d !== 1n ? `${hF(s.p)} ${100n % s.p.d === 0n ? '=' : '≈'} ${dec(fVal(s.p))}` : hSap(s));
export const hSPar = (P) => nw(`(${hS(P.x)}, ${hS(P.y)})`);
const temRaiz = (P) => P.x.q.n !== 0n || P.y.q.n !== 0n;
export const hSParAp = (P) => { const t = hSPar(P), ap = `≈ ${nw(`(${dec(sVal(P.x))}; ${dec(sVal(P.y))})`)}`; return t.includes('≈') ? ap : temRaiz(P) ? `${t} ${ap}` : t; };

/* ---------- reta ---------- */
export function normal(a, b, c) {
  const L = a.d * b.d * c.d;
  let l = [a, b, c].map((f) => f.n * (L / f.d));
  const g = mdcDe(...l) || 1n, s = l[0] < 0n || (l[0] === 0n && l[1] < 0n) ? -1n : 1n;
  l = l.map((n) => (n / g) * s);
  return { a: l[0], b: l[1], c: l[2] };
}
export const retaPor = (A, B) => (mesmo(A, B) ? null : normal(fSub(A.y, B.y), fSub(B.x, A.x), fSub(fMul(A.x, B.y), fMul(B.x, A.y))));
export const valorEm = (r, P) => fSoma(fSoma(fMul(F(r.a), P.x), fMul(F(r.b), P.y)), F(r.c));
export const angular = (r) => (r.b === 0n ? null : F(-r.a, r.b));
export const linear = (r) => (r.b === 0n ? null : F(-r.c, r.b));
export const paralelaPor = (r, P) => normal(F(r.a), F(r.b), fNeg(fSoma(fMul(F(r.a), P.x), fMul(F(r.b), P.y))));
export const perpendicularPor = (r, P) => paralelaPor({ a: r.b, b: -r.a }, P);
export const hGeral = (r) => `${hSoma([[F(r.a), X], [F(r.b), Y], [F(r.c), '']])} = 0`;
export const hReduzida = (r) => (r.b === 0n ? `${X} = ${hF(F(-r.c, r.a))}` : `${Y} = ${hSoma([[angular(r), X], [linear(r), '']])}`);
/** x/p + y/q = 1, só quando os dois cortes são inteiros e diferentes de zero. */
export function hSegmentaria(r) {
  if (!r.a || !r.b || !r.c) return null;
  const p = F(-r.c, r.a), q = F(-r.c, r.b);
  if (p.d !== 1n || q.d !== 1n) return null;
  const t = (l, f, i) => (i ? (f.n < 0n ? ` ${MENOS} ` : ' + ') : f.n < 0n ? MENOS : '') + (abs(f.n) === 1n ? l : htmlFrac(l, abs(f.n)));
  return `${t(X, p, 0)}${t(Y, q, 1)} = 1`;
}
/** Inclinação em graus, de 0 a 180; `ex` diz se o valor é exato. */
export function inclinacao(r) {
  const m = angular(r);
  if (!m) return { v: 90, ex: true };
  const v = (Math.atan(fVal(m)) * 180) / Math.PI;
  return { v: v < 0 ? v + 180 : v, ex: m.n === 0n || fIgual(fAbs(m), UM) };
}
export const hGraus = (g) => (g.ex ? `${Math.round(g.v)}°` : `≈ ${dec(g.v, 1)}°`);

export const dist2 = (A, B) => fSoma(quad(fSub(A.x, B.x)), quad(fSub(A.y, B.y)));
export const distancia = (A, B) => raizS(dist2(A, B));
export const medio = (A, B) => ({ x: fMul(fSoma(A.x, B.x), F(1, 2)), y: fMul(fSoma(A.y, B.y), F(1, 2)) });
const norma2 = (r) => r.a * r.a + r.b * r.b;
export const distPontoReta = (P, r) => { const v = valorEm(r, P); return raizS(F(v.n * v.n, v.d * v.d * norma2(r))); };
/** Pé da perpendicular de P até r. */
export function pe(P, r) {
  const k = fDiv(valorEm(r, P), F(norma2(r)));
  return { x: fSub(P.x, fMul(F(r.a), k)), y: fSub(P.y, fMul(F(r.b), k)) };
}
/** Determinante das coordenadas: o dobro da área do triângulo, com sinal. */
export const det3 = (A, B, P) => fSub(fMul(fSub(B.x, A.x), fSub(P.y, A.y)), fMul(fSub(P.x, A.x), fSub(B.y, A.y)));

export function duasRetas(r, s) {
  const D = r.a * s.b - s.a * r.b, ponto = D === 0n ? null : { x: F(r.b * s.c - s.b * r.c, D), y: F(s.a * r.c - r.a * s.c, D) };
  const dot = r.a * s.a + r.b * s.b;
  const pos = D !== 0n ? (dot === 0n ? 'perpendiculares' : 'concorrentes') : r.a === s.a && r.b === s.b && r.c === s.c ? 'coincidentes' : 'paralelas';
  const angulo = D === 0n ? { v: 0, ex: true } : { v: (Math.atan2(Number(abs(D)), Number(abs(dot))) * 180) / Math.PI, ex: dot === 0n || abs(D) === abs(dot) };
  // De um ponto de s até r: as equações podem não ter os mesmos a e b (3x + 2y e 6x + 4y).
  const afasta = pos === 'paralelas' ? distPontoReta(s.b ? { x: Z, y: F(-s.c, s.b) } : { x: F(-s.c, s.a), y: Z }, r) : null;
  return { pos, ponto, angulo, afasta, D, dot };
}

/* ---------- circunferência ---------- */
const menosDe = (letra, f) => (f.n === 0n ? `${letra}<sup>2</sup>` : `(${letra} ${f.n > 0n ? MENOS : '+'} ${hF(fAbs(f))})<sup>2</sup>`);
export const hCirc = (C, R2) => `${menosDe(X, C.x)} + ${menosDe(Y, C.y)} = ${hF(R2)}`;
export const indep = (C, R2) => fSub(fSoma(quad(C.x), quad(C.y)), R2);
export const hCircGeral = (C, R2) => `${hSoma([[UM, X2], [UM, Y2], [fMul(F(-2), C.x), X], [fMul(F(-2), C.y), Y], [indep(C, R2), '']])} = 0`;
/** −1 dentro, 0 na circunferência, 1 fora. */
export const lugar = (P, C, R2) => fCmp(dist2(P, C), R2);
export const LUGAR = { '-1': 'interno', 0: 'pertence à circunferência', 1: 'externo' };
/** Tangente em T: a perpendicular ao raio CT. */
export const tangenteEm = (T, C) => { const a = fSub(T.x, C.x), b = fSub(T.y, C.y); return normal(a, b, fNeg(fSoma(fMul(a, T.x), fMul(b, T.y)))); };

/** Reta e circunferência: distância, posição e os pontos comuns, em ordem de x (ou de y, na vertical). */
export function retaCirc(r, C, R2) {
  const v = valorEm(r, C), d2 = F(v.n * v.n, v.d * v.d * norma2(r)), k = fCmp(d2, R2);
  const pos = k < 0 ? 'secante' : k > 0 ? 'externa' : 'tangente', H = pe(C, r);
  const dir = pt(F(r.b), F(-r.a)), meia = raizS(fDiv(fSub(R2, d2).n < 0n ? Z : fSub(R2, d2), F(norma2(r))));
  // Os pontos comuns ficam no pé da perpendicular, mais e menos meia corda na direção da reta.
  const um = (s) => ({ x: sMais(sVezes(meia, fMul(dir.x, F(s))), H.x), y: sMais(sVezes(meia, fMul(dir.y, F(s))), H.y) });
  let pontos = k > 0 ? [] : k === 0 ? [{ x: deF(H.x), y: deF(H.y) }] : [um(-1), um(1)];
  const chave = r.b === 0n ? 'y' : 'x';
  pontos = pontos.sort((a, b) => sVal(a[chave]) - sVal(b[chave]));
  return { pos, d2, d: raizS(d2), R: raizS(R2), H, pontos, corda: k < 0 ? raizS(fMul(F(4), fSub(R2, d2))) : null };
}

/** Um ponto de coordenadas racionais da circunferência, o mais perto de P; null se não achar. */
export function pontoDaCirc(C, R2, P) {
  let melhor = null;
  for (const d of [1n, 2n]) {
    const alvo = fMul(R2, F(d * d)); if (alvo.d !== 1n) continue;
    for (let i = 0n; i * i <= alvo.n; i++) {
      const j = raizInteira(alvo.n - i * i); if (j * j !== alvo.n - i * i) continue;
      for (const [u, v] of [[i, j], [-i, j], [i, -j], [-i, -j]]) { const T = { x: fSoma(C.x, F(u, d)), y: fSoma(C.y, F(v, d)) }; if (!melhor || fCmp(dist2(T, P), dist2(melhor, P)) < 0) melhor = T; }
    }
  }
  const s = raizS(R2); if (!melhor && s.q.n === 0n) melhor = { x: fSoma(C.x, s.p), y: C.y };
  return melhor;
}
/** As paramétricas que saem de A quando t = 0 e chegam a B quando t = 1. */
export const hParam = (A, B) => ['x', 'y'].map((k) => nw(`<i>${k}</i> = ${hSoma([[A[k], ''], [fSub(B[k], A[k]), '<i>t</i>']])}`)).join(' e ');

/* ---------- ler o que foi digitado ---------- */
const limpa = (t) => String(t ?? '').trim().toLowerCase().replace(/[−–]/g, '-').replace(/,/g, '.').replace(/\s+/g, '');
/** "2", "0,5", "−3/4" em fração, ou null. */
export function leNum(t) {
  const m = limpa(t).match(/^([+-]?)(\d{1,5})?(?:\.(\d{1,3}))?(?:\/(\d{1,4}))?$/);
  if (!m || (!m[2] && !m[3]) || (m[4] && !Number(m[4]))) return null;
  const f = F(BigInt((m[2] ?? '0') + (m[3] ?? '')), 10n ** BigInt((m[3] ?? '').length) * BigInt(m[4] ?? 1));
  return m[1] === '-' ? fNeg(f) : f;
}
export const leCoord = (t) => { const f = leNum(t); return f && Math.abs(fVal(f)) <= LIM && f.d <= 1000n ? f : null; };
/** O raio: "5", "2,5", "√5" ou "2√3". Devolve o quadrado dele. */
export function leRaio(t) {
  const m = limpa(t).match(/^(.*?)(?:√|raiz\(?)\(?([\d./]+)\)?$/), a = leNum(m ? m[1] || '1' : t), b = m ? leNum(m[2]) : UM;
  if (!a || !b || a.n <= 0n || b.n <= 0n) return null;
  const q = fMul(quad(a), b);
  return fVal(q) <= LIM * LIM ? q : null;
}
/* Polinômio em x e y: { 'ij': coeficiente de xⁱyʲ }. */
const pMais = (a, b, s = 1) => { const o = { ...a }; for (const k in b) o[k] = fSoma(o[k] ?? Z, s < 0 ? fNeg(b[k]) : b[k]); return o; };
function pVezes(a, b) {
  const o = {};
  for (const i in a) for (const j in b) {
    if (!a[i].n || !b[j].n) continue;
    const g = [Number(i[0]) + Number(j[0]), Number(i[1]) + Number(j[1])];
    if (g[0] + g[1] > 2) throw new Error('A equação tem termos de grau maior que 2.');
    const k = g.join(''); o[k] = fSoma(o[k] ?? Z, fMul(a[i], b[j]));
  }
  return o;
}
function polinomio(txt) {
  const t = txt.match(/\d+(?:\.\d+)?|[xy()+\-*/^]/g) ?? []; let i = 0;
  const soma = () => {
    let a = {}, s = 1;
    if (t[i] === '-' || t[i] === '+') s = t[i++] === '-' ? -1 : 1;
    a = pMais(a, produto(), s);
    while (t[i] === '+' || t[i] === '-') { s = t[i++] === '-' ? -1 : 1; a = pMais(a, produto(), s); }
    return a;
  };
  const produto = () => {
    let a = potencia();
    for (;;) {
      if (t[i] === '*') { i++; a = pVezes(a, potencia()); }
      else if (t[i] === '/') {
        i++; const b = potencia(), k = Object.keys(b).filter((x) => b[x].n);
        if (k.length !== 1 || k[0] !== '00') throw new Error('Só dá para dividir por número.');
        a = pVezes(a, { '00': fDiv(UM, b['00']) });
      } else if (t[i] && /[\dxy(]/.test(t[i])) a = pVezes(a, potencia());
      else return a;
    }
  };
  const potencia = () => {
    const a = base();
    if (t[i] !== '^') return a;
    const e = t[i + 1]; i += 2;
    if (e === '1') return a;
    if (e !== '2') throw new Error('Use só expoente 2.');
    return pVezes(a, a);
  };
  const base = () => {
    const c = t[i++];
    if (c === '-') return pVezes({ '00': F(-1) }, potencia());
    if (c === '(') { const a = soma(); if (t[i++] !== ')') throw new Error('Falta fechar um parêntese.'); return a; }
    if (c === 'x') return { 10: UM };
    if (c === 'y') return { '01': UM };
    const f = c && /^\d/.test(c) ? leNum(c) : null;
    if (!f) throw new Error(c ? `Não entendi o trecho perto de "${c}".` : 'A equação está incompleta.');
    return { '00': f };
  };
  const r = soma();
  if (i < t.length) throw new Error(`Não entendi o trecho perto de "${t[i]}".`);
  return r;
}
/** Lê uma equação: { tipo: 'reta', r } · { tipo: 'circ', C, R2 } · { erro }. */
export function leEquacao(txt) {
  const s = limpa(txt).replace(/^[a-zλ]:/, '').replace(/²/g, '^2').replace(/[·×]/g, '*');
  const estranho = s.match(/[^\dxy()+\-*/^=.]/);
  if (!s) return { erro: 'Escreva uma equação.' };
  if (estranho) return { erro: `Não entendi "${estranho[0]}". Use x, y, números e os sinais + − * / ² =.` };
  const lados = s.split('=');
  if (lados.length !== 2 || !lados[0] || !lados[1]) return { erro: 'Escreva a equação com um sinal de igual.' };
  let p;
  try { p = pMais(polinomio(lados[0]), polinomio(lados[1]), -1); } catch (e) { return { erro: e.message }; }
  const c = (k) => p[k] ?? Z, A = c('20'), B = c('02');
  if (c('11').n) return { erro: 'O termo xy não aparece em equação de reta nem de circunferência.' };
  if (!A.n && !B.n) return c('10').n || c('01').n ? { tipo: 'reta', r: normal(c('10'), c('01'), c('00')) } : { erro: 'A equação ficou sem x e sem y.' };
  if (!fIgual(A, B)) return { erro: 'Para ser circunferência, x² e y² precisam ter o mesmo coeficiente.' };
  const meio = F(-1, 2), C = pt(fMul(fDiv(c('10'), A), meio), fMul(fDiv(c('01'), A), meio)), R2 = fSub(fSoma(quad(C.x), quad(C.y)), fDiv(c('00'), A));
  if (R2.n < 0n) return { erro: `Não é circunferência: r² seria ${tF(R2)}, e nenhum ponto serve.` };
  if (R2.n === 0n) return { erro: `Não é circunferência: só o ponto ${tPar(C)} serve.` };
  return { tipo: 'circ', C, R2, geral: c('10').n || c('01').n || c('00').n ? { D: fDiv(c('10'), A), E: fDiv(c('01'), A), G: fDiv(c('00'), A) } : null };
}
/** Dois pontos bons para segurar a reta: inteiros e perto da origem, quando existem. */
export function doisPontos(r) {
  const l = [];
  for (let k = -12; k <= 12; k++) {
    const P = r.b === 0n ? pt(F(-r.c, r.a), k) : pt(k, fSoma(fMul(angular(r), F(k)), linear(r)));
    if (P.x.d === 1n && P.y.d === 1n && Math.abs(fVal(P.x)) <= 12 && Math.abs(fVal(P.y)) <= 12) l.push(P);
  }
  const perto = (P) => Math.hypot(fVal(P.x), fVal(P.y));
  l.sort((a, b) => perto(a) - perto(b));
  if (l.length > 1) return [l[0], l.find((P) => P !== l[0] && fVal(dist2(P, l[0])) >= 9) ?? l[1]];
  if (r.b === 0n) return [pt(F(-r.c, r.a), 0), pt(F(-r.c, r.a), 4)];
  // Sem dois pontos inteiros: um em cada direção a partir do ponto da reta mais próximo da origem.
  const deitada = Math.abs(fVal(angular(r))) <= 1, H = pe(pt(0, 0), r), c = Math.round(fVal(deitada ? H.x : H.y));
  return [c - 2, c + 2].map((k) => (deitada ? pt(k, fSoma(fMul(angular(r), F(k)), linear(r))) : pt(fDiv(fSub(F(k), linear(r)), angular(r)), k)));
}

/* ==========================================================================
   AS CONTAS, linha por linha (HTML)
   ========================================================================== */
const mat = (h) => `<p class="mat conta">${h}</p>`, p = (h) => `<p>${h}</p>`;
const sub = (l, n) => `<i>${l}</i><sub>${n}</sub>`;
const dif = (a, b) => `${hF(a)} ${MENOS} ${emPar(b)}`;
const raizDe = (f) => { const s = raizS(f), t = hS(s), cru = htmlRadical(hF(f)); return s.q.n && t === cru ? `${cru} ≈ ${dec(sVal(s))}` : `${cru} ${t.startsWith('≈') ? '' : '= '}${hSap(s)}`; };

export function contaDistancia(A, B, a = 'A', b = 'B') {
  const dx = fSub(B.x, A.x), dy = fSub(B.y, A.y);
  return mat(`<i>d</i> = ${htmlRadical(`(${sub('x', b)} ${MENOS} ${sub('x', a)})<sup>2</sup> + (${sub('y', b)} ${MENOS} ${sub('y', a)})<sup>2</sup>`)}`)
    + mat(`<i>d</i> = ${htmlRadical(`(${dif(B.x, A.x)})<sup>2</sup> + (${dif(B.y, A.y)})<sup>2</sup>`)} = ${htmlRadical(`${hF(quad(dx))} + ${hF(quad(dy))}`)}`)
    + mat(`<i>d</i> = ${raizDe(dist2(A, B))}`);
}
export const contaMedio = (A, B) => mat(`<i>M</i> = ${nw(`(${htmlFrac(`${hF(A.x)} + ${emPar(B.x)}`, 2)}, ${htmlFrac(`${hF(A.y)} + ${emPar(B.y)}`, 2)})`)} = ${hPar(medio(A, B))}`);
export function contaReta(A, B) {
  const r = retaPor(A, B), m = angular(r);
  if (!m) return p(`Os dois pontos têm o mesmo <i>x</i>: a reta é vertical e não tem coeficiente angular.`) + mat(hReduzida(r)) + mat(hGeral(r));
  return mat(`<i>m</i> = ${htmlFrac(`${sub('y', 'B')} ${MENOS} ${sub('y', 'A')}`, `${sub('x', 'B')} ${MENOS} ${sub('x', 'A')}`)} = ${htmlFrac(dif(B.y, A.y), dif(B.x, A.x))} = ${hF(m)}`)
    + contaPontoCoef(A, m, 'A');
}
/** Da forma y − y₀ = m(x − x₀) até a geral. */
export function contaPontoCoef(P, m, nome) {
  const r = normal(m, F(-1), fSub(P.y, fMul(m, P.x)));
  const cy = P.y.n === 0n ? Y : `${Y} ${P.y.n > 0n ? MENOS : '+'} ${hF(fAbs(P.y))}`, cx = P.x.n === 0n ? X : `(${X} ${P.x.n > 0n ? MENOS : '+'} ${hF(fAbs(P.x))})`;
  const lado = m.n === 0n ? '0' : fIgual(m, UM) ? cx.replace(/^\(|\)$/g, '') : (fIgual(m, F(-1)) ? MENOS : hF(m)) + (P.x.n === 0n ? X : cx);
  return p(`Use o ponto ${nome} em ${nw(`<i>y</i> ${MENOS} <i>y</i><sub>0</sub> = <i>m</i>(<i>x</i> ${MENOS} <i>x</i><sub>0</sub>)`)}.`) + mat(`${cy} = ${lado}`)
    + (cy === Y && lado === hSoma([[m, X], [linear(r), '']]) ? '' : mat(hReduzida(r))) + mat(hGeral(r));
}
export function contaEixos(r) {
  const l = [];
  if (r.a) l.push(p('No eixo <i>x</i>, faça <i>y</i> = 0.') + mat(`${hSoma([[F(r.a), X], [F(r.c), '']])} = 0, ${X} = ${hF(F(-r.c, r.a))}`));
  else l.push(p(r.c ? 'A reta é paralela ao eixo <i>x</i> e não o corta.' : 'A reta é o próprio eixo <i>x</i>.'));
  if (r.b) l.push(p('No eixo <i>y</i>, faça <i>x</i> = 0.') + mat(`${hSoma([[F(r.b), Y], [F(r.c), '']])} = 0, ${Y} = ${hF(F(-r.c, r.b))}`));
  else l.push(p(r.c ? 'A reta é paralela ao eixo <i>y</i> e não o corta.' : 'A reta é o próprio eixo <i>y</i>.'));
  return l.join('');
}
export function contaPontoReta(P, r) {
  const v = valorEm(r, P), n = F(norma2(r)), d = distPontoReta(P, r);
  const termos = [[r.a, P.x], [r.b, P.y]].filter(([c]) => c).map(([c, k], i) => `${i ? (c < 0n ? ` ${MENOS} ` : ' + ') : c < 0n ? MENOS : ''}${abs(c)} · ${emPar(k)}`).join('');
  const conta = `${termos}${r.c ? ` ${r.c < 0n ? MENOS : '+'} ${abs(r.c)}` : ''}`, baixo = raizS(n), cima = hF(fAbs(v));
  const antes = baixo.q.n ? htmlFrac(cima, htmlRadical(hF(n))) : htmlFrac(cima, hF(baixo.p));
  const fim = v.n === 0n ? '0' : hSap(d), pula = fim === antes;
  return p(`Ponha as coordenadas do ponto em ${nw(hGeral(r))}.`)
    + mat(`<i>d</i> = ${htmlFrac(`|${conta}|`, htmlRadical([r.a, r.b].filter(Boolean).map((k) => `${k < 0n ? `(${MENOS}${abs(k)})` : k}<sup>2</sup>`).join(' + ')))} = ${antes}${pula ? '' : fim.startsWith('≈') ? ` ${fim}` : ` = ${fim}`}`)
    + (v.n === 0n ? p('A distância é zero: o ponto está na reta.') : '');
}
export function contaParalela(P, r, perp = false, nome = 'P') {
  const s = perp ? perpendicularPor(r, P) : paralelaPor(r, P), m = angular(r), ms = angular(s);
  if (!ms) return p(perp ? `A reta é horizontal: a perpendicular é vertical e passa pelo <i>x</i> de ${nome}.` : `A reta é vertical: a paralela também é, e passa pelo <i>x</i> de ${nome}.`) + mat(hReduzida(s)) + mat(hGeral(s));
  if (perp) return (m ? p('Os coeficientes angulares de retas perpendiculares são opostos e inversos.') + mat(`<i>m</i> = ${hF(m)}, <i>m</i>′ = ${hF(ms)}`) : p('A reta é vertical: a perpendicular é horizontal, com coeficiente angular 0.')) + contaPontoCoef(P, ms, nome);
  return p('Retas paralelas têm o mesmo coeficiente angular.') + mat(`<i>m</i> = ${hF(m)}`) + contaPontoCoef(P, m, nome);
}
export function contaArea(A, B, P, c = 'P') {
  const D = det3(A, B, P), linha = (Q) => `<tr><td>${hF(Q.x)}</td><td>${hF(Q.y)}</td><td>1</td></tr>`;
  const mais = [[A.x, B.y], [A.y, P.x], [B.x, P.y]], menos = [[B.y, P.x], [A.x, P.y], [A.y, B.x]], prod = (l) => l.map(([a, b]) => `${emPar(a)} · ${emPar(b)}`).join(' + ');
  const S = (l) => l.reduce((s, [a, b]) => fSoma(s, fMul(a, b)), Z);
  return mat(`<i>D</i> = <table class="det">${[A, B, P].map(linha).join('')}</table>`)
    + mat(`<i>D</i> = (${prod(mais)}) ${MENOS} (${prod(menos)})`) + mat(`<i>D</i> = ${emPar(S(mais)).replace(/^\((.*)\)$/, '$1')} ${MENOS} ${emPar(S(menos))} = ${hF(D)}`)
    + (D.n === 0n ? p(`O determinante é zero: A, B e ${c} estão alinhados.`) : mat(`Área = ${htmlFrac(`|<i>D</i>|`, 2)} = ${htmlFrac(hF(fAbs(D)), 2)}${fMul(D, F(1, 2)).d === 1n ? ` = ${hF(fAbs(fMul(D, F(1, 2))))}` : ''}`));
}
export function contaDuas(r, s) {
  const d = duasRetas(r, s), mr = angular(r), ms = angular(s), t = [];
  const eM = (m) => (m ? hF(m) : 'não existe');
  t.push(mat(`<i>m</i><sub>r</sub>${mr ? ' = ' : ' '}${eM(mr)}, <i>m</i><sub>s</sub>${ms ? ' = ' : ' '}${eM(ms)}`));
  if (d.pos === 'coincidentes') return t.join('') + p('As duas equações gerais são a mesma: é uma reta só.');
  if (d.pos === 'paralelas') return t.join('') + p(`${mr ? 'Os coeficientes angulares são iguais' : 'As duas são verticais'}, e as retas são diferentes: paralelas.`) + p('A distância entre elas sai de um ponto qualquer de uma até a outra.') + contaPontoReta(doisPontos(s)[0], r).replace('Ponha as coordenadas do ponto em', `Ponha o ponto ${hPar(doisPontos(s)[0])} de s em`);
  if (d.pos === 'perpendiculares') t.push(p(mr && ms ? `O produto dos coeficientes angulares é ${MENOS}1: as retas são perpendiculares.` : 'Uma é vertical e a outra é horizontal: são perpendiculares.'));
  else t.push(p(mr && ms ? 'Os coeficientes angulares são diferentes: as retas se cruzam em um ponto.' : 'Só uma das retas é vertical: elas se cruzam em um ponto.'));
  return t.join('') + contaSistema(r, s);
}
const hLin = (r) => `${hSoma([[F(r.a), X], [F(r.b), Y]])} = ${hF(F(-r.c))}`;
/** O sistema das duas retas, por adição; quando uma já dá x ou y, só substitui. */
export function contaSistema(r, s) {
  const { ponto: P, D } = duasRetas(r, s), t = [`<p class="mat conta sis"><span>${hLin(r)}</span><span>${hLin(s)}</span></p>`];
  const direta = [r, s].find((q) => !q.a || !q.b);
  if (direta) {
    const outra = direta === r ? s : r, sabe = direta.b ? 'y' : 'x', falta = sabe === 'x' ? 'y' : 'x', cf = F(falta === 'x' ? outra.a : outra.b), ck = F(sabe === 'x' ? outra.a : outra.b);
    t.push(mat(`<i>${sabe}</i> = ${hF(P[sabe])}`));
    if (ck.n === 0n) t.push(mat(`<i>${falta}</i> = ${hF(P[falta])}`));
    else t.push(p('Ponha esse valor na outra equação.') + mat(`${hSoma([[cf, `<i>${falta}</i>`], [fMul(ck, P[sabe]), '']])} = ${hF(F(-outra.c))}, <i>${falta}</i> = ${hF(P[falta])}`));
  } else {
    const g = mdcDe(r.b, s.b), k1 = s.b / g, k2 = -r.b / g, v = (k, q) => ({ a: q.a * k, b: q.b * k, c: q.c * k });
    const [u, w] = k1 < 0n && k2 < 0n ? [v(-k1, r), v(-k2, s)] : [v(k1, r), v(k2, s)], A = u.a + w.a, K = -(u.c + w.c);
    t.push(p('Multiplique as equações para que os termos em <i>y</i> se cancelem e some.') + `<p class="mat conta sis"><span>${hLin(u)}</span><span>${hLin(w)}</span></p>`);
    t.push(mat(`${hSoma([[F(A), X]])} = ${hF(F(K))}${abs(A) === 1n && A > 0n ? '' : `, ${X} = ${hF(P.x)}`}`));
    t.push(p('Volte à equação de r.') + mat(`${hSoma([[fMul(F(r.a), P.x), ''], [F(r.b), Y]])} = ${hF(F(-r.c))}, ${Y} = ${hF(P.y)}`));
  }
  return D === 0n ? '' : t.join('') + mat(`Ponto comum: ${hPar(P)}`);
}
/** Do centro e do raio até a equação geral. */
export function contaCirc(C, R2) {
  const g = hSoma([[UM, X2], [fMul(F(-2), C.x), X], [quad(C.x), ''], [UM, Y2], [fMul(F(-2), C.y), Y], [quad(C.y), '']]);
  return p(`Na forma reduzida, ${nw(`(<i>x</i> ${MENOS} <i>a</i>)<sup>2</sup> + (<i>y</i> ${MENOS} <i>b</i>)<sup>2</sup> = <i>r</i><sup>2</sup>`)}, o centro é (<i>a</i>, <i>b</i>).`) + mat(hCirc(C, R2))
    + (C.x.n === 0n && C.y.n === 0n ? '' : p('Desenvolva os quadrados e leve tudo para o 1º membro.') + mat(`${g} = ${hF(R2)}`)) + mat(hCircGeral(C, R2));
}
/** Da equação geral até o centro e o raio, completando quadrados. */
export function contaCompleta(C, R2) {
  const lado = (l, l2, c) => (c.n === 0n ? l2 : `(${hSoma([[UM, l2], [fMul(F(-2), c), l], [quad(c), '']])})`), G = indep(C, R2);
  const dir = [[fNeg(G), ''], [quad(C.x), ''], [quad(C.y), '']].filter(([f]) => f.n);
  return mat(hCircGeral(C, R2)) + p('Junte os termos de cada letra e some, nos dois lados, o que falta para completar os quadrados.')
    + mat(`${lado(X, X2, C.x)} + ${lado(Y, Y2, C.y)} = ${dir.length ? hSoma(dir) : '0'}`) + mat(hCirc(C, R2)) + mat(`Centro ${hPar(C)}, <i>r</i> = ${raizDe(R2)}`);
}
export function contaLugar(P, C, R2) {
  const d = dist2(P, C), k = lugar(P, C, R2), sinal = k < 0 ? '&lt;' : k > 0 ? '&gt;' : '=';
  const l = (letra, a, b) => (b.n === 0n ? `${emPar(a)}<sup>2</sup>` : `(${hF(a)} ${b.n > 0n ? MENOS : '+'} ${hF(fAbs(b))})<sup>2</sup>`);
  return p('Ponha as coordenadas de P no 1º membro da equação reduzida e compare com <i>r</i><sup>2</sup>.') + mat(`${l(X, P.x, C.x)} + ${l(Y, P.y, C.y)} = ${hF(quad(fSub(P.x, C.x)))} + ${hF(quad(fSub(P.y, C.y)))} = ${hF(d)}`)
    + mat(`${hF(d)} ${sinal} ${hF(R2)}`) + p(k < 0 ? 'P está a uma distância do centro menor que o raio: é interno.' : k > 0 ? 'P está a uma distância do centro maior que o raio: é externo.' : 'P está a exatamente um raio do centro: pertence à circunferência.');
}
export function contaTangente(T, C, nome = 'P') {
  const a = fSub(T.x, C.x), m = a.n === 0n ? null : fDiv(fSub(T.y, C.y), a), r = tangenteEm(T, C), mt = angular(r);
  const ini = p(`A tangente é perpendicular ao raio que chega em ${nome}.`);
  if (!m) return ini + p('O raio é vertical: a tangente é horizontal.') + mat(hReduzida(r)) + mat(hGeral(r));
  if (!mt) return ini + p('O raio é horizontal: a tangente é vertical.') + mat(hReduzida(r)) + mat(hGeral(r));
  return ini + mat(`Raio: ${hF(m)}. Tangente: <i>m</i> = ${hF(mt)}`) + contaPontoCoef(T, mt, nome);
}
export function contaRetaCirc(r, C, R2) {
  const q = retaCirc(r, C, R2), k = fCmp(q.d2, R2), sinal = k < 0 ? '&lt;' : k > 0 ? '&gt;' : '=';
  return p('Compare a distância do centro à reta com o raio.') + contaPontoReta(C, r).replace('do ponto em', 'do centro em').replace(/<p>A distância é zero.*?<\/p>/, '')
    + mat(`<i>d</i> ${sinal} <i>r</i> = ${hSap(q.R)}`) + p({ secante: 'A reta passa mais perto que um raio do centro: é secante, com dois pontos comuns.', tangente: 'A distância é igual ao raio: a reta é tangente, com um ponto comum.', externa: 'A reta passa mais longe que um raio do centro: é externa, sem ponto comum.' }[q.pos]);
}
/** Os pontos comuns por substituição, com a equação do 2º grau. */
export function contaPontos(r, C, R2) {
  const q = retaCirc(r, C, R2), m = angular(r), t = [];
  const fim = () => mat(q.pontos.map(hSParAp).join(' e '));
  if (!m) {
    const k = F(-r.c, r.a), v = fSub(R2, quad(fSub(k, C.x)));
    t.push(p(`Na reta, ${nw(`<i>x</i> = ${hF(k)}`)}. Ponha esse valor na equação da circunferência.`), mat(`${menosDe(Y, C.y)} = ${hF(R2)} ${MENOS} ${hF(quad(fSub(k, C.x)))} = ${hF(v)}`));
    return t.join('') + (v.n < 0n ? p('Um quadrado não pode ser negativo: não há ponto comum.') : p(v.n ? 'Tire a raiz, com os dois sinais.' : 'Só um valor de <i>y</i> serve.') + fim());
  }
  const n = linear(r), h = fSub(n, C.y);
  const cf = [fSoma(UM, quad(m)), fMul(F(2), fSub(fMul(m, h), C.x)), fSub(fSoma(quad(C.x), quad(h)), R2)], L = cf[0].d * cf[1].d * cf[2].d;
  let z = cf.map((f) => f.n * (L / f.d)); const g = mdcDe(...z); z = z.map((x) => x / g);
  const [a, b, c] = z, delta = b * b - 4n * a * c;
  t.push(p(`Na reta, ${nw(hReduzida(r))}. Troque o <i>y</i> da circunferência por isso e arrume.`), mat(`${hSoma([[F(a), X2], [F(b), X], [F(c), '']])} = 0`), mat(`Δ = ${b < 0n ? `(${MENOS}${abs(b)})` : b}<sup>2</sup> ${MENOS} 4 · ${a} · ${emPar(F(c))} = ${hF(F(delta))}`));
  if (delta < 0n) return t.join('') + p('Δ é negativo: não há ponto comum.');
  const xs = q.pontos.map((P, i) => `<i>x</i>${q.pontos.length > 1 ? `<sub>${i + 1}</sub>` : ''} = ${hS(P.x)}`).join(' &nbsp; ');
  return t.join('') + mat(xs) + p('Volte à equação da reta para achar o <i>y</i>.') + fim();
}
export { F, fVal, fIgual, fCmp, fSoma, fSub, fMul, fDiv, fNeg, fAbs };
