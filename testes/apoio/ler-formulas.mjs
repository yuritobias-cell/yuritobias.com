/* Lê uma fórmula do jeito que a tela mostra (frações, raízes, potências, log, sen…)
   e devolve uma função de x. */
/** O k das soluções gerais ("x = 30° + k · 360°"): quem lê a fórmula escolhe o valor. */
export const inteiro = { k: 0 };
function toks(h) {
  h = h.replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  let s = h
    .replace(/<span class="fr"><span class="fr-n">/g, '{F')
    .replace(/<\/span><span class="fr-d">/g, '}{G')
    .replace(/<span class="rad">√<span class="rad-b">/g, '{R');
  const out = [];
  const pilha = [];
  for (let i = 0; i < s.length;) {
    const r = s.slice(i);
    let m;
    if (r.startsWith('{F')) {
      out.push('(', '(');
      pilha.push('F');
      i += 2;
    } else if (r.startsWith('}{G')) {
      out.push(')', '/', '(');
      pilha.pop();
      pilha.push('G');
      i += 3;
    } else if (r.startsWith('{R')) {
      out.push('sqrt', '(');
      pilha.push('R');
      i += 2;
    } else if (r.startsWith('</span>')) {
      const t = pilha.pop();
      if (t === 'G') {
        out.push(')', ')');
        i += 14;
      } else if (t === 'R') {
        out.push(')');
        i += 14;
      } else throw Error('span ' + h);
    } else if (r.startsWith('<sup>')) {
      out.push('^', '(');
      i += 5;
    } else if (r.startsWith('</sup>')) {
      out.push(')');
      i += 6;
    } else if (r.startsWith('<sub>')) {
      out.push('_', '(');
      i += 5;
    } else if (r.startsWith('</sub>')) {
      out.push(')');
      i += 6;
    } else if ((m = r.match(/^<\/?[ib]>/))) {
      i += m[0].length;
    } else if ((m = r.match(/^\d+(,\d+)?/))) {
      out.push(+m[0].replace(',', '.'));
      i += m[0].length;
    } else if ((m = r.match(/^(log|sen|cos)/))) {
      out.push(m[0]);
      i += 3;
    } else if (/\s/.test(s[i])) i++;
    else {
      out.push(s[i] === '−' ? '-' : s[i]);
      i++;
    }
  }
  return out;
}
export function le(h) {
  const t = toks(h);
  let i = 0;
  const v = () => t[i],
    come = (x) => {
      if (t[i] !== x) throw Error(`esperava ${x}, veio ${t[i]} em ${h}`);
      i++;
    };
  const soma = () => {
    let a;
    if (v() === '-') {
      i++;
      const b = prod();
      a = (x) => -b(x);
    } else a = prod();
    while (v() === '+' || v() === '-') {
      const s = t[i++] === '+' ? 1 : -1,
        b = prod(),
        c = a;
      a = (x) => c(x) + s * b(x);
    }
    return a;
  };
  const inicio = () => {
    const z = v();
    return typeof z === 'number' || ['(', 'x', 'k', 'π', 'sqrt', 'log', 'sen', 'cos'].includes(z) || (z === '|' && !abs);
  };
  let abs = false;
  const prod = () => {
    let a = pot();
    for (;;) {
      if (v() === '·') {
        i++;
        const b = pot(),
          c = a;
        a = (x) => c(x) * b(x);
      } else if (v() === '/') {
        i++;
        const b = pot(),
          c = a;
        a = (x) => c(x) / b(x);
      } else if (inicio()) {
        const b = pot(),
          c = a;
        a = (x) => c(x) * b(x);
      } else return a;
    }
  };
  const pot = () => {
    const a = atomo();
    if (v() === '^') {
      i++;
      come('(');
      const e = soma();
      come(')');
      return (x) => a(x) ** e(x);
    }
    return a;
  };
  const arg = () => (v() === '(' ? atomo() : pot());
  const atomo = () => {
    const z = t[i++];
    if (typeof z === 'number') return () => z;
    if (z === 'x') return (x) => x;
    if (z === 'k') return () => inteiro.k;
    if (z === 'π') return () => Math.PI;
    if (z === '(') {
      const antes = abs;
      abs = false;
      const a = soma();
      come(')');
      abs = antes;
      return a;
    }
    if (z === '|') {
      abs = true;
      const a = soma();
      abs = false;
      come('|');
      return (x) => Math.abs(a(x));
    }
    if (z === 'sqrt') {
      const a = atomo();
      return (x) => Math.sqrt(a(x));
    }
    if (z === 'sen') {
      const a = arg();
      return (x) => Math.sin(a(x));
    }
    if (z === 'cos') {
      const a = arg();
      return (x) => Math.cos(a(x));
    }
    if (z === 'log') {
      come('_');
      come('(');
      const b = soma();
      come(')');
      const a = arg();
      return (x) => Math.log(a(x)) / Math.log(b(x));
    }
    throw Error('átomo ' + z + ' em ' + h);
  };
  const r = soma();
  if (i !== t.length) throw Error('sobrou ' + t.slice(i).join(' ') + ' em ' + h);
  return r;
}
export const V = (h) => le(h.replace(/^≈ /, ''))(NaN);
export const perto = (a, b, e = 1e-9) => Math.abs(a - b) <= e * Math.max(1, Math.abs(a), Math.abs(b));
export const igualOuAp = (h, v) =>
  h.startsWith('≈')
    ? Math.abs(V(h) - v) <=
      Math.max(Math.abs(v) < 0.01 ? Math.abs(v) * 0.06 : 0.00501, Math.abs(v) >= 1e7 ? Math.abs(v) * 0.0051 : 0) + 1e-12
    : perto(V(h), v);
