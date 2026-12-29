/* ==========================================================================
   O motor da busca do site: recebe o índice (ver busca.ts) e uma consulta e
   devolve o que casa, em ordem, com os trechos a destacar.

   Vanilla JS, sem DOM — dá para testar no Node. A página /busca cuida do campo
   e dos resultados. Cada palavra digitada procura, nesta ordem:

   1. ela mesma, no plural ou no singular, no começo de outra ou dentro dela;
   2. os sinônimos de src/data/sinonimos.json;
   3. só se não achou nada no site inteiro, a palavra conhecida mais parecida
      (erro de digitação).

   Todo termo da consulta tem de aparecer no item. O que casa no título vale
   mais que o resto, e a palavra igual vale mais que a parecida.
   ========================================================================== */

/** Sem acento e em minúsculas, com o mesmo comprimento: as posições continuam
    batendo com o texto original, e é isso que deixa destacar o trecho. */
export const simples = (s) => s
  .replace(/[À-ɏ]/g, (c) => c.normalize('NFD')[0])
  .replace(/[º°ª×]/g, (c) => (c === 'ª' ? 'a' : c === '×' ? 'x' : 'o'))
  .toLowerCase();

/* --- a palavra e as suas formas --------------------------------------------- */
const ORDINAIS = { primeir: 1, segund: 2, terceir: 3, quart: 4, quint: 5, sext: 6, setim: 7, oitav: 8, non: 9 };
const VAZIAS = new Set(('a o as os um uma uns umas de do da dos das e ou em no na nos nas para pra por pelo pela '
  + 'com sem que se ao aos como sobre entre').split(' '));

/** Forma única da palavra: número no lugar do ordinal e singular no do plural. */
export function canonica(w) {
  if (/^\d+[oa]?$/.test(w)) return w.replace(/[oa]$/, '');
  if (w === 'tres') return '3';
  const ordinal = /^(.+)[oa]$/.exec(w);
  if (ordinal && ORDINAIS[ordinal[1]]) return String(ORDINAIS[ordinal[1]]);
  if (w.length < 4 || !w.endsWith('s') || w.endsWith('ss')) return w;
  if (/(oes|aes|aos)$/.test(w)) return `${w.slice(0, -3)}ao`;
  if (/[aeou]is$/.test(w)) return w.endsWith('eis') ? `${w.slice(0, -3)}el` : `${w.slice(0, -2)}l`;
  if (w.endsWith('ns')) return `${w.slice(0, -2)}m`;
  if (/[rz]es$/.test(w) || w === 'meses') return w.slice(0, -2);
  return w.slice(0, -1);
}
/** "quadrático" e "quadrática", "fácil" e "fáceis" ("facel"). */
const semGenero = (c) => (c.length < 5 ? c : c.replace(/il$/, 'el').replace(/[aeo]$/, ''));
/** "fatorar", "fatoração" e "sorteador" → a parte que não muda; null se curta demais. */
function radical(w) {
  const r = w.replace(/(acao|acoes|adora?s?|ando|endo|indo|ar|er|ir)$/, '');
  return r !== w && r.length >= 5 ? r : null;
}
/** Como a palavra soa: é o que aproxima "porsentagem", "equassão" e "bascara". */
export const som = (w) => w
  .replace(/ph/g, 'f').replace(/ch/g, 'x').replace(/h/g, '')
  .replace(/s?c(?=[eiy])|ss|z|xc(?=[ei])/g, 's').replace(/qu(?=[eiy])|[qk]/g, 'c').replace(/g(?=[eiy])/g, 'j')
  .replace(/y/g, 'i').replace(/w/g, 'v').replace(/n(?=[^aeiou])/g, 'm')
  .replace(/(.)\1+/g, '$1');

/** Quantas letras trocar, pôr, tirar ou inverter para ir de a até b. */
export function distancia(a, b, teto = 3) {
  if (Math.abs(a.length - b.length) > teto) return teto + 1;
  let antes = [], linha = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const nova = [i];
    for (let j = 1; j <= b.length; j++) {
      nova[j] = Math.min(linha[j] + 1, nova[j - 1] + 1, linha[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) nova[j] = Math.min(nova[j], antes[j - 2] + 1);
    }
    [antes, linha] = [linha, nova];
  }
  return linha[b.length];
}

