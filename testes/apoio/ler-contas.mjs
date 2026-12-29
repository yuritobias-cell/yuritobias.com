/* Lê as contas dos geradores como o aluno as vê e refaz cada uma: racionais exatos, o HTML
   virando texto e um avaliador próprio, sem usar os do site. */
/* --- racionais, sem usar os do site ---------------------------------------- */
export const md = (a, b) => (b ? md(b, a % b) : Math.abs(a));
export const q = (n, d = 1) => {
  if (!d || !Number.isSafeInteger(n) || !Number.isSafeInteger(d)) throw new Error(`fração inválida ${n}/${d}`);
  const g = md(n, d) || 1,
    s = d < 0 ? -1 : 1;
  return [(s * n) / g, (s * d) / g];
};
export const mais = (a, b) => q(a[0] * b[1] + b[0] * a[1], a[1] * b[1]),
  op = (a) => [-a[0], a[1]];
export const vez = (a, b) => q(a[0] * b[0], a[1] * b[1]),
  inv = (a) => q(a[1], a[0]);
export const ig = (a, b) => a[0] === b[0] && a[1] === b[1],
  v = (a) => a[0] / a[1];

/* --- do HTML para texto: {n¦d} é fração, ^k é expoente, □ é lacuna --------- */
export const T = (h) =>
  h
    .replace(/<svg.*?<\/svg>/gs, '')
    .replace(/<\/?i>/g, '')
    .replace(/<span class="(?:lacuna|caixa)[^"]*"><\/span>/g, '□')
    .replace(
      /<span class="nw misto">(\d+)<span class="fr"><span class="fr-n">(\d+)<\/span><span class="fr-d">(\d+)<\/span><\/span><\/span>/g,
      '($1 + {$2¦$3})',
    )
    .replace(/<span class="fr"><span class="fr-n">([^<]*)<\/span><span class="fr-d">([^<]*)<\/span><\/span>/g, '{$1¦$2}')
    .replace(/<sup>(\d+)<\/sup>/g, '^$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/−/g, '-')
    .replace(/\s+/g, ' ')
    .trim();

/* --- o avaliador: soma > produto > potência > número, ( ), [ ], | |, 35% e x -------- */
export function avalia(txt, x) {
  const t = txt.match(/\d{1,3}(?:\.\d{3})+(?!\d)(?:,\d+)?|\d+(?:,\d+)?|\S/g) ?? [];
  let i = 0;
  const pede = (c) => {
    if (t[i++] !== c) throw new Error(`esperava ${c} em "${txt}"`);
  };
  const numero = (s) => {
    const [a, b = ''] = s.replace(/\./g, '').split(',');
    return q(Number(a + b), 10 ** b.length);
  };
  const atomo = () => {
    const c = t[i++];
    if (c === '(' || c === '[' || c === '|') {
      const r = soma();
      pede({ '(': ')', '[': ']', '|': '|' }[c]);
      return c === '|' ? [Math.abs(r[0]), r[1]] : r;
    }
    if (c === '{') {
      const a = soma();
      pede('¦');
      const b = soma();
      pede('}');
      return vez(a, inv(b));
    }
    if (/^\d/.test(c ?? '')) return t[i] === '%' ? (i++, vez(numero(c), q(1, 100))) : numero(c);
    if (c === 'x' && x) return x;
    throw new Error(`não li "${txt}"`);
  };
  const potencia = () => {
    let r = atomo();
    if (t[i] === '^') {
      const k = Number(t[i + 1]);
      i += 2;
      let p = [1, 1];
      for (let j = 0; j < k; j++) p = vez(p, r);
      r = p;
    }
    return r;
  };
  const produto = () => {
    let r = potencia();
    while (t[i] === '·' || t[i] === '÷') r = t[i++] === '·' ? vez(r, potencia()) : vez(r, inv(potencia()));
    return r;
  };
  const soma = () => {
    let r = [0, 1],
      s = 1;
    if (t[i] === '-') {
      s = -1;
      i++;
    }
    r = produto();
    if (s < 0) r = op(r);
    while (t[i] === '+' || t[i] === '-') r = t[i++] === '+' ? mais(r, produto()) : mais(r, op(produto()));
    return r;
  };
  const r = soma();
  if (i !== t.length) throw new Error(`sobrou texto em "${txt}"`);
  return r;
}
/** Uma corrente "a = b = c" com todos os lados iguais; devolve o valor. */
export function corrente(txt, x) {
  const p = txt
    .split('=')
    .map((x) => x.trim())
    .filter(Boolean)
    .map((lado) => avalia(lado, x));
  if (!p.length || p.some((y) => !ig(y, p[0]))) throw new Error(`igualdade falsa: ${txt}`);
  return p[0];
}
