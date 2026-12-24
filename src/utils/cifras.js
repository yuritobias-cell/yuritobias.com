/* As cifras do cifrador. Sem DOM: cada uma recebe o texto e as opções e devolve a ficha
   descrita em dados, que a página desenha.

   Uma ficha é { blocos, chave, regra, instrucao, avisos }:
     blocos  [{ tipo:'linhas', linhas }]   linhas → palavras → unidades
               unidade cifrada: { c: texto claro, f: figura, k?: letra da palavra-chave }
               o que não se cifra (pontuação, algarismos): { p: texto }
             [{ tipo:'matriz', … }] e [{ tipo:'colunas', … }]
     figura  { t:'txt'|'emoji'|'svg', v, txt }   (`txt` é o que vai para "copiar texto cifrado")
     chave   { tipo:'cartoes'|'alfabeto'|'quadro'|'tabula'|'casinha', … } ou null
     regra   frase da dica, ou '' */
import { silabar } from './silabas.js';

export const ALFABETO = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'];
const mod = (a, n) => ((a % n) + n) % n;
const menos = (v) => String(v).replace('-', '−');

/* ---------- sorteio com semente ---------- */
function xmur3(str) {
  let h = 1779033703 ^ str.length;
  for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
  return () => { h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return (h ^= h >>> 16) >>> 0; };
}
export function sorteador(semente) {
  let a = xmur3(`shuffle:${semente}`)();
  return () => {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function embaralha(lista, semente) {
  const rng = sorteador(semente), a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const entre = (rng, a, b) => a + Math.floor(rng() * (b - a + 1));
const um = (rng, l) => l[Math.floor(rng() * l.length)];

/* ---------- figuras ----------
   Cada item é um grupo de figuras parecidas. O sorteio só repete um grupo depois de usar
   todos os outros: numa chave curta não caem duas flores, nem duas estrelas. */
const EMOJIS = [
  '🐶🐺🦊', '🐹🐰🐻🐼🐨🐯', '🐷', '🐸', '🐵', '🐔🐤', '🦉', '🐴🦄🐎', '🐝🐞', '🐛🐍', '🦋', '🐌', '🐙', '🦀', '🐠🐬🐳🦈', '🦒', '🐐🐑', '🦔', '🦕🦖',
  '🍐', '🍊🍋🍑🥭', '🍉', '🍒', '🥕', '🌽', '🍄', '🥐🥨', '🍕', '🍩🍪', '🎂🧁', '🍫', '🍬🍭', '🍿',
  '🌵', '🌳🌴', '🌱🍀🍁', '🌷🌻🌸💐', '⭐', '🌈', '🌙', '❄️', '⛄', '💧🌊',
  '⚽🏀🎾', '🎯', '🧩', '🎈', '🎁', '🔔', '🎺', '🎸🎻', '🥁', '🎹', '🚗🚌🚂', '🚲', '✈️', '🚀', '🚁', '⛵',
  '🏰', '⛺', '🎡🎠', '🧸', '🎨', '✏️', '📚', '🔑', '⏰', '🪁', '🌂', '🕯️', '🥇', '💎', '🎳',
].map((g) => [...new Intl.Segmenter('pt', { granularity: 'grapheme' }).segment(g)].map((s) => s.segment));
const SIMBOLOS = [
  '★✪✮✯✰', '☆✩✫✬✭', '✦', '✧', '✶✷✸✹✺', '✿❀❁❃', '❂❇❈❉❊❋', '❄❅❆', '●', '○', '◆', '◇', '■', '□', '▲', '△', '▼', '▽', '◀', '▶',
  '♠', '♣', '♥', '♦', '♩♪', '♫♬', '♔♕', '♖', '♗', '♘', '♙', '♚♛', '♜', '♝', '♞', '♟', '⚀', '⚁', '⚂', '⚃', '⚄', '⚅',
  '☀', '☁', '☂', '☃', '☘', '☯', '☮', '⚓', '⌂', '✈', '✉', '✂', '✎',
].map((g) => [...g].map((s) => s + '\uFE0E'));   // U+FE0E pede o glifo em preto, não a versão colorida

/* Formas desenhadas aqui: saem iguais em qualquer computador e em preto e branco.
   [contorno, centro da bolinha] numa caixa de 40 × 40. */
const reg = (n, r = 16, cy = 20, giro = -90) => 'M' + Array.from({ length: n }, (_, i) => {
  const t = ((giro + (360 * i) / n) * Math.PI) / 180;
  return `${(20 + r * Math.cos(t)).toFixed(1)} ${(cy + r * Math.sin(t)).toFixed(1)}`;
}).join('L') + 'Z';
const estrela = 'M' + Array.from({ length: 10 }, (_, i) => {
  const r = i % 2 ? 7.4 : 18, t = ((-90 + 36 * i) * Math.PI) / 180;
  return `${(20 + r * Math.cos(t)).toFixed(1)} ${(21.5 + r * Math.sin(t)).toFixed(1)}`;
}).join('L') + 'Z';
const FORMAS = [
  ['círculo', 'M4 20a16 16 0 1 0 32 0a16 16 0 1 0-32 0Z', 20, 20],
  ['quadrado', 'M6 6H34V34H6Z', 20, 20],
  ['triângulo', 'M20 4L37 34H3Z', 20, 24],
  ['losango', 'M20 2L33 20L20 38L7 20Z', 20, 20],
  ['pentágono', reg(5, 17, 21.5), 20, 21.5],
  ['hexágono', reg(6, 17, 20, 0), 20, 20],
  ['estrela', estrela, 20, 21.5],
  ['cruz', 'M14 4H26V14H36V26H26V36H14V26H4V14H14Z', 20, 20],
  ['coração', 'M20 36C4 24 3 16 5 11C8 3 17 4 20 12C23 4 32 3 35 11C37 16 36 24 20 36Z', 20, 19],
  ['lua', 'M26 4A16.5 16.5 0 1 0 36 28A14 14 0 0 1 26 4Z', 13, 21],
  ['gota', 'M20 3C26 13 32 19 32 25.5A12 12 0 0 1 8 25.5C8 19 14 13 20 3Z', 20, 25],
  ['seta', 'M4 14H20V5L37 20L20 35V26H4Z', 23, 20],
  ['raio', 'M23 3L8 23H18L15 37L32 16H21Z', 20, 19.5],
  ['casa', 'M20 4L37 19H32V35H8V19H3Z', 20, 24],
  ['semicírculo', 'M3 29A17 17 0 0 1 37 29Z', 20, 21.5],
  ['trapézio', 'M12 9H28L37 32H3Z', 20, 21],
];
const PINTURA = [['vazia', '#fff'], ['cheia', '#1a1a1a'], ['cinza', '#b4b4b4'], ['com bolinha', '#fff']];
const forma = ([nome, d, x, y], [modo, cor]) => ({
  t: 'svg', txt: `(${nome} ${modo})`,
  v: `<svg viewBox="0 0 40 40" role="img" aria-label="${nome} ${modo}"><path d="${d}" fill="${cor}" stroke="#1a1a1a" stroke-width="2.4" stroke-linejoin="round"/>${modo === 'com bolinha' ? `<circle cx="${x}" cy="${y}" r="3.6" fill="#1a1a1a"/>` : ''}</svg>`,
});
const letrinha = (v) => ({ t: 'emoji', v, txt: v });
export const FIGURAS = {
  emoji: EMOJIS.map((g) => g.map(letrinha)),
  simbolo: SIMBOLOS.map((g) => g.map((v) => ({ t: 'txt', v, txt: v, simbolo: true }))),
  forma: FORMAS.map((f) => PINTURA.map((p) => forma(f, p))),
};
export const totalFiguras = (id) => FIGURAS[id].reduce((s, g) => s + g.length, 0);

/** As figuras na ordem do sorteio: uma de cada grupo, depois a segunda de cada um… */
function filaDeFiguras(id, semente) {
  const grupos = embaralha(FIGURAS[id].map((g, i) => embaralha(g, `${semente}:${i}`)), semente), fila = [];
  for (let v = 0; grupos.some((g) => v < g.length); v++) for (const g of grupos) if (v < g.length) fila.push(g[v]);
  return fila;
}
/* Chave fixa de emojis: o nome da figura começa pela letra. Vale para todas as fichas. */
const INICIAIS = {
  a: '🍍', b: '🍌', c: '🏠', d: '🎲', e: '🐘', f: '🔥', g: '🐱', h: '🦛', i: '🏝️', j: '🐊', k: '🥝', l: '🦁', m: '🍎',
  n: '☁️', o: '🥚', p: '🐧', q: '🧀', r: '🐭', s: '☀️', t: '🐢', u: '🍇', v: '🐮', w: '🧇', x: '☕', y: '🪀', z: '🦓',
};

/* ---------- o texto em unidades ---------- */
export const semAcento = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const LETRAS = 'A-Za-zÀ-ÖØ-öø-ÿ';
const RE_PEDACOS = new RegExp(`[${LETRAS}|]+|[^${LETRAS}|]+`, 'g');
const RE_LETRA = new RegExp(`[${LETRAS}]`);

/** Linhas → palavras → unidades { c } (o que se cifra) ou { p } (o que fica como está). */
export function extrai(texto, { unidade = 'letra', acentos = 'normalizar', caixa = 'alta' } = {}) {
  const ajusta = (s) => { const r = acentos === 'normalizar' ? semAcento(s) : s; return caixa === 'baixa' ? r.toLowerCase() : r.toUpperCase(); };
  const linhas = [];
  for (const linha of texto.normalize('NFC').split(/\r?\n/)) {
    const palavras = [];
    for (let bruto of linha.split(/\s+/)) {
      // na sílaba, o apóstrofo não separa: D'ÁGUA é DÁ-GUA
      if (unidade === 'silaba') bruto = bruto.replace(new RegExp(`(?<=[${LETRAS}])['’](?=[${LETRAS}])`, 'g'), '');
      const unidades = [];
      for (const p of bruto.match(RE_PEDACOS) ?? []) {
        if (!RE_LETRA.test(p)) { const s = p.replace(/\|/g, ''); if (s) unidades.push({ p: s }); continue; }
        const partes = unidade === 'letra' ? [...p.replace(/\|/g, '')] : p.includes('|') ? p.split('|').filter(Boolean) : silabar(p);
        for (const s of partes) unidades.push({ c: ajusta(s) });
      }
      if (unidades.length) palavras.push(unidades);
    }
    if (palavras.length) linhas.push(palavras);
  }
  return linhas;
}
const cadaUnidade = (linhas, f) => { let i = 0; return linhas.map((l) => l.map((p) => p.map((u) => (u.c === undefined ? u : f(u, i++))))); };
const distintas = (linhas) => [...new Set(linhas.flat(2).filter((u) => u.c !== undefined).map((u) => u.c))].sort((a, b) => a.localeCompare(b, 'pt'));
const temAlgarismo = (linhas) => linhas.flat(2).some((u) => u.p && /\d/.test(u.p));
const texto = (v) => ({ t: 'txt', v: String(v), txt: String(v) });
const dasLetras = (linhas, f) => [{ tipo: 'linhas', linhas: cadaUnidade(linhas, (u, i) => ({ c: u.c, ...f(ALFABETO.indexOf(u.c), i) })) }];
const alfabeto = (de, para, rotulos) => ({ tipo: 'alfabeto', rotulos, pares: ALFABETO.map((l, i) => [de(i, l), para(i, l)]) });

/* ---------- contas: o resultado aponta a letra ou a sílaba ---------- */
const POTENCIAS = [[2, 2, '²'], [2, 3, '³'], [2, 4, '⁴'], [2, 5, '⁵'], [3, 2, '²'], [3, 3, '³'], [4, 2, '²'], [5, 2, '²'], [6, 2, '²'], [7, 2, '²'], [8, 2, '²']]
  .map(([b, e, s]) => ({ v: b ** e, txt: b + s }));
const RAIZES = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((r) => ({ v: r, txt: '√' + r * r }));
const faixa = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => a + i);
const produtos = (max) => { const m = new Map(); for (let a = 2; a <= max; a++) for (let b = 2; b <= max; b++) m.set(a * b, [...(m.get(a * b) ?? []), [a, b]]); return m; };
const TABUADA = produtos(10), TABUADA12 = produtos(12);
const par = (v) => (v < 0 ? `(${menos(v)})` : String(v));

export const CONTAS = {
  soma: {
    nome: 'Adição e subtração', valores: (n) => faixa(2, Math.max(20, Math.ceil(n * 1.3) + 1)),
    conta(v, rng) {
      if (rng() < 0.5) { const a = entre(rng, 1, v - 1); return `${a} + ${v - a}`; }
      const b = entre(rng, 1, 9); return `${v + b} − ${b}`;
    },
  },
  tabuada: {
    nome: 'Tabuada', valores: (n) => [...(n > TABUADA.size ? TABUADA12 : TABUADA).keys()],
    conta(v, rng, n) { const [a, b] = um(rng, (n > TABUADA.size ? TABUADA12 : TABUADA).get(v)); return `${a} × ${b}`; },
  },
  inteiros: {
    nome: 'Números inteiros', valores: (n) => { const m = Math.max(15, Math.ceil(n * 0.65)); return faixa(-m, m); },
    conta(v, rng) {
      const t = rng(), fatores = [2, 3, 4, 5, 6, 7, 8, 9].filter((d) => v && v % d === 0);
      if (t < 0.3 && fatores.length) {
        const d = um(rng, fatores), s = v < 0 ? (rng() < 0.5 ? 1 : -1) : -1;      // sempre há um fator negativo
        return `${par(s * d)} · ${par(v / (s * d))}`;
      }
      const b = -entre(rng, 1, 12);
      if (t < 0.65) return `${menos(v - b)} + ${par(b)}`;                          // 5 + (−8)
      return `${menos(v + b)} − ${par(b)}`;                                        // −3 − (−7)
    },
  },
  potencias: {
    nome: 'Potências e raízes', valores: () => faixa(1, 60),
    conta(v, rng) {
      const l = [];
      for (const p of POTENCIAS) { const d = v - p.v; if (!d) l.push(p.txt); else if (Math.abs(d) <= 9) l.push(`${p.txt} ${d > 0 ? '+' : '−'} ${Math.abs(d)}`); }
      for (const r of RAIZES) { const d = v - r.v; if (d > 0 && d <= 9) l.push(`${r.txt} + ${d}`); if (v % r.v === 0 && v / r.v >= 2 && v / r.v <= 9) l.push(`${v / r.v} · ${r.txt}`); }
      return um(rng, l);
    },
  },
  equacao: {
    nome: 'Equações do 1º grau', x: true, valores: (n) => faixa(1, Math.max(20, Math.ceil(n * 1.3))),
    conta(v, rng) {
      const a = entre(rng, 2, 6), b = entre(rng, 1, 12), t = rng();
      if (t < 0.25) return `x + ${b} = ${v + b}`;
      if (t < 0.4) return `x − ${b} = ${menos(v - b)}`;
      if (t < 0.55) return `${a}x = ${a * v}`;
      return t < 0.8 ? `${a}x + ${b} = ${a * v + b}` : `${a}x − ${b} = ${menos(a * v - b)}`;
    },
  },
  porcentagem: {
    nome: 'Porcentagem', valores: () => faixa(1, 60),
    conta(v, rng) {
      const l = [5, 10, 20, 25, 30, 40, 50, 60, 75].filter((p) => (v * 100) % p === 0 && (v * 100) / p <= 600);
      const p = um(rng, l); return `${p}% de ${(v * 100) / p}`;
    },
  },
};

/* ---------- alfabetos de sinais ---------- */
const MORSE = '.- -... -.-. -.. . ..-. --. .... .. .--- -.- .-.. -- -. --- .--. --.- .-. ... - ..- ...- .-- -..- -.-- --..'
  .split(' ').map((s) => s.replace(/\./g, '•').replace(/-/g, '–'));
const binario = (i) => (i + 1).toString(2).padStart(5, '0');
/* Quadro de 6 × 6: cabem as 26 letras e os 10 algarismos. */
const QUADRO = [...ALFABETO, ...'0123456789'];
const casa = (c) => { const i = QUADRO.indexOf(c); return `${Math.floor(i / 6) + 1}${(i % 6) + 1}`; };

/* Casinhas: cada letra é o pedaço do quadriculado em que ela está. Caixa de 40 × 40. */
export function casinha(i) {
  const l = [], ponto = (i >= 9 && i < 18) || i >= 22;
  let px = 20, py = 20;
  if (i < 18) {
    const n = i % 9, r = Math.floor(n / 3), c = n % 3;
    if (r > 0) l.push('M6 6H34'); if (r < 2) l.push('M6 34H34'); if (c > 0) l.push('M6 6V34'); if (c < 2) l.push('M34 6V34');
  } else {
    const k = (i - 18) % 4;
    l.push(['M5 8L20 34L35 8', 'M8 5L34 20L8 35', 'M32 5L6 20L32 35', 'M5 32L20 6L35 32'][k]);
    [px, py] = [[20, 13], [13, 20], [27, 20], [20, 27]][k];
  }
  return {
    t: 'svg', txt: ALFABETO[i],
    v: `<svg viewBox="0 0 40 40" role="img" aria-label="sinal da letra ${ALFABETO[i]}"><path d="${l.join('')}" fill="none" stroke="#1a1a1a" stroke-width="3" stroke-linecap="square"/>${ponto ? `<circle cx="${px}" cy="${py}" r="3.6" fill="#1a1a1a"/>` : ''}</svg>`,
  };
}

/* ---------- matrizes de determinante 1 ou −1: a inversa também é inteira ---------- */
const MATRIZES = [[2, 1, 1, 1], [1, 2, 1, 3], [3, 2, 1, 1], [2, 3, 1, 2], [1, 1, 2, 3], [3, 1, 2, 1], [1, 2, 2, 3], [2, 1, 3, 2], [3, 5, 1, 2], [1, 3, 1, 2], [2, 5, 1, 3], [4, 3, 1, 1]];
export const inversa = ([a, b, c, d]) => { const det = a * d - b * c; return [d * det, -b * det, -c * det, a * det].map((v) => v + 0); };
const vezes = ([a, b, c, d], [x, y]) => [a * x + b * y, c * x + d * y];

/* ---------- as cifras ----------
   ajuda: que níveis de chave a ficha oferece · versoes: muda de uma folha para outra
   livre: aceita sílaba, acento e caixa · umSentido: só decifrar */
const REGRA_NUM = 'A = 1, B = 2, C = 3, …, Z = 26';
export const CIFRAS = [
  {
    id: 'figuras', grupo: 'Figuras', nome: 'Figuras', ajuda: ['toda', 'parte', 'nada'], versoes: true, livre: true,
    resumo: 'Cada sílaba ou letra vira uma figura. Boa para a alfabetização.',
    instrucao: ['Use a chave e escreva embaixo de cada figura.', 'Use a chave e desenhe embaixo a figura de cada parte.'],
    cifra(o) {
      const linhas = extrai(o.texto, o), u = distintas(linhas), fila = filaDeFiguras(o.figuras, o.semente), chave = new Map(), usadas = new Set();
      const fixa = o.fixa && o.unidade === 'letra' && o.figuras === 'emoji';
      if (fixa) for (const c of u) { const e = INICIAIS[c.toLowerCase()]; if (e) { chave.set(c, letrinha(e)); usadas.add(e); } }
      const resto = fila.filter((f) => !usadas.has(f.v));
      let faltou = 0;
      for (const c of u) if (!chave.has(c)) chave.set(c, resto.shift() ?? (faltou++, { t: 'txt', v: '?', txt: '?' }));
      return {
        blocos: [{ tipo: 'linhas', linhas: cadaUnidade(linhas, ({ c }) => ({ c, f: chave.get(c) })) }],
        chave: { tipo: 'cartoes', pares: u.map((c) => [chave.get(c), c]) },
        avisos: faltou ? [`O texto tem ${u.length} partes diferentes e só há ${totalFiguras(o.figuras)} figuras. Encurte o texto ou cifre por letra.`] : [],
      };
    },
  },
  {
    id: 'casinha', grupo: 'Figuras', nome: 'Casinhas', ajuda: ['toda', 'nada'],
    resumo: 'Cada letra vira o pedaço do quadriculado onde ela mora. Cifra antiga, fácil de escrever à mão.',
    instrucao: ['Cada sinal é o pedaço do quadro onde a letra está. Escreva as letras.', 'Desenhe o pedaço do quadro onde cada letra está.'],
    cifra: (o) => ({ blocos: dasLetras(extrai(o.texto), (i) => ({ f: casinha(i) })), chave: { tipo: 'casinha' } }),
  },
  {
    id: 'morse', grupo: 'Figuras', nome: 'Morse', ajuda: ['toda', 'nada'],
    resumo: 'Pontos e traços, como no telégrafo. Dá para bater na mesa ou piscar a lanterna.',
    instrucao: ['Use a tabela do código Morse e escreva as letras.', 'Escreva cada letra em código Morse.'],
    cifra: (o) => ({
      blocos: dasLetras(extrai(o.texto), (i) => ({ f: texto(MORSE[i]) })),
      chave: { tipo: 'cartoes', pares: ALFABETO.map((l, i) => [texto(MORSE[i]), l]), avisa: true }, separa: ' ',
    }),
  },
  {
    id: 'contas', grupo: 'Números', nome: 'Contas', ajuda: ['toda', 'parte'], versoes: true, livre: true, umSentido: true,
    resumo: 'O resultado da conta aponta a letra ou a sílaba na chave.',
    instrucao: ['Faça as contas, procure cada resultado na chave e escreva embaixo.'],
    cifra(o) {
      const linhas = extrai(o.texto, o), u = distintas(linhas), tipo = CONTAS[o.conta], pode = tipo.valores(u.length);
      const v = embaralha(pode, `contas:${o.semente}`).slice(0, u.length), chave = new Map(u.map((c, i) => [c, v[i]])), rng = sorteador(`parcelas:${o.semente}`);
      const falta = u.length > pode.length, avisos = falta ? [`O texto tem ${u.length} partes diferentes, e com este tipo de conta só há ${pode.length} resultados. Encurte o texto ou troque a conta.`] : [];
      if (temAlgarismo(linhas)) avisos.push('Os algarismos do texto saem sem cifra e podem parecer parte das contas. Escreva por extenso, se preferir.');
      const ultima = new Map();
      return {
        blocos: [{ tipo: 'linhas', conta: tipo.x ? 'x = ' : '= ', linhas: cadaUnidade(linhas, ({ c }) => {
          const r = chave.get(c);
          if (r === undefined) return { c, f: texto('?') };
          // a mesma letra aparece com contas diferentes, sempre que houver outra
          let s = tipo.conta(r, rng, u.length);
          for (let i = 0; i < 6 && s === ultima.get(c); i++) s = tipo.conta(r, rng, u.length);
          ultima.set(c, s);
          return { c, f: texto(s), r: menos(r) };
        }) }],
        chave: { tipo: 'cartoes', numeros: true, pares: u.filter((c) => chave.get(c) !== undefined).map((c) => [texto(menos(chave.get(c))), c, chave.get(c)]).sort((a, b) => a[2] - b[2]).map(([f, c]) => [f, c]) },
        avisos, separa: ' | ',
      };
    },
  },
  {
    id: 'numero', grupo: 'Números', nome: 'A = 1', ajuda: ['toda', 'dica', 'nada'],
    resumo: 'Cada letra vira a sua posição no alfabeto. É o ponto de partida das cifras com números.',
    instrucao: ['Troque cada número pela letra que ocupa essa posição no alfabeto.', 'Troque cada letra pela posição dela no alfabeto.'],
    cifra(o) {
      const linhas = extrai(o.texto);
      return { blocos: dasLetras(linhas, (i) => ({ f: texto(i + 1) })), chave: alfabeto((i) => i + 1, (_, l) => l, ['Número', 'Letra']), regra: REGRA_NUM + '.', avisos: avisoNumeros(linhas), separa: ' ' };
    },
  },
  {
    id: 'funcao', grupo: 'Números', nome: 'Função', ajuda: ['toda', 'dica', 'nada'], versoes: true,
    resumo: 'A posição da letra passa por f(x) = ax + b. Para voltar, o aluno usa a função inversa.',
    instrucao: ['Cada número é f(x), e x é a posição da letra no alfabeto. Ache x e escreva a letra.', 'Ache a posição x de cada letra e escreva embaixo o valor de f(x).'],
    cifra(o) {
      const linhas = extrai(o.texto), f = (i) => o.a * (i + 1) + o.b, lei = `f(x) = ${o.a}x${o.b ? ` ${o.b < 0 ? '−' : '+'} ${Math.abs(o.b)}` : ''}`;
      const us = distintas(linhas).map((c) => ALFABETO.indexOf(c)), [p, q] = us.length > 1 ? [us[0], us.at(-1)] : [0, 4];
      return {
        blocos: dasLetras(linhas, (i) => ({ f: texto(menos(f(i))) })), chave: alfabeto((i) => menos(f(i)), (_, l) => l, ['f(x)', 'Letra']),
        regra: `${lei}, com ${REGRA_NUM}.`,
        desafio: `A função é do 1º grau, com ${REGRA_NUM}. A letra ${ALFABETO[p]} virou ${menos(f(p))} e a letra ${ALFABETO[q]} virou ${menos(f(q))}. Descubra a função antes de decifrar.`,
        resposta: `${lei} · inversa: x = (y ${o.b < 0 ? '+' : '−'} ${Math.abs(o.b)}) ÷ ${o.a}`, avisos: avisoNumeros(linhas), separa: ' ',
      };
    },
  },
  {
    id: 'matriz', grupo: 'Números', nome: 'Matriz', ajuda: ['toda', 'dica'], versoes: true,
    resumo: 'A mensagem vira uma matriz de duas linhas, multiplicada por A. Para ler, é preciso a inversa de A.',
    instrucao: ['A matriz C é o produto A · M. Calcule M = A⁻¹ · C e leia os números de M em colunas, de cima para baixo.', 'Escreva a mensagem na matriz M, em colunas, de cima para baixo. Depois calcule C = A · M.'],
    cifra(o) {
      const A = MATRIZES[mod(o.semente - 1, MATRIZES.length)], inv = inversa(A), linhas = extrai(o.texto);
      const blocos = linhas.map((l) => {
        const claro = l.map((p) => p.filter((u) => u.c).map((u) => u.c).join('')).filter(Boolean).join(' '), n = [...claro].map((c) => ALFABETO.indexOf(c) + 1);
        if (n.length % 2) n.push(0);
        const m = []; for (let i = 0; i < n.length; i += 2) m.push([n[i], n[i + 1]]);
        return { tipo: 'matriz', claro, m, c: m.map((v) => vezes(A, v)) };
      }).filter((b) => b.m.length);
      return {
        blocos, A, inv, chave: { ...alfabeto((i) => i + 1, (_, l) => l, ['Número', 'Letra']), extra: [0, 'espaço'] },
        regra: `${REGRA_NUM}; 0 = espaço.`, resposta: '',
        avisos: linhas.flat(2).some((u) => u.p) ? ['A pontuação e os algarismos ficam fora da matriz.'] : [],
      };
    },
  },
  {
    id: 'binario', grupo: 'Números', nome: 'Binário', ajuda: ['toda', 'dica', 'nada'],
    resumo: 'A posição da letra escrita na base 2, com cinco algarismos.',
    instrucao: ['Passe cada número da base 2 para a base 10 e escreva a letra dessa posição.', 'Escreva a posição de cada letra na base 2, com cinco algarismos.'],
    cifra(o) {
      const linhas = extrai(o.texto);
      return {
        blocos: dasLetras(linhas, (i) => ({ f: texto(binario(i)) })), chave: { tipo: 'cartoes', numeros: true, pares: ALFABETO.map((l, i) => [texto(binario(i)), l]) },
        regra: `As casas valem 16, 8, 4, 2 e 1. Exemplo: 10110 = 16 + 4 + 2 = 22, que é a letra V (${REGRA_NUM}).`, avisos: avisoNumeros(linhas), separa: ' ',
      };
    },
  },
  {
    id: 'quadro', grupo: 'Números', nome: 'Linha e coluna', ajuda: ['toda', 'dica'],
    resumo: 'Cada letra vira a linha e a coluna em que está num quadro. Os algarismos também entram.',
    instrucao: ['O primeiro algarismo é a linha e o segundo é a coluna. Escreva o que está em cada casa.', 'Escreva a linha e a coluna de cada letra, nessa ordem.'],
    cifra(o) {
      // aqui os algarismos do texto também são cifrados
      const linhas = extrai(o.texto).map((l) => l.map((p) => p.flatMap((u) => (u.p ? (u.p.match(/\d|[^\d]+/g) ?? []).map((s) => (/\d/.test(s) ? { c: s } : { p: s })) : [u]))));
      return {
        blocos: [{ tipo: 'linhas', linhas: cadaUnidade(linhas, ({ c }) => ({ c, f: texto(casa(c)) })) }], chave: { tipo: 'quadro', lado: 6, casas: QUADRO },
        regra: 'Desenhe um quadro de 6 linhas e 6 colunas. Preencha com o alfabeto e depois com os algarismos de 0 a 9, da esquerda para a direita, linha por linha.', separa: ' ',
      };
    },
  },
  {
    id: 'cesar', grupo: 'Letras', nome: 'César', ajuda: ['toda', 'dica', 'nada'], versoes: true, disco: true,
    resumo: 'Cada letra anda o mesmo número de casas no alfabeto. Quem passa do Z volta para o A.',
    instrucao: ['As letras andaram no alfabeto. Volte cada uma para o lugar e escreva a mensagem.', 'Avance cada letra no alfabeto e escreva a mensagem cifrada.'],
    cifra(o) {
      const k = mod(o.k, 26), g = (i) => ALFABETO[mod(i + k, 26)];
      return {
        blocos: dasLetras(extrai(o.texto), (i) => ({ f: texto(g(i)) })), chave: alfabeto((_, l) => l, (i) => g(i), ['Letra', 'Cifra']),
        regra: `Cada letra da mensagem andou ${k} casa${k > 1 ? 's' : ''} para a frente: A virou ${g(0)}, B virou ${g(1)}. Depois do Z vem o A.`,
        desafio: 'Todas as letras andaram o mesmo número de casas para a frente. Descubra quantas. As palavras de uma letra só são um bom começo.',
        resposta: `${k} casa${k > 1 ? 's' : ''} para a frente`,
      };
    },
  },
  {
    id: 'espelho', grupo: 'Letras', nome: 'Espelho', ajuda: ['toda', 'dica', 'nada'],
    resumo: 'O alfabeto de trás para a frente: A vira Z, B vira Y. A mesma regra cifra e decifra.',
    instrucao: ['O alfabeto foi invertido. Troque cada letra e escreva a mensagem.', 'Troque cada letra pela que está na mesma posição do alfabeto invertido.'],
    cifra: (o) => ({
      blocos: dasLetras(extrai(o.texto), (i) => ({ f: texto(ALFABETO[25 - i]) })), chave: alfabeto((_, l) => l, (i) => ALFABETO[25 - i], ['Letra', 'Cifra']),
      regra: 'O alfabeto foi escrito de trás para a frente: A virou Z, B virou Y, C virou X.', desafio: 'Cada letra foi trocada sempre pela mesma. Descubra a regra.',
    }),
  },
  {
    id: 'palavra', grupo: 'Letras', nome: 'Palavra-chave', ajuda: ['toda', 'dica', 'nada'], disco: true,
    resumo: 'Cada letra anda um número diferente de casas, dado por uma palavra secreta.',
    instrucao: ['A letrinha de cima é a da palavra-chave. Com ela, ache a letra da mensagem.', 'A letrinha de cima é a da palavra-chave. Com ela, cifre a letra da mensagem.'],
    cifra(o) {
      const p = [...semAcento(o.palavra).toUpperCase()].filter((c) => ALFABETO.includes(c)), chave = p.length ? p : [...'SOL'];
      return {
        blocos: dasLetras(extrai(o.texto), (i, n) => { const k = chave[n % chave.length]; return { f: texto(ALFABETO[mod(i + ALFABETO.indexOf(k), 26)]), k }; }),
        chave: { tipo: 'tabula' }, palavra: chave.join(''),
        regra: `Palavra-chave: ${chave.join('')}. Conte A = 0, B = 1, …, Z = 25. A cifra soma a letra da mensagem com a da palavra-chave; se passar de 25, tira 26. Para decifrar, subtraia.`,
        desafio: `A palavra-chave tem ${chave.length} letra${chave.length > 1 ? 's' : ''} e se repete por toda a mensagem. Sem ela, é bem difícil: procure pistas.`,
        resposta: `Palavra-chave: ${chave.join('')}`, avisos: p.length ? [] : ['Digite uma palavra-chave com letras. Enquanto isso, a ficha usa SOL.'],
      };
    },
  },
  {
    id: 'colunas', grupo: 'Letras', nome: 'Colunas', ajuda: ['toda', 'dica', 'nada'],
    resumo: 'As letras não mudam, só a ordem: a mensagem é escrita em linhas e lida em colunas.',
    instrucao: ['Escreva as letras no quadro, coluna por coluna, de cima para baixo. Depois leia as linhas.', 'Escreva a mensagem no quadro, linha por linha. Depois copie as letras lendo as colunas.'],
    cifra(o) {
      const linhas = extrai(o.texto), l = linhas.flat(2).filter((u) => u.c).map((u) => u.c), n = o.colunas, L = Math.ceil(l.length / n), sobra = L * n - l.length;
      const quadro = Array.from({ length: L }, (_, i) => Array.from({ length: n }, (_, j) => l[i * n + j] ?? 'X'));
      const cifrado = Array.from({ length: n }, (_, j) => quadro.map((r) => r[j]).join(''));
      return {
        blocos: L ? [{ tipo: 'colunas', quadro, cifrado }] : [], chave: null,
        regra: `O quadro tem ${n} colunas${L ? ` e ${L} linha${L > 1 ? 's' : ''}` : ''}.${sobra ? ` As casas que sobraram no fim foram completadas com X.` : ''}`,
        desafio: `A mensagem tem ${L * n} letras e ocupou um quadro inteiro, sem casa vazia. Quais são os tamanhos possíveis para o quadro? Teste os divisores de ${L * n}.${sobra ? ' As últimas casas foram completadas com X.' : ''}`,
        resposta: `${L} linha${L > 1 ? 's' : ''} por ${n} colunas`,
        avisos: linhas.flat(2).some((u) => u.p) ? ['A pontuação e os algarismos ficam fora do quadro.'] : [],
      };
    },
  },
];
function avisoNumeros(linhas) {
  return temAlgarismo(linhas) ? ['Os algarismos do texto saem sem cifra e podem parecer parte dela. Escreva por extenso, se preferir.'] : [];
}
export const cifraPorId = (id) => CIFRAS.find((c) => c.id === id);

/** As opções da folha número `j` (0, 1, 2…): a mesma mensagem com outra chave. */
export function opcoesDaVersao(o, j) {
  if (!j) return o;
  return { ...o, semente: o.semente + j, k: mod(o.k - 1 + 7 * j, 25) + 1, a: 2 + mod(o.a - 2 + j, 8), b: o.b + j };
}

/** Monta uma ficha. `parte` sorteia que metade da chave aparece. */
export function montaFicha(o) {
  const c = cifraPorId(o.cifra), r = c.cifra(o), sentido = c.umSentido ? 'decifrar' : o.sentido, ajuda = c.ajuda.includes(o.ajuda) ? o.ajuda : c.ajuda[0];
  let chave = r.chave;
  if (ajuda === 'parte' && chave?.pares) {
    const mostra = new Set(embaralha(chave.pares.map((_, i) => i), `parte:${o.semente}`).slice(0, Math.ceil(chave.pares.length / 2)));
    chave = { ...chave, pares: chave.pares.map((p, i) => (mostra.has(i) ? p : [p[0], null])) };
  }
  return {
    ...r, cifra: c, ajuda, sentido, avisos: r.avisos ?? [], instrucaoPadrao: c.instrucao[sentido === 'cifrar' ? 1 : 0],
    chave: ajuda === 'toda' || ajuda === 'parte' || (c.id === 'matriz') ? chave : null, chaveToda: r.chave,
    regra: ajuda === 'nada' ? r.desafio ?? '' : ajuda === 'dica' || ['matriz', 'funcao', 'colunas'].includes(c.id) ? r.regra ?? '' : c.id === 'palavra' ? `Palavra-chave: ${r.palavra}.` : '',
  };
}

/** O texto cifrado, para copiar e colar. */
export function textoCifrado(ficha) {
  const s = ficha.separa ?? '';
  return ficha.blocos.map((b) => {
    if (b.tipo === 'matriz') return b.c.map((v) => v[0]).join(' ') + '\n' + b.c.map((v) => v[1]).join(' ');
    if (b.tipo === 'colunas') return b.cifrado.join(' ');
    return b.linhas.map((l) => l.map((p) => p.map((u) => (u.p !== undefined ? u.p : u.f.txt)).join(s)).join(s.trim() || !s ? '  ' : '   ')).join('\n');
  }).join('\n\n');
}
export function textoChave(ficha) {
  const k = ficha.chaveToda, r = ficha.resposta || ficha.regra;
  const l = r ? [r] : [];
  if (ficha.A) l.push(`A = [${ficha.A[0]} ${ficha.A[1]}; ${ficha.A[2]} ${ficha.A[3]}]`);
  if (k?.pares) l.push(...k.pares.map(([a, b]) => `${a?.txt ?? a} = ${b}`));
  if (k?.tipo === 'quadro') for (let i = 0; i < k.lado; i++) l.push(k.casas.slice(i * k.lado, (i + 1) * k.lado).join(' '));
  return l.join('\n');
}
