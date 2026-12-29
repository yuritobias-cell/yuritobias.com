/* Lê o HTML de uma expressão algébrica: compara por valores em pontos quebrados e
   diz se ainda dá para fatorar. */
export const semTag = (h, cls) => {
  const M = `<span class="${cls}">`;
  let i;
  while ((i = h.lastIndexOf(M)) >= 0) {
    let j = i + M.length,
      n = 1;
    while (n) {
      const a = h.indexOf('<span', j),
        b = h.indexOf('</span>', j);
      if (b < 0) throw new Error('aberto ' + cls);
      if (a >= 0 && a < b) {
        n++;
        j = a + 5;
      } else {
        n--;
        j = b + 7;
      }
    }
    h = h.slice(0, i) + (cls === 'nw' ? h.slice(i + M.length, j - 7) : '') + h.slice(j);
  }
  return h;
};
export const T = (h) =>
  h
    .replace(/<span class="fr"><span class="fr-n">/g, '[')
    .replace(/<\/span><span class="fr-d">/g, ' / ')
    .replace(/<span class="lacuna"><\/span>/g, '___')
    .replace(/<sup>(.*?)<\/sup>/g, '^$1')
    .replace(/<\/span><\/span>/g, ']')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<');
export function js(h) {
  h = semTag(h, 'nw')
    .replace(/&nbsp;/g, ' ')
    .replace(/<\/?b>/g, '')
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/÷/g, '/')
    .replace(/(\d)\.(?=\d{3})/g, '$1');
  let a;
  do {
    a = h;
    h = h.replace(
      /<span class="fr"><span class="fr-n">((?:(?!<span).)*?)<\/span><span class="fr-d">((?:(?!<span).)*?)<\/span><\/span>/g,
      '(($1)/($2))',
    );
  } while (a !== h);
  h = h
    .replace(/<sup>(\d+)<\/sup>/g, '**$1')
    .replace(/<i>(\w)<\/i>/g, '$1')
    .replace(/\s+/g, '');
  h = h
    .replace(/(\*\*\d+)(?=[a-z(])/g, '$1*')
    .replace(/(\d)(?=[a-z(])/g, '$1*')
    .replace(/([a-z])(?=[a-z(])/g, '$1*')
    .replace(/\)(?=[\da-z(])/g, ')*')
    .replace(/([a-z])(?=\d)/g, '$1*');
  h = h.replace(/(^|\()-/g, '$1-1*');
  if (!/^[\da-z.()+\-*/]+$/.test(h) || /[a-z]{2}/.test(h)) throw new Error('sobrou "' + h + '"');
  return h;
}
const memo = new Map();
const L8 = [...'abmnpqxyz'];
export function ev(h, env) {
  const e = js(h);
  let f = memo.get(e);
  if (!f) {
    if (memo.size > 20000) memo.clear();
    f = Function(...L8, 'return ' + e);
    memo.set(e, f);
  }
  const r = f(env.a, env.b, env.m, env.n, env.p, env.q, env.x, env.y, env.z);
  if (typeof r !== 'number') throw new Error('não número');
  return r;
}
export const PTS = [1.37, -2.23, 0.71, 3.19].map((x, i) => {
  const o = {};
  'abcdklmnpqrstuvwxyz'.split('').forEach((l, j) => (o[l] = x + 0.377 * ((j * 7 + i) % 5) + 0.013 * j));
  return o;
});
export const perto = (a, b) => Math.abs(a - b) <= 1e-7 * Math.max(1, Math.abs(a), Math.abs(b));
export const igual = (a, b) => PTS.every((p) => perto(ev(a, p), ev(b, p)));
// coeficientes de um polinômio em 1 letra por interpolação exata (inteiros pequenos)
export function coefs(h, letra, env, grau) {
  const n = grau + 1;
  const xs = Array.from({ length: n }, (_, i) => i - Math.floor(grau / 2));
  const ys = xs.map((x) => ev(h, { ...env, [letra]: x })); // Lagrange -> resolve sistema
  const A = xs.map((x, i) => [...Array.from({ length: n }, (_, k) => x ** k), ys[i]]);
  for (let c = 0; c < n; c++) {
    let p = c;
    for (let r = c + 1; r < n; r++) if (Math.abs(A[r][c]) > Math.abs(A[p][c])) p = r;
    [A[c], A[p]] = [A[p], A[c]];
    for (let r = 0; r < n; r++)
      if (r !== c) {
        const f = A[r][c] / A[c][c];
        for (let k = c; k <= n; k++) A[r][k] -= f * A[c][k];
      }
  }
  const cs = A.map((l, i) => Math.round((l[n] / l[i]) * 1e6) / 1e6);
  while (cs.length > 1 && Math.abs(cs.at(-1)) < 1e-6) cs.pop();
  return cs.map((c) => Math.round(c));
}
const mdc = (a, b) => (b ? mdc(b, a % b) : Math.abs(a));
const divs = (n) => {
  n = Math.abs(n);
  const r = [];
  for (let i = 1; i * i <= n; i++)
    if (n % i === 0) {
      r.push(i);
      if (i * i !== n) r.push(n / i);
    }
  return r;
};
export function redutivel(c) {
  // inteiro c[0..g]; conteúdo ignorado
  const g = c.length - 1;
  if (g <= 1) return false;
  if (c[0] === 0) return true;
  const val = (p, q) => {
    let s = 0;
    for (let i = 0; i <= g; i++) s += c[i] * p ** i * q ** (g - i);
    return s;
  };
  for (const p of divs(c[0])) for (const q of divs(c[g])) if (val(p, q) === 0 || val(-p, q) === 0) return true;
  if (g >= 4) {
    for (const a of divs(c[g]))
      for (const s of divs(c[0]))
        for (const k of [s, -s]) {
          const M = Math.ceil(2 * Math.max(...c.map(Math.abs)));
          for (let b = -Math.min(M, 400); b <= Math.min(M, 400); b++) {
            // divide por a x²+b x+k
            const r = c.slice();
            let ok = true;
            for (let i = g; i >= 2; i--) {
              if (r[i] % a) {
                ok = false;
                break;
              }
              const t = r[i] / a;
              r[i] = 0;
              r[i - 1] -= t * b;
              r[i - 2] -= t * k;
            }
            if (ok && r[0] === 0 && r[1] === 0) return true;
          }
        }
  }
  return false;
}
// quebra "3x(x + 2)(x − 2)²" nos fatores
export function fatores(h) {
  h = semTag(h, 'nw');
  const fs = [];
  let i = 0,
    buf = '';
  while (i < h.length) {
    if (h[i] === '(') {
      let j = i,
        n = 0;
      do {
        if (h[j] === '(') n++;
        if (h[j] === ')') n--;
        j++;
      } while (n);
      if (buf.trim()) fs.push(buf);
      buf = '';
      fs.push(h.slice(i + 1, j - 1));
      const m = h.slice(j).match(/^<sup>\d+<\/sup>/);
      i = j + (m ? m[0].length : 0);
    } else buf += h[i++];
  }
  if (buf.trim()) fs.push(buf);
  return fs;
}
export function porFatorar(h) {
  // devolve o fator que ainda fatora (ou tem número em comum)
  for (const f of fatores(h)) {
    if (/ [+−] /.test(f) === false) continue;
    const ls = [...new Set([...f.matchAll(/<i>(\w)<\/i>/g)].map((m) => m[1]))];
    const grau = (l) =>
      Math.max(1, ...[...f.matchAll(new RegExp('<i>' + l + '</i>(?:<sup>(\\d)</sup>)?', 'g'))].map((m) => +(m[1] ?? 1)));
    const nums = []; // conteúdo
    if (ls.length === 1) {
      const c = coefs(f, ls[0], {}, grau(ls[0]));
      if (c.reduce(mdc, 0) !== 1) return f;
      if (redutivel(c)) return f;
    } else {
      const [p, q] = ls;
      const cs = [1, 2, 3, 5].map((v) => coefs(f, p, { [q]: v }, grau(p)));
      let g = 0;
      for (const [l, o] of [
        [p, q],
        [q, p],
      ])
        for (const v of [0, 1, 2, 3, 5]) g = coefs(f, l, { [o]: v }, grau(l)).reduce(mdc, g);
      if (g !== 1) return f;
      if (
        [
          [p, q],
          [q, p],
        ].every(([a, b]) => grau(a) > 1 && [7, 11, 13, 17].every((v) => redutivel(coefs(f, a, { [b]: v }, grau(a)))))
      )
        return f;
    }
  }
  return null;
}
