/* O sorteio do sorteador-grupos. Sem DOM: dá para testar no Node.

   Um grupo é uma lista de nomes, e o nome identifica o aluno: por isso leNomes() numera os
   repetidos. As regras da turma são três: `juntos` e `separados` (listas de listas de nomes)
   e `monitores` (nomes que se espalham por igual entre os grupos). O histórico é uma lista de
   sorteios guardados, do mais novo para o mais antigo. */

/* ---------- a lista da turma ---------- */
const RE_LETRA = /\p{L}/u;

const RE_CABECALHO = /^(n[º°.o]?|n[uú]m(ero)?|nomes?|alun[oa]s?|estudantes?|nome (completo|d[oa] (alun[oa]|estudante))|matr[ií]cula|ra|turma|e-?mail|situa[cç][aã]o)$/i;
const semNumero = (c) => c.replace(/^\s*(?:n[º°.]\s*)?\d+\s*[.)ºª°:–-]*\s*/i, '').replace(/\s+/g, ' ').trim();

/** Lê a lista colada: um nome por linha, com ou sem numeração, vinda de planilha ou não. */
export function leNomes(texto) {
  let linhas = texto.normalize('NFC').split(/\r?\n/).filter((l) => l.trim());
  // uma linha só, com vírgulas: "Ana, Bruno, Carla"
  if (linhas.length === 1 && !linhas[0].includes('\t')) linhas = linhas[0].split(/[,;]/);
  const sep = linhas.length > 1 && linhas.every((l) => l.includes(';')) ? ';' : '\t';
  let tabela = linhas.map((l) => l.split(sep).map(semNumero));
  const cabecalho = tabela[0]?.filter((c) => RE_LETRA.test(c)) ?? [];
  if (cabecalho.length && cabecalho.every((c) => RE_CABECALHO.test(c))) tabela = tabela.slice(1);
  // colunas de planilha: a do nome é a que tem mais letras, sem contar e-mails e códigos
  const letras = [];
  for (const l of tabela) l.forEach((c, i) => { letras[i] = (letras[i] ?? 0) + (/[@\d]/.test(c) ? 0 : (c.match(/\p{L}/gu) ?? []).length); });
  const col = Math.max(0, letras.indexOf(Math.max(...letras)));
  const usados = new Set(), nomes = [], repetidos = new Set();
  for (const l of tabela) {
    const nome = RE_LETRA.test(l[col] ?? '') ? l[col] : l.find((c) => RE_LETRA.test(c) && !c.includes('@')) ?? '';
    if (!RE_LETRA.test(nome)) continue;
    let unico = nome;
    for (let n = 2; usados.has(unico.toLowerCase()); n++) { unico = `${nome} (${n})`; repetidos.add(nome); }
    usados.add(unico.toLowerCase());
    nomes.push(unico);
  }
  return { nomes, repetidos: [...repetidos] };
}