/** As palavras de um texto, com o lugar de cada uma. */
const palavras = (texto) => [...simples(texto).matchAll(/%|[a-z0-9]+(?:['’][a-z0-9]+)*/g)].map((m) => {
  // "d'água" é uma palavra só, como em "dagua"; "%" se lê "porcentagem"
  const w = m[0] === '%' ? 'porcentagem' : m[0].replace(/['’]/g, '');
  const i = m.index, j = i + m[0].length;
  return { w, i, j, c: canonica(w), escrita: texto.slice(i, j).toLowerCase() };
});

const ehNumero = (c) => /^\d+$/.test(c);
/** As palavras que contam numa frase. O "em" fica depois de número: "3º EM". */
function uteis(texto) {
  const l = palavras(texto);
  const u = l.filter((p, i) => !VAZIAS.has(p.w) || (p.w === 'em' && i > 0 && ehNumero(l[i - 1].c)));
  return u.length ? u : l;
}

/* --- quanto a palavra digitada casa com uma palavra do texto ----------------- */
/** [nota, tamanho do destaque]; destaque 0 é a palavra inteira. */
function compara(t, w, c) {
  if (w === t.w) return [1, 0];
  if (c === t.c) return [0.95, 0];
  if (VAZIAS.has(w)) return null;
  if (ehNumero(t.c)) return t.w.length > 2 && w.startsWith(t.w) ? [0.9, t.w.length] : null;
  if (w.startsWith(t.w)) return [0.9, t.w.length];
  if (t.c.length >= 5 && semGenero(c) === semGenero(t.c)) return [0.8, 0];
  const r = radical(t.w);
  if (r && w.startsWith(r)) return [0.7, 0];
  return t.w.length >= 4 && w.includes(t.w) ? [0.5, t.w.length] : null;
}

const PESO = { t: 100, c: 20, x: 20, d: 10 };
const PRIMEIRA = 20;       // a mais, quando casa logo no começo do título
const SINONIMO = 0.55;

/**
 * Prepara o índice e devolve a função de busca.
 * `itens`: { t, d, u, s, c?, x?, p?, b? }, de busca.ts. `sinonimos`: os grupos `iguais`
 * servem um pelo outro; em `levam`, a chave leva às frases da lista, sem volta.
 * @param {any[]} itens
 * @param {{ iguais: string[][], levam: Record<string, string[]> }} [sinonimos]
 */
export function criaBusca(itens, sinonimos = { iguais: [], levam: {} }) {
  const fichas = itens.map((item) => ({
    item, campos: Object.keys(PESO).filter((k) => item[k]).map((k) => ({ k, ps: palavras(item[k]) })),
  }));
  const vocabulario = new Map();     // palavra → [forma única, em quantos lugares aparece, com acento]
  const conhece = (p, n) => {
    const [, antes = 0, escrita = p.escrita] = vocabulario.get(p.w) ?? [];
    vocabulario.set(p.w, [p.c, antes + n, escrita]);
  };
  for (const f of fichas) for (const { ps } of f.campos) ps.forEach((p) => conhece(p, 1));

  /* Frase → as frases que servem no lugar dela. */
  const chave = (ps) => ps.map((p) => p.c).join(' ');
  const trocas = new Map();
  const liga = (de, para) => {
    const k = chave(uteis(de));
    trocas.set(k, [...(trocas.get(k) ?? []), ...para.filter((f) => chave(uteis(f)) !== k).map(uteis)]);
  };
  for (const g of sinonimos.iguais) g.forEach((f) => liga(f, g));
  for (const [de, para] of Object.entries(sinonimos.levam)) liga(de, para);
  const maior = Math.max(1, ...[...trocas.keys()].map((k) => k.split(' ').length));
  /* As palavras dos sinônimos também corrigem: "logarítimo" → "logaritmo". */
  const soSinonimo = new Set();
  for (const f of [...sinonimos.iguais.flat(), ...Object.keys(sinonimos.levam)]) {
    for (const p of uteis(f)) if (!vocabulario.has(p.w)) { soSinonimo.add(p.w); conhece(p, 0); }
  }

  /** Tudo o que uma palavra digitada casa no site: palavra → [nota, destaque]. */
  const memoria = new Map();
  function casam(t) {
    if (memoria.has(t.w)) return memoria.get(t.w);
    let m = new Map();
    for (const [w, [c]] of vocabulario) {
      const n = !soSinonimo.has(w) && compara(t, w, c);
      if (n) m.set(w, n);
    }
    /* Sigla que tem sinônimo não puxa as palavras que só começam igual: PA não é "Para". */
    if (t.w.length === 1 || (t.w.length <= 3 && trocas.has(t.c))) m = new Map([...m].filter(([, [n]]) => n >= 0.95));
    if (memoria.size > 500) memoria.clear();
    memoria.set(t.w, m);
    return m;
  }

  /** A palavra conhecida mais parecida, ou null se nenhuma estiver perto. */
  function corrige(t) {
    if (t.w.length < 5 || /\d/.test(t.w)) return null;
    const teto = t.c.length >= 9 ? 2 : 1, s = som(t.w);
    let melhor = null;
    for (const [w, [, n, escrita]] of vocabulario) {
      if (w.length < 4 || VAZIAS.has(w)) continue;
      const sw = som(w);
      if (sw[0] !== s[0]) continue;
      const cheia = Math.min(distancia(t.w, w, teto), distancia(s, sw, teto) + 0.1);
      /* Ainda digitando: compara com o começo da palavra. */
      const comeco = t.w.length >= 6 && w.length > t.w.length + 1 ? distancia(t.w, w.slice(0, t.w.length), 1) + 0.5 : 9;
      const d = Math.min(cheia, comeco);
      /* Empate: ganha a mais comum no site. */
      if (d <= teto + 0.5 && (!melhor || d < melhor.d || (d === melhor.d && n > melhor.n))) melhor = { d, n, w, escrita };
    }
    return melhor && { w: melhor.w, c: canonica(melhor.w), escrita: melhor.escrita };
  }

  /* Número curto anda junto da palavra seguinte: em "2º grau", o 2 não pode vir de "2º EM". */
  function pedacos(ps, soltos) {
    const l = [];
    for (let i = 0; i < ps.length; i++) {
      const par = !soltos && ehNumero(ps[i].c) && ps[i].c.length < 3 && ps[i + 1];
      l.push(par ? [ps[i], ps[++i]] : [ps[i]]);
    }
    return l;
  }

  /** Onde a sequência aparece num campo: [{ nota, primeira, marcas }]. */
  function lugares(campo, seq, casa) {
    const l = [], { ps } = campo;
    for (let i = 0; i < ps.length; i++) {
      let k = i, nota = 1;
      const marcas = [];
      for (const t of seq) {
        while (k > i && k < ps.length && VAZIAS.has(ps[k].w) && !casa(t, ps[k])) k++;
        const n = k < ps.length && casa(t, ps[k]);
        if (!n) { nota = 0; break; }
        nota = Math.min(nota, n[0]);
        const ini = n[1] ? ps[k].i + ps[k].w.indexOf(t.w) : ps[k].i;
        marcas.push([ini, n[1] ? Math.min(ini + n[1], ps[k].j) : ps[k].j]);
        k++;
      }
      if (nota) l.push({ nota, primeira: i === 0, marcas });
    }
    return l;
  }
  const digitada = (t, p) => casam(t).get(p.w);
  const parecida = (t, p) => (p.c === t.c || (t.c.length >= 5 && semGenero(p.c) === semGenero(t.c)) ? [1, 0] : null);

  /** Soma, por campo, o melhor lugar em que a sequência aparece; anota os destaques. */
  function pontua(ficha, seq, casa, marcas) {
    let total = 0;
    for (const campo of ficha.campos) {
      const l = lugares(campo, seq, casa);
      if (!l.length) continue;
      total += Math.max(...l.map((x) => x.nota * PESO[campo.k] + (campo.k === 't' && x.primeira ? PRIMEIRA : 0)));
      (marcas[campo.k] ??= []).push(...l.flatMap((x) => x.marcas));
    }
    return total * seq.length;
  }

  /** Quebra a consulta em unidades: a frase mais longa que tem sinônimo, ou a palavra. */
  function unidades(ps, soltos) {
    const l = [];
    for (let i = 0; i < ps.length;) {
      let n = Math.min(maior, ps.length - i);
      while (n > 1 && !trocas.has(chave(ps.slice(i, i + n)))) n--;
      /* "2" sozinho não leva o "grau" embora: o par fica na mesma unidade. */
      if (n === 1 && !soltos && ehNumero(ps[i].c) && ps[i].c.length < 3 && ps[i + 1]) n = 2;
      const parte = ps.slice(i, i + n);
      l.push({ pedacos: pedacos(parte, soltos), trocas: trocas.get(chave(parte)) ?? [] });
      i += n;
    }
    return l;
  }

  function procura(ps, soltos) {
    const us = unidades(ps, soltos), achados = [];
    for (const ficha of fichas) {
      const marcas = {};
      let total = 0;
      for (const u of us) {
        const proprias = {}, notas = u.pedacos.map((seq) => pontua(ficha, seq, digitada, proprias));
        let ponto = notas.every(Boolean) ? notas.reduce((a, b) => a + b) : 0;
        if (ponto) for (const k in proprias) (marcas[k] ??= []).push(...proprias[k]);
        const tamanho = u.pedacos.flat().length;
        for (const outra of u.trocas) {
          const n = pontua(ficha, outra, parecida, marcas);
          ponto = Math.max(ponto, (n / outra.length) * tamanho * SINONIMO);
        }
        if (!ponto) { total = 0; break; }
        total += ponto;
      }
      if (total) achados.push({ item: ficha.item, p: total * (ficha.item.b ?? 1), marcas });
    }
    return achados.sort((a, b) => b.p - a.p || a.item.t.localeCompare(b.item.t, 'pt-BR'));
  }

  /**
   * Busca: `achados` são { item, p, marcas }, com marcas = { campo: [[início, fim]] };
   * `corrigida` é a consulta com as palavras acertadas, ou '' se não precisou.
   */
  return function busca(consulta) {
    const ps = uteis(consulta);
    if (!ps.length) return { achados: [], corrigida: '' };
    const trocadas = [];
    const certas = ps.map((t) => {
      if (casam(t).size || trocas.has(t.c)) return t;
      const outra = corrige(t);
      if (outra) trocadas.push([t, outra.escrita]);
      return outra ?? t;
    });
    let achados = procura(certas, false);
    if (!achados.length) achados = procura(certas, true);
    if (!achados.length) {
      /* "20% de desconto", "15 questões de fração": a quantidade não precisa aparecer. */
      const semConta = certas.filter((p, i) => !/^\d{1,3}$/.test(p.w) || (p.w.length < 2 && ps[i + 1]?.escrita !== '%'));
      if (semConta.length && semConta.length < certas.length) achados = procura(semConta, false);
    }
    if (!trocadas.length || !achados.length) return { achados, corrigida: '' };
    /* De trás para a frente, para as posições das outras não mudarem. */
    const corrigida = trocadas.reduceRight((s, [t, escrita]) => s.slice(0, t.i) + escrita + s.slice(t.j), consulta);
    return { achados, corrigida };
  };
}

/** Junta os destaques que se encostam, em ordem. */
export function emOrdem(marcas = []) {
  const l = [];
  for (const [i, j] of [...marcas].sort((a, b) => a[0] - b[0] || b[1] - a[1])) {
    if (l.length && i <= l.at(-1)[1]) l.at(-1)[1] = Math.max(l.at(-1)[1], j);
    else l.push([i, j]);
  }
  return l;
}
