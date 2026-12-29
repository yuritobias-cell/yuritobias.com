/* Lê o HTML das progressões: cada expressão vira conta de JavaScript. */
import { T } from './ler-sistemas.mjs';
export { T };
// tira os <span class="nw">, que só servem para a quebra de linha
export function semNw(h) {
  const M = '<span class="nw">';
  let i;
  while ((i = h.lastIndexOf(M)) >= 0) {
    let j = i + M.length,
      n = 1;
    while (n) {
      const a = h.indexOf('<span', j),
        b = h.indexOf('</span>', j);
      if (b < 0) throw new Error('nw aberto');
      if (a >= 0 && a < b) {
        n++;
        j = a + 5;
      } else {
        n--;
        j = b + 7;
      }
    }
    h = h.slice(0, i) + h.slice(i + M.length, j - 7) + h.slice(j);
  }
  return h;
}
export function paraJs(h) {
  h = h
    .replace(/&nbsp;/g, ' ')
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/<\/?b>/g, '')
    .replace(/R\$ ?/g, '');
  h = h
    .replace(/(\d{1,3})((?:\.\d{3})+)(?!\d)/g, (m, a, b) => a + b.replace(/\./g, ''))
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/(\d+(?:\.\d+)?)%/g, '($1/100)');
  h = h.replace(/<i>a<\/i><sub>(.*?)<\/sub>/g, 'A($1)').replace(/S<sub>(.*?)<\/sub>/g, 'S($1)');
  h = h.replace(/<i>(\w)<\/i>/g, '$1');
  let a;
  do {
    a = h;
    h = h
      .replace(
        /<span class="fr"><span class="fr-n">((?:(?!<span).)*?)<\/span><span class="fr-d">((?:(?!<span).)*?)<\/span><\/span>/g,
        '(($1)/($2))',
      )
      .replace(/<sup>((?:(?!<s).)*?)<\/sup>/g, '**($1)')
      .replace(/<span class="rad">√<span class="rad-b">((?:(?!<span).)*?)<\/span><\/span>/g, '(Math.sqrt($1))');
  } while (a !== h);
  h = h
    .replace(/\s+/g, '')
    .replace(/(\d|\))(?=[nrqxASm(])/g, '$1*')
    .replace(/([nrqx])(?=[(AS])/g, '$1*');
  h = h.replace(/(^|\()-/g, '$1-1*');
  if (/[^\dnrqxASMathsqm.()+\-*/]/.test(h) || h === '') throw new Error('sobrou "' + h + '"');
  return h;
}
const memo = new Map();
export function ev(h, env = {}) {
  const e = paraJs(h);
  let f = memo.get(e);
  if (!f) {
    if (memo.size > 30000) memo.clear();
    f = Function('n', 'r', 'q', 'x', 'A', 'S', 'return ' + e);
    memo.set(e, f);
  }
  const v = f(env.n, env.r, env.q, env.x, env.A, env.S);
  if (typeof v !== 'number' || Number.isNaN(v)) throw new Error('NaN em ' + e);
  return v;
}
export const perto = (a, b) => Math.abs(a - b) <= 1e-8 * Math.max(1, Math.abs(a), Math.abs(b));
// tupla "(a, b, c, …)" fora das frações
export const termos = (s) =>
  s
    .replace(/^\(|\)$/g, '')
    .split(', ')
    .filter((t) => t !== '…');
export const seqDe = (html) => {
  const m = html.match(/<span class="seq">\((.*?)\)<\/span>(?=[^<]*(?:<(?!\/span>)|$))/);
  return m ? m[1].split(', ').filter((t) => t !== '…') : null;
};
export function progressao(prog, a1, k) {
  const A = (n) => (prog === 'pa' ? a1 + (n - 1) * k : a1 * k ** (n - 1));
  const S = (n) => {
    let s = 0;
    for (let i = 1; i <= n; i++) s += A(i);
    return s;
  };
  return { A, S, r: prog === 'pa' ? k : NaN, q: prog === 'pg' ? k : NaN };
}
// confere uma linha do gabarito: toda cadeia de igualdades numa mesma linha
export function linhaOk(h, env) {
  let n = 0;
  for (const parte of h.split(/ ?&nbsp;(?:⟹|⇒)&nbsp; ?| ?&nbsp;&nbsp; ?(?:e ?&nbsp;&nbsp; ?)?/)) {
    const k = parte.split(/ = /);
    if (k.length < 2) continue;
    const v = k.map((z) => ev(z, env));
    for (let i = 1; i < v.length; i++) {
      n++;
      if (!perto(v[0], v[i])) return { ok: false, n, v };
    }
  }
  return { ok: true, n };
}
