/* Lê o HTML de um sistema e o transforma em conta — nada do gerador é usado aqui. */
export const T = (h) =>
  h
    .replace(/<span class="fr"><span class="fr-n">/g, '[')
    .replace(/<\/span><span class="fr-d">/g, '/')
    .replace(/<\/span><\/span>/g, ']')
    .replace(/<span class="eq">/g, ' ; ')
    .replace(/<sup>(.*?)<\/sup>/g, '^$1')
    .replace(/<sub>(.*?)<\/sub>/g, '_$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
export function js(h) {
  h = h
    .replace(/&nbsp;/g, ' ')
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/<b>|<\/b>/g, '');
  h = h.replace(/<i>(\w)<\/i>/g, '$1').replace(/<sup>(\d+)<\/sup>/g, '**$1');
  let a;
  do {
    a = h;
    h = h
      .replace(
        /<span class="fr"><span class="fr-n">((?:(?!<span).)*?)<\/span><span class="fr-d">((?:(?!<span).)*?)<\/span><\/span>/g,
        '(($1)/($2))',
      )
      .replace(/<span class="rad">√<span class="rad-b">((?:(?!<span).)*?)<\/span><\/span>/g, '(Math.sqrt($1))');
  } while (a !== h);
  h = h.replace(/\s+/g, '').replace(/(\d|\)|[xyztm])(?=[xyztm(])/g, '$1*');
  if (/[<>|√=]/.test(h) || /[^xyztm\d.()+\-*/Mathsqr]/.test(h)) throw new Error('sobrou ' + h);
  return h;
}
const memo = new Map();
export const fn = (h) => {
  const e = js(h);
  if (!memo.has(e)) {
    if (memo.size > 20000) memo.clear();
    memo.set(e, Function('x', 'y', 'z', 't', 'm', 'return ' + (e || '0')));
  }
  return memo.get(e);
};
export const eqs = (html) => {
  const out = [];
  const re = /<span class="eq">/g;
  let m;
  while ((m = re.exec(html))) {
    let i = m.index + m[0].length,
      n = 1;
    const k = i;
    while (n) {
      const a = html.indexOf('<span', i),
        b = html.indexOf('</span>', i);
      if (a >= 0 && a < b) {
        n++;
        i = a + 5;
      } else {
        n--;
        i = b + 7;
      }
    }
    out.push(html.slice(k, i - 7));
  }
  return out;
};
export const lado = (e) => {
  const k = e.split(' = ');
  if (k.length !== 2) throw new Error('igualdades ' + T(e));
  const A = fn(k[0]),
    B = fn(k[1]);
  return (...v) => A(...v) - B(...v);
};
export function linear(f, n, m = 0) {
  const z = [0, 0, 0];
  const t = -f(...z, 0, m);
  const c = [];
  for (let i = 0; i < n; i++) {
    const v = [0, 0, 0];
    v[i] = 1;
    c.push(f(...v, 0, m) + t);
  }
  return { c, t };
}
const E = 1e-7;
export function posto(M) {
  M = M.map((l) => l.slice());
  let r = 0;
  for (let c = 0; c < M[0].length && r < M.length; c++) {
    let p = r;
    for (let i = r; i < M.length; i++) if (Math.abs(M[i][c]) > Math.abs(M[p][c])) p = i;
    if (Math.abs(M[p][c]) < E) continue;
    [M[r], M[p]] = [M[p], M[r]];
    for (let i = 0; i < M.length; i++)
      if (i !== r) {
        const k = M[i][c] / M[r][c];
        M[i] = M[i].map((x, j) => x - k * M[r][j]);
      }
    r++;
  }
  return r;
}
export function classifica(L) {
  const a = posto(L.map((l) => l.c)),
    b = posto(L.map((l) => [...l.c, l.t]));
  return a < b ? 'si' : a === L[0].c.length ? 'spd' : 'spi';
}
