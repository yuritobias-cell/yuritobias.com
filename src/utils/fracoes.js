/* Frações exatas de BigInt, para as contas que passam do inteiro seguro do JS (variância,
   interseção de reta e circunferência). Sempre reduzidas, com o sinal no numerador. */
const mdcB = (a, b) => { if (a < 0n) a = -a; if (b < 0n) b = -b; while (b) [a, b] = [b, a % b]; return a; };
export const mdcDe = (...l) => l.reduce(mdcB, 0n);
export function F(n, d = 1n) {
  n = BigInt(n); d = BigInt(d);
  if (d < 0n) { n = -n; d = -d; }
  const g = mdcB(n, d) || 1n;
  return { n: n / g, d: d / g };
}
export const fSoma = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
export const fSub = (a, b) => F(a.n * b.d - b.n * a.d, a.d * b.d);
export const fMul = (a, b) => F(a.n * b.n, a.d * b.d);
export const fDiv = (a, b) => F(a.n * b.d, a.d * b.n);
export const fNeg = (a) => ({ n: -a.n, d: a.d });
export const fAbs = (a) => (a.n < 0n ? { n: -a.n, d: a.d } : a);
export const fCmp = (a, b) => { const x = a.n * b.d - b.n * a.d; return x < 0n ? -1 : x > 0n ? 1 : 0; };
export const fIgual = (a, b) => a.n === b.n && a.d === b.d;
export const fVal = (a) => Number(a.n) / Number(a.d);

export function raizInteira(n) {
  if (n < 2n) return n;
  let x = BigInt(Math.floor(Math.sqrt(Number(n)))) + 1n;
  for (;;) { const y = (x + n / x) / 2n; if (y >= x) return x; x = y; }
}
/** √f: `exata` é a fração quando a raiz é racional; `v` é sempre o valor aproximado. */
export function raiz(f) {
  const a = raizInteira(f.n), b = raizInteira(f.d);
  return { q: f, exata: a * a === f.n && b * b === f.d ? F(a, b) : null, v: Math.sqrt(fVal(f)) };
}