const PARTICULAS = new Set(['da', 'das', 'de', 'do', 'dos', 'e', 'di', 'del', 'von']);
/** ANA CLARA DA SILVA → Ana Clara da Silva. Quem já mistura maiúsculas e minúsculas fica como está. */
export function arrumaCaixa(nome) {
  if (nome !== nome.toUpperCase() && nome !== nome.toLowerCase()) return nome;
  return nome.toLowerCase().split(' ').map((p, i) => (i && PARTICULAS.has(p) ? p : p.replace(/(^|[-'’])(\p{L})/gu, (_, a, b) => a + b.toUpperCase()))).join(' ');
}
export const emOrdem = (nomes) => [...nomes].sort((a, b) => a.localeCompare(b, 'pt', { sensitivity: 'base', numeric: true }));

/** Primeiro nome de cada um; se dois coincidem, entra a inicial do sobrenome, e depois o nome todo. */
export function nomesCurtos(nomes) {
  const partes = (n) => { const m = n.match(/^(.*?)( \(\d+\))?$/); return [m[1].split(' '), m[2] ?? '']; };
  const formas = [
    (n) => { const [p, s] = partes(n); return p[0] + s; },
    (n) => { const [p, s] = partes(n); return (p.length > 1 ? `${p[0]} ${p.at(-1)[0].toUpperCase()}.` : p[0]) + s; },
    (n) => n,
  ];
  const out = new Map(nomes.map((n) => [n, 0]));
  for (let f = 0; f < 2; f++) {
    const conta = new Map();
    for (const [n, k] of out) { const c = formas[k](n).toLowerCase(); conta.set(c, [...(conta.get(c) ?? []), n]); }
    for (const l of conta.values()) if (l.length > 1) for (const n of l) out.set(n, Math.min(2, Math.max(out.get(n), f + 1)));
  }
  return new Map([...out].map(([n, k]) => [n, formas[k](n)]));
}

/* ---------- tamanhos ---------- */
const reparte = (n, g) => Array.from({ length: g }, (_, i) => Math.floor(n / g) + (i < n % g ? 1 : 0));

/** Tamanho de cada grupo, com diferença de no máximo um aluno.
    modo 'num_groups': `q` grupos. modo 'per_group': `q` alunos por grupo, e `sobra` diz o que fazer
    quando a divisão não é exata: 'perto' (o mais próximo do pedido, sem deixar ninguém só),
    'menor' (nenhum grupo passa de q) ou 'maior' (nenhum fica abaixo de q). */
export function tamanhos(n, modo, q, sobra = 'perto') {
  if (modo === 'num_groups') return reparte(n, q);
  const acima = Math.ceil(n / q), abaixo = Math.max(1, Math.floor(n / q));
  if (sobra === 'menor' || acima === abaixo) return reparte(n, acima);
  if (sobra === 'maior') return reparte(n, abaixo);
  const nota = (g) => { const t = reparte(n, g); return t.reduce((s, x) => s + Math.abs(x - q), 0) + (q > 1 && t.includes(1) ? 1000 : 0) + (g < 2 ? 500 : 0); };
  return reparte(n, nota(abaixo) < nota(acima) ? abaixo : acima);
}
/** "6 grupos de 4 e 1 de 5" */
export function descreve(tam) {
  const conta = new Map();
  for (const t of tam) conta.set(t, (conta.get(t) ?? 0) + 1);
  const l = [...conta].sort((a, b) => b[1] - a[1] || b[0] - a[0]);
  return l.map(([t, g], i) => `${g}${i ? '' : g === 1 ? ' grupo' : ' grupos'} de ${t}`).join(' e ');
}

/** De quantas maneiras a turma se divide em grupos destes tamanhos (a ordem dos grupos não conta). */
export function quantasDivisoes(tam) {
  const fat = (k) => { let r = 1n; for (let i = 2n; i <= BigInt(k); i++) r *= i; return r; };
  const conta = new Map();
  for (const t of tam) conta.set(t, (conta.get(t) ?? 0) + 1);
  return fat(tam.reduce((s, t) => s + t, 0)) / [...conta].reduce((p, [t, g]) => p * fat(t) ** BigInt(g) * fat(g), 1n);
}

/* ---------- o sorteio ---------- */
export function embaralha(l, rng = Math.random) {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rng() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
const chave = (a, b) => (a < b ? `${a}\n${b}` : `${b}\n${a}`);
const duplas = (l) => l.flatMap((a, i) => l.slice(i + 1).map((b) => [a, b]));

/** Peso de cada dupla que já trabalhou junta: os sorteios mais novos pesam mais. */
export function pesosDoHistorico(historico) {
  const m = new Map();
  historico.forEach((s, i) => { for (const g of s.grupos) for (const [a, b] of duplas(g)) { const c = chave(a, b); m.set(c, (m.get(c) ?? 0) + Math.max(0.3, 0.85 ** i)); } });
  return m;
}
/** Junta as listas de `juntos` que têm alguém em comum. */
function blocosJuntos(juntos, presentes) {
  const pai = new Map(), acha = (x) => { while (pai.get(x) !== x) x = pai.get(x); return x; };
  for (const l of juntos) {
    const p = l.filter((n) => presentes.has(n));
    for (const n of p) if (!pai.has(n)) pai.set(n, n);
    for (const n of p.slice(1)) pai.set(acha(n), acha(p[0]));
  }
  const m = new Map();
  for (const n of pai.keys()) { const r = acha(n); m.set(r, [...(m.get(r) ?? []), n]); }
  return [...m.values()].filter((b) => b.length > 1);
}

/** O que torna as regras impossíveis para estes tamanhos, ou ''. */
export function impedimento(nomes, tam, { juntos = [], separados = [] } = {}) {
  const presentes = new Set(nomes), blocos = blocosJuntos(juntos, presentes), maior = Math.max(...tam);
  for (const b of blocos) {
    if (b.length > maior) return `${lista(b)} precisam ficar juntos, mas o maior grupo tem ${maior} ${maior === 1 ? 'aluno' : 'alunos'}.`;
    for (const s of separados) { const c = b.filter((n) => s.includes(n)); if (c.length > 1) return `${lista(c.slice(0, 2))} estão ao mesmo tempo nas regras de ficar juntos e de separar.`; }
  }
  for (const s of separados) { const p = s.filter((n) => presentes.has(n)); if (p.length > tam.length) return `${lista(p)} precisam ficar separados, mas só há ${tam.length} ${tam.length === 1 ? 'grupo' : 'grupos'}.`; }
  return '';
}
export const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);

/** Confere um resultado: o que quebra as regras e que duplas se repetem do histórico. */
export function confere(grupos, { juntos = [], separados = [], monitores = [], historico = [] } = {}) {
  const onde = new Map(grupos.flatMap((g, i) => g.map((n) => [n, i]))), presentes = new Set(onde.keys());
  const quebras = [];
  for (const b of blocosJuntos(juntos, presentes)) if (new Set(b.map((n) => onde.get(n))).size > 1) quebras.push(`${lista(b)} deviam ficar juntos.`);
  for (const s of separados) for (const [a, b] of duplas(s.filter((n) => presentes.has(n)))) if (onde.get(a) === onde.get(b)) quebras.push(`${a} e ${b} deviam ficar separados.`);
  const m = grupos.map((g) => g.filter((n) => monitores.includes(n)).length);
  if (Math.max(...m, 0) - Math.min(...m, Infinity) > 1) quebras.push('Os monitores não estão espalhados por igual.');
  // quem é obrigado a ficar junto não conta como repetição
  const pesos = pesosDoHistorico(historico), fixas = new Set(blocosJuntos(juntos, presentes).flatMap(duplas).map(([a, b]) => chave(a, b)));
  return { quebras, repetidas: grupos.flatMap(duplas).filter(([a, b]) => pesos.has(chave(a, b)) && !fixas.has(chave(a, b))) };
}

/** Sorteia os grupos. Devolve { grupos, erro }.
    Sem histórico, sorteia de novo até as regras valerem, e todo resultado válido tem a mesma
    chance. Se elas forem apertadas demais para isso, ou se houver duplas a evitar, parte de um
    sorteio e troca alunos de lugar até não dar para melhorar. */
export function sorteia(nomes, tam, regras = {}, rng = Math.random) {
  const erro = impedimento(nomes, tam, regras);
  if (erro) return { grupos: null, erro };
  const presentes = new Set(nomes), idx = new Map(nomes.map((n, i) => [n, i])), N = nomes.length, G = tam.length;
  const blocos = blocosJuntos(regras.juntos ?? [], presentes), fixas = new Set(blocos.flatMap(duplas).map(([a, b]) => chave(a, b)));
  const pesos = [...pesosDoHistorico(regras.historico ?? [])].filter(([c]) => !fixas.has(c)).map(([c, v]) => [...c.split('\n'), v]).filter(([x, y]) => idx.has(x) && idx.has(y));
  // custo de cada dupla no mesmo grupo: separar custa caro, juntar vale o contrário. Quebrar uma
  // regra sempre custa mais do que repetir todas as duplas do histórico
  const DURO = 1000 + 2 * pesos.reduce((s, p) => s + p[2], 0), W = new Float64Array(N * N);
  const soma = (a, b, v) => { const i = idx.get(a), j = idx.get(b); W[i * N + j] += v; W[j * N + i] += v; };
  let alvo = 0;
  for (const b of blocos) for (const [x, y] of duplas(b)) { soma(x, y, -DURO); alvo -= DURO; }
  const separar = new Set();
  for (const s of regras.separados ?? []) for (const [x, y] of duplas(s.filter((n) => presentes.has(n)))) separar.add(chave(x, y));
  for (const c of separar) { const [x, y] = c.split('\n'); soma(x, y, DURO); }
  for (const [x, y, v] of pesos) soma(x, y, v);
  const mon = nomes.map((n) => ((regras.monitores ?? []).includes(n) ? 1 : 0)), M = mon.reduce((s, x) => s + x, 0), min = Math.floor(M / G), max = Math.ceil(M / G);
  const foraMon = (k) => (k < min ? min - k : k > max ? k - max : 0) * DURO;

  const custo = (gs) => gs.reduce((s, g) => {
    let c = 0, k = 0;
    for (let i = 0; i < g.length; i++) { k += mon[g[i]]; for (let j = i + 1; j < g.length; j++) c += W[g[i] * N + g[j]]; }
    return s + c + foraMon(k);
  }, 0);
  const novo = () => { const o = embaralha(nomes.map((_, i) => i), rng); let p = 0; return tam.map((t) => o.slice(p, (p += t))); };
  // quem fica junto entra primeiro, e do maior bloco para o menor: grupos apertados só fecham assim
  const encaixa = () => {
    const vaga = [...tam], gs = tam.map(() => []), dentro = new Set(blocos.flat());
    const pecas = [...embaralha(blocos, rng).sort((a, b) => b.length - a.length), ...embaralha(nomes.filter((n) => !dentro.has(n)), rng).map((n) => [n])];
    for (const p of pecas) {
      const cabe = embaralha(tam.map((_, g) => g), rng).filter((g) => vaga[g] >= p.length);
      const g = p.length > 1 ? cabe.find((x) => vaga[x] === p.length) ?? cabe[0] : cabe[0];
      if (g == null) return null;
      gs[g].push(...p.map((n) => idx.get(n))); vaga[g] -= p.length;
    }
    return gs;
  };
  const pronto = (gs) => ({ grupos: gs.map((g) => embaralha(g, rng).map((i) => nomes[i])), erro: '' });

  let melhor = null, c0 = Infinity;
  for (let t = 0; t < (pesos.length ? 1 : 400); t++) {
    const gs = novo(), c = custo(gs);
    if (c < c0) { c0 = c; melhor = gs; }
    if (c <= alvo + 1e-9) return pronto(gs);
  }
  // melhora por trocas, aceitando piorar um pouco no começo para não travar
  const liga = (i, g, menos) => { let s = 0; for (const j of g) if (j !== i && j !== menos) s += W[i * N + j]; return s; };
  // turma pequena tem poucas trocas possíveis e trava mais fácil: recomeça mais vezes
  const voltas = N < 15 ? 40 : 8, passos = Math.min(9000, 300 * N), ciclo = passos / 3;
  for (let volta = 0; volta < voltas && G > 1; volta++) {
    const gs = (volta % 2 ? encaixa() : volta ? novo() : null) ?? melhor.map((g) => [...g]), k = gs.map((g) => g.reduce((s, i) => s + mon[i], 0));
    let c = custo(gs);
    if (c < c0) { c0 = c; melhor = gs.map((g) => [...g]); if (c0 <= alvo + 1e-9) return pronto(melhor); }
    for (let p = 0; p < passos; p++) {
      const a = Math.floor(rng() * G); let b = Math.floor(rng() * (G - 1)); if (b >= a) b++;
      const x = Math.floor(rng() * gs[a].length), y = Math.floor(rng() * gs[b].length), i = gs[a][x], j = gs[b][y], dm = mon[j] - mon[i];
      const d = liga(j, gs[a], i) - liga(i, gs[a]) + liga(i, gs[b], j) - liga(j, gs[b])
        + foraMon(k[a] + dm) - foraMon(k[a]) + foraMon(k[b] - dm) - foraMon(k[b]);
      const frio = Math.max(0, 1 - (p % ciclo) / (ciclo / 2));
      const T = 0.6 * DURO * frio ** 3 * (c - alvo >= DURO / 2 ? 1 : 0) + 0.25 * frio;
      if (d <= 0 || (T > 0 && rng() < Math.exp(-d / T))) {
        gs[a][x] = j; gs[b][y] = i; k[a] += dm; k[b] -= dm; c += d;
        if (c < c0 - 1e-9) { c0 = c; melhor = gs.map((g) => [...g]); if (c0 <= alvo + 1e-9) return pronto(melhor); }
      }
    }
    if (c0 < alvo + DURO / 2 && volta >= voltas / 2 - 1) break;      // as regras já valem; o resto é evitar repetição
  }
  if (c0 >= alvo + DURO / 2) return { grupos: null, erro: 'Não achei uma divisão que respeite todas as regras. Tire alguma ou mude o tamanho dos grupos.' };
  return pronto(melhor);
}

/** Troca dois alunos de grupo. */
export const troca = (grupos, a, b) => grupos.map((g) => g.map((n) => (n === a ? b : n === b ? a : n)));
/** Leva um aluno para outro grupo; um grupo que fica vazio some. */
export const move = (grupos, a, destino) => grupos.map((g, i) => (i === destino ? [...g.filter((n) => n !== a), a] : g.filter((n) => n !== a)));

/* ---------- nomes dos grupos ---------- */
export const NOMES_DE_GRUPO = {
  numero: { rotulo: '1, 2, 3…', nomes: null },
  letra: { rotulo: 'A, B, C…', nomes: [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ'].map((l) => `Grupo ${l}`) },
  poligono: { rotulo: 'Polígonos', nomes: ['Triângulo', 'Quadrado', 'Pentágono', 'Hexágono', 'Heptágono', 'Octógono', 'Eneágono', 'Decágono', 'Losango', 'Trapézio', 'Retângulo', 'Paralelogramo', 'Dodecágono', 'Icoságono'] },
  solido: { rotulo: 'Sólidos', nomes: ['Cubo', 'Tetraedro', 'Octaedro', 'Dodecaedro', 'Icosaedro', 'Cilindro', 'Cone', 'Esfera', 'Prisma', 'Pirâmide', 'Paralelepípedo', 'Tronco de cone'] },
  gente: { rotulo: 'Matemáticas e matemáticos', nomes: ['Hipátia', 'Euclides', 'Emmy Noether', 'Euler', 'Ada Lovelace', 'Gauss', 'Sophie Germain', 'Arquimedes', 'Maryam Mirzakhani', 'Ramanujan', 'Katherine Johnson', 'Al-Khwarizmi', 'Maria Agnesi', 'Tales', 'Sofia Kovalevskaya', 'Fermat', 'Florence Nightingale', 'Descartes'] },
};
export const nomeDoGrupo = (tipo, i) => NOMES_DE_GRUPO[tipo]?.nomes?.[i] ?? `Grupo ${i + 1}`;

/* ---------- o que fica guardado no navegador ---------- */
export const TURMA_NOVA = {
  nome: 'Minha turma', nomes: '', modo: 'per_group', qtd: 4, sobra: 'perto', titulo: '', estilo: 'numero', funcoes: '',
  evitar: true, curto: false, grande: false,
  faltas: [], diaFaltas: '', juntos: [], separados: [], monitores: [],
  grupos: null, ordem: null, guardado: null, historico: [],
};
const textos = (l) => (Array.isArray(l) ? l.filter((x) => typeof x === 'string' && x) : []);
const listas = (l) => (Array.isArray(l) ? l.map(textos).filter((x) => x.length) : []);

/** Uma turma lida do navegador ou de um arquivo, com tudo que não for do tipo certo trocado pelo padrão. */
export function limpaTurma(o) {
  const t = structuredClone(TURMA_NOVA);
  if (!o || typeof o !== 'object') return t;
  for (const [k, v] of Object.entries(TURMA_NOVA)) if (['string', 'boolean'].includes(typeof v) && typeof o[k] === typeof v) t[k] = o[k];
  const q = Math.round(Number(o.qtd));
  if (q >= 1 && q <= 99) t.qtd = q;
  if (!['per_group', 'num_groups'].includes(t.modo)) t.modo = 'per_group';
  if (!['perto', 'menor', 'maior'].includes(t.sobra)) t.sobra = 'perto';
  if (!NOMES_DE_GRUPO[t.estilo]) t.estilo = 'numero';
  t.nome = t.nome.trim() || TURMA_NOVA.nome;
  t.faltas = textos(o.faltas); t.monitores = textos(o.monitores);
  t.juntos = listas(o.juntos); t.separados = listas(o.separados);
  t.historico = (Array.isArray(o.historico) ? o.historico : []).map((h) => ({ id: Number(h?.id) || 0, titulo: typeof h?.titulo === 'string' ? h.titulo : '', grupos: listas(h?.grupos) })).filter((h) => h.id && h.grupos.length);
  const g = listas(o.grupos);
  if (g.length) {
    t.grupos = g;
    if (Array.isArray(o.ordem) && o.ordem.length === g.length && g.every((_, i) => o.ordem.includes(i))) t.ordem = [...o.ordem];
    if (t.historico.some((h) => h.id === o.guardado)) t.guardado = o.guardado;
  }
  return t;
}
