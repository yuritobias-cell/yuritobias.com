/* ==========================================================================
   As questões do gerador de fatoração: sorteio, resolução e gabarito.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js), sem DOM — dá
   para testar no Node. A página cuida dos controles e da folha.

   cfg traz { letras, lider, cubo, nomeCaso, basico }. No nível padrão, a ordem
   das chamadas ao sorteio em fatorar, desenvolver, fracao e completar, com os
   casos comum, difq, tqp e trin, faz parte do contrato: a URL de uma lista
   guarda só a semente, e um sorteio a mais no caminho muda a lista.
   ========================================================================== */
import {
  MENOS, inteiro, naoZero, escolhe, moeda, pesado, mdc,
  rac, rSoma, rMul, rNeg, rZero, htmlSoma, htmlFrac, nInt, par, mat, nota,
} from './matematica.js';
import { semRepetir } from './equacoes.js';

/* ==========================================================================
   1) MOTOR DE POLINÔMIOS
   Monômio = { c: racional, e: [expoentes] }, com os expoentes alinhados ao
   array de letras da questão — uma letra dá e = [2], duas dão e = [2, 1].
   Só o que a fatoração precisa: multiplicar, quebrar e imprimir.
   ========================================================================== */
const mono = (c, e) => ({ c: typeof c === 'number' ? rac(c) : c, e: e.slice() });
const grauT = (t) => t.e.reduce((s, x) => s + x, 0);

function normaliza(p) {
  const m = new Map();
  for (const t of p) {
    if (rZero(t.c)) continue;
    const k = t.e.join(',');
    const at = m.get(k);
    m.set(k, at ? { c: rSoma(at.c, t.c), e: t.e } : { c: t.c, e: t.e.slice() });
  }
  /* grau total decrescente, desempatando pela primeira letra — a ordem em que
     os livros escrevem. */
  return [...m.values()].filter((t) => !rZero(t.c))
    .sort((a, b) => grauT(b) - grauT(a) || b.e[0] - a.e[0]);
}

/* Os produtos um a um, antes de juntar os termos semelhantes. */
const parcelas = (a, b) =>
  a.flatMap((s) => b.map((t) => ({ c: rMul(s.c, t.c), e: s.e.map((x, i) => x + t.e[i]) })));
const mulPol = (a, b) => normaliza(parcelas(a, b));
const potPol = (p, k) => { let r = p; for (let i = 1; i < k; i++) r = mulPol(r, p); return r; };
const negPol = (p) => p.map((m) => ({ c: rNeg(m.c), e: m.e }));
const valor = (p, vals) => p.reduce((s, t) => s + (t.c.n / t.c.d) * t.e.reduce((k, x, i) => k * vals[i] ** x, 1), 0);

/* As letras de um monômio saem em ordem alfabética: 4ax, e não 4xa. */
const simb = (e, vars) =>
  e.map((k, i) => [vars[i], k]).filter(([, k]) => k > 0).sort((a, b) => (a[0] < b[0] ? -1 : 1))
    .map(([v, k]) => `<i>${v}</i>${k > 1 ? `<sup>${k}</sup>` : ''}`).join('');

const polHtml = (p, vars) => htmlSoma(p.map((t) => ({ c: t.c, s: simb(t.e, vars) })));
/* Um parêntese não parte no fim da linha. */
const junto = (html) => `<span class="nw">${html}</span>`;
const parHtml = (p, vars) => (p.length > 1 ? junto(`(${polHtml(p, vars)})`) : polHtml(p, vars));

/* Produto de fatores: o monômio na frente e os binômios repetidos em potência. */
function produto(fatores, vars) {
  const k = fatores.filter((f) => f.length === 1).reduce((a, b) => (a ? mulPol(a, b) : b), null);
  const grupos = [];
  for (const f of fatores.filter((g) => g.length > 1)) {
    const h = parHtml(f, vars), igual = grupos.find((g) => g.h === h);
    if (igual) igual.n++; else grupos.push({ h, n: 1 });
  }
  const um = k && grauT(k[0]) === 0 && Math.abs(k[0].c.n) === 1 && grupos.length;
  const frente = !k ? '' : um ? (k[0].c.n < 0 ? MENOS : '') : polHtml(k, vars);
  return frente + grupos.map((g) => g.h + (g.n > 1 ? `<sup>${g.n}</sup>` : '')).join('');
}

/* --- fatorar até o fim -----------------------------------------------------
   O que sobra dentro dos parênteses às vezes ainda fatora: 3(x² − 9) é
   3(x + 3)(x − 3). Cobre o que as fábricas produzem: diferença de quadrados e
   trinômio do 2º grau numa letra só. Devolve os fatores; um só = não fatora. */
const raizExata = (n) => { const r = Math.round(Math.sqrt(n)); return n >= 0 && r * r === n ? r : null; };

function quebra(pol) {
  if (pol.length === 2) {
    const [s, t] = pol, a = raizExata(s.c.n), b = raizExata(-t.c.n);
    if (!a || !b || [...s.e, ...t.e].some((x) => x % 2)) return [pol];
    const meio = (m, c) => mono(c, m.e.map((x) => x / 2));
    return [[meio(s, a), meio(t, b)], ...quebra([meio(s, a), meio(t, -b)])];
  }
  if (pol.length !== 3) return [pol];
  const i = pol[0].e.indexOf(2);
  if (i < 0 || pol.some((m, g) => m.e.some((x, j) => x !== (j === i ? 2 - g : 0)))) return [pol];
  const [a, b, c] = pol.map((m) => m.c.n), r = raizExata(b * b - 4 * a * c);
  if (r === null) return [pol];
  return [rac(-b + r, 2 * a), rac(-b - r, 2 * a)]
    .map((z) => [mono(z.d, pol[1].e), mono(-z.n, pol[2].e)]);
}
const completa = (fatores) => fatores.flatMap((f) => (f.length > 1 ? quebra(f) : [f]));

const nomeDe = (pol) => (pol.length === 2 ? 'diferença de quadrados'
  : raizExata(pol[1].c.n ** 2 - 4 * pol[0].c.n * pol[2].c.n) === 0 ? 'trinômio quadrado perfeito' : 'trinômio do 2º grau');

/* ==========================================================================
   2) FÁBRICA DE FATORES
   Nada é sorteado já expandido: sorteiam-se os fatores e multiplica-se. É o
   que garante que toda questão fature nos inteiros — um trinômio sorteado ao
   acaso quase nunca fatora.
   ========================================================================== */
/* Um fator só está fatorado até o fim se os seus coeficientes não tiverem
   divisor comum: (2x + 8)(y − 3) esconde um 2 que deveria estar em evidência. */
const primitivo = (pol) => pol.reduce((g, t) => mdc(g, Math.abs(t.c.n)), 0) === 1;

const PARES = [['x', 'y'], ['a', 'b'], ['m', 'n'], ['x', 'y'], ['x', 'a']];
const SOZINHAS = ['x', 'x', 'x', 'x', 'a', 'y', 'm'];

export function sorteiaVars(cfg) {
  const duas = cfg.letras === 'duas' || (cfg.letras === 'sorteadas' && moeda(0.4));
  return duas ? escolhe(PARES).slice() : [escolhe(SOZINHAS)];
}

/* expoentes de "a primeira letra elevada a k" e "a segunda elevada a k" */
const eA = (vars, k) => (vars.length === 2 ? [k, 0] : [k]);
const eB = (vars, k) => (vars.length === 2 ? [0, k] : [0]);
const eZero = (vars) => (vars.length === 2 ? [0, 0] : [0]);

/* Coeficiente da frente: 1, a menos que a opção esteja ligada no nível padrão. */
const comLider = (cfg) => cfg.lider && !cfg.basico;

/* A peça pronta: a questão expandida, os fatores e como escrevê-los. */
const fazPeca = (vars, caso, nome, fatores, dados) => ({
  caso, nome, fatores, dados, expandido: fatores.reduce(mulPol), prodHtml: produto(fatores, vars),
});

/* --- diferença de quadrados: (A·u + B·v)(A·u − B·v) ----------------------- */
function fabDifq(vars, cfg) {
  const dois = vars.length === 2;
  const A = comLider(cfg) ? pesado([[1, 5], [2, 3], [3, 2], [4, 1], [5, 1], [6, 1]]) : 1;
  const B = inteiro(1, cfg.basico ? 10 : 12);
  const m = cfg.basico ? 1 : pesado([[1, 8], [2, 2]]);
  const n = !dois ? 0 : cfg.basico ? 1 : pesado([[1, 8], [2, 2]]);
  const u = eA(vars, m), v = dois ? eB(vars, n) : eZero(vars);
  if (A === 1 && B === 1 || mdc(A, B) !== 1) return null;
  /* sem normaliza: em (x + 5a²)(x − 5a²) a ordem por grau poria −5a² na frente */
  const f1 = [mono(A, u), mono(B, v)], f2 = [mono(A, u), mono(-B, v)];
  const pc = fazPeca(vars, 'difq', 'diferença de quadrados', [f1, f2], { A, B, u, v, f1, f2 });
  pc.expandido = [mono(A * A, u.map((x) => 2 * x)), mono(-B * B, v.map((x) => 2 * x))];
  return pc;
}

/* --- trinômio quadrado perfeito: (A·u ± B·v)² ----------------------------- */
function fabTqp(vars, cfg) {
  const dois = vars.length === 2;
  const A = comLider(cfg) ? pesado([[1, 6], [2, 3], [3, 2], [4, 1], [5, 1]]) : 1;
  const B = inteiro(1, cfg.basico ? 10 : 12);
  const sinal = moeda(0.5) ? 1 : -1;
  const u = eA(vars, cfg.basico ? 1 : pesado([[1, 8], [2, 2]]));
  const v = dois ? eB(vars, 1) : eZero(vars);
  if (A === 1 && B === 1 || mdc(A, B) !== 1) return null;
  const f = normaliza([mono(A, u), mono(sinal * B, v)]);
  return fazPeca(vars, 'tqp', 'trinômio quadrado perfeito', [f, f], { A, B, sinal, u, v, f });
}

/* --- trinômio do 2º grau: (a·u + p·v)(b·u + q·v) -------------------------- */
function fabTrin(vars, cfg) {
  const dois = vars.length === 2;
  const u = eA(vars, 1), v = dois ? eB(vars, 1) : eZero(vars);
  const usaLider = comLider(cfg) && moeda(0.32);
  const a = usaLider ? inteiro(2, 4) : 1;
  const lim = cfg.basico ? 6 : 9;
  const p = naoZero(-lim, lim), q = naoZero(-lim, lim);
  if (a === 1 && p === q) return null;                    // seria quadrado perfeito
  /* Com mdc(a, p) > 1 o próprio binômio (a·u + p) teria fator comum, e a
     resposta (4a + 8)(a + 2) não estaria fatorada até o fim. */
  if (mdc(a, Math.abs(p)) !== 1) return null;
  const f1 = normaliza([mono(a, u), mono(p, v)]);
  const f2 = normaliza([mono(1, u), mono(q, v)]);
  const pc = fazPeca(vars, 'trin', 'trinômio do 2º grau', [f1, f2], { a, p, q, f1, f2 });
  return pc.expandido.length === 3 ? pc : null;           // sem termo do meio não é trinômio
}

/* --- fator comum: k·u^i·v^j vezes um polinômio de conteúdo 1 -------------- */
function fabComum(vars, cfg) {
  const dois = vars.length === 2, { basico } = cfg;
  const k = pesado(basico ? [[2, 3], [3, 3], [4, 2], [5, 2]]
                          : [[2, 3], [3, 4], [4, 3], [5, 3], [6, 2], [7, 1], [8, 1], [9, 1]]);
  const i = inteiro(0, basico ? 1 : 2), j = dois ? inteiro(0, 1) : 0;
  const fator = [mono(k, dois ? [i, j] : [i])];

  /* O último termo é constante e o mdc dos coeficientes é 1: com isso o fator
     posto em evidência é mesmo o máximo, e a resposta é única. */
  const nt = basico || moeda(0.65) ? 2 : 3;
  const lim = basico ? 6 : 9;
  const cs = [], es = [];
  for (let t = 0; t < nt - 1; t++) {
    cs.push(naoZero(-lim, lim));
    es.push(dois ? [inteiro(1, 2), inteiro(0, 1)] : [inteiro(1, 2)]);
  }
  cs.push(naoZero(-lim, lim));
  es.push(eZero(vars));
  if (cs.reduce((g, c) => mdc(g, Math.abs(c)), 0) !== 1) return null;
  let dentro = normaliza(cs.map((c, t) => mono(c, es[t])));
  if (dentro.length !== nt) return null;

  /* Convenção dos livros: o que fica dentro do parêntese começa positivo, e o
     sinal de menos, quando existe, vai para o fator em evidência. */
  let posto = fator;
  if (dentro[0].c.n < 0) { dentro = negPol(dentro); posto = negPol(fator); }
  if (basico && (posto[0].c.n < 0 || quebra(dentro).length > 1)) return null;
  return fazPeca(vars, 'comum', 'fator comum', [posto, dentro], { fator: posto, dentro });
}

/* --- agrupamento: (A·u + B)(C·w + D), quatro termos ----------------------- */
function fabAgrupamento(vars, cfg) {
  const dois = vars.length === 2, { basico } = cfg, lim = basico ? 6 : 8;
  const z = eZero(vars);
  const f1 = normaliza([mono(basico ? 1 : pesado([[1, 6], [2, 2], [3, 1]]), eA(vars, 1)), mono(naoZero(-lim, lim), z)]);
  const f2 = normaliza([mono(basico ? 1 : pesado([[1, 6], [2, 2]]), dois ? eB(vars, 1) : eA(vars, 2)), mono(naoZero(-lim, lim), z)]);
  const pc = fazPeca(vars, 'comum', 'agrupamento', [f1, f2], { f1, f2 });
  if (pc.expandido.length !== 4 || !primitivo(f1) || !primitivo(f2)) return null;
  return basico && quebra(f2).length > 1 ? null : pc;
}

/* --- soma e diferença de cubos: (A·u ± B·v)(A²u² ∓ AB·uv + B²v²) ---------- */
function fabCubos(vars, cfg) {
  const u = eA(vars, 1), v = vars.length === 2 ? eB(vars, 1) : eZero(vars);
  const A = comLider(cfg) ? pesado([[1, 6], [2, 2], [3, 1]]) : 1;
  const B = inteiro(1, cfg.basico ? 4 : 6), sinal = moeda(0.5) ? 1 : -1;
  if (mdc(A, B) !== 1) return null;
  const f1 = normaliza([mono(A, u), mono(sinal * B, v)]);
  const f2 = normaliza([mono(A * A, u.map((x) => 2 * x)), mono(-sinal * A * B, u.map((x, i) => x + v[i])), mono(B * B, v.map((x) => 2 * x))]);
  return fazPeca(vars, 'cubos', sinal > 0 ? 'soma de cubos' : 'diferença de cubos', [f1, f2], { A, B, sinal, u, v });
}

/* --- fatoração completa: dois casos na mesma expressão ---------------------
   `meio` é a expressão depois do primeiro passo; as notas dizem o que se fez. */
function fabCompl(vars, cfg) {
  const dois = vars.length === 2, z = eZero(vars), v = dois ? eB(vars, 1) : z;
  const bin = (a, b) => normaliza([mono(a, eA(vars, 1)), mono(b, v)]);
  const curtos = [['difq', 4], ['tqp', 3], ['trin', 3]];
  const tipo = pesado(cfg.basico || cfg.curto ? curtos : [...curtos, ['quarta', 2], ['grupo', 2], ['bi', 1]]);
  const pronta = (fatores, meio, abre, fecha, dados) =>
    fazPeca(vars, 'compl', 'fatoração completa', fatores, { tipo, meio: produto(meio, vars), abre, fecha, ...dados });
  const aindaDe = (f) => `${parHtml(f, vars)} ainda fatora: é ${nomeDe(f) === 'diferença de quadrados' ? 'uma' : 'um'} ${nomeDe(f)}.`;

  if (tipo === 'quarta') {
    const a = comLider(cfg) && moeda(0.25) ? 2 : 1, b = inteiro(1, 3);
    if (mdc(a, b) !== 1) return null;
    const quad = (s) => normaliza([mono(a * a, eA(vars, 2)), mono(s * b * b, v.map((x) => 2 * x))]);
    return pronta([quad(1), bin(a, b), bin(a, -b)], [quad(1), quad(-1)],
      'Diferença de quadrados, porque a quarta potência é o quadrado do quadrado.',
      `${aindaDe(quad(-1))} A soma ${parHtml(quad(1), vars)} não fatora.`);
  }
  if (tipo === 'grupo') {
    const p = naoZero(-6, 6), b = inteiro(1, 6), quad = mulPol(bin(1, b), bin(1, -b));
    return pronta([bin(1, p), bin(1, b), bin(1, -b)], [bin(1, p), quad], 'Agrupando os termos dois a dois:', aindaDe(quad), { antes: evidencia(bin(1, p), quad, vars) });
  }
  if (tipo === 'bi') {
    const a = inteiro(1, 5), b = inteiro(1, 5);
    if (a >= b) return null;
    const qa = mulPol(bin(1, a), bin(1, -a)), qb = mulPol(bin(1, b), bin(1, -b));
    const x2 = `<i>${vars[0]}</i><sup>2</sup>`;
    return pronta([bin(1, a), bin(1, -a), bin(1, b), bin(1, -b)], [qa, qb],
      `Trate ${x2} como a incógnita: é um trinômio do 2º grau em ${x2}.`, 'Os dois fatores são diferenças de quadrados.');
  }

  const k = pesado([[1, 3], [2, 4], [3, 4], [4, 1], [5, 2]]), i = inteiro(0, cfg.basico ? 1 : 2);
  if (k === 1 && i === 0) return null;
  const fora = [mono(k, eA(vars, i))], lim = cfg.basico ? 6 : 9;
  let A = 1, p, q;
  if (tipo === 'difq') {
    A = comLider(cfg) ? pesado([[1, 6], [2, 2], [3, 1]]) : 1;
    p = inteiro(1, lim); q = -p;
    if (mdc(A, p) !== 1) return null;
  } else if (tipo === 'tqp') { p = naoZero(-lim, lim); q = p; }
  else { p = naoZero(-lim, lim); q = naoZero(-lim, lim); if (Math.abs(p) === Math.abs(q)) return null; }
  const f1 = bin(A, p), f2 = bin(A, q), dentro = mulPol(f1, f2);
  return pronta([fora, f1, f2], [fora, dentro], `Primeiro, o fator comum: ${polHtml(fora, vars)}.`,
    aindaDe(dentro), { fora, f1, f2, q, v });
}

const FABRICA = {
  difq: fabDifq,
  tqp: fabTqp,
  trin: fabTrin,
  comum: (vars, cfg) => (moeda(0.62) ? fabComum(vars, cfg) : fabAgrupamento(vars, cfg)),
  cubos: fabCubos,
  compl: fabCompl,
};

/* Tenta até sair uma peça válida — as fábricas recusam o que ficaria feio. */
function tenta(fabrica, vars, cfg) {
  for (let t = 0; t < 60; t++) {
    const p = fabrica(vars, cfg);
    if (p && p.expandido.length) return p;
  }
  return null;
}
const peca = (caso, vars, cfg) => tenta(FABRICA[caso], vars, cfg);

/* ==========================================================================
   3) AJUDANTES DE ESCRITA
   ========================================================================== */
const E = ' &nbsp;&nbsp; ';
const LOGO = ' &nbsp;⟹&nbsp; ';
const MM = (neg) => (neg ? MENOS : '+');
const selo = (nome, cfg) => (cfg.nomeCaso && nome ? `<span class="caso">${nome}</span>` : '');
const ordem = (verbo, resto) => `<span class="ordem">${verbo}</span> ${resto}`;
const milhar = (n) => (n < 0 ? MENOS : '') + Math.abs(n).toLocaleString('pt-BR');

/* Monômios que aparecem nas fórmulas: a, b, a², 2ab… de uma peça com A, B, u e v. */
function termos({ A, B, u, v }, vars) {
  const m = (c, i, j) => polHtml([mono(c, u.map((x, k) => i * x + j * v[k]))], vars);
  return {
    a: m(A, 1, 0), b: m(B, 0, 1), a2: m(A * A, 2, 0), b2: m(B * B, 0, 2), ab: m(A * B, 1, 1), ab2: m(2 * A * B, 1, 1),
    a3: m(A ** 3, 3, 0), b3: m(B ** 3, 0, 3), a2b: m(3 * A * A * B, 2, 1), ab2t: m(3 * A * B * B, 1, 2),
  };
}

/* As letras das fórmulas: a e b, a menos que a questão já use uma delas — "a = a" não ajuda. */
const formula = (vars) => (vars.some((v) => v === 'a' || v === 'b') ? ['p', 'q'] : ['a', 'b']).map((v) => `<i>${v}</i>`);

const questao = (html, resposta, passos, final = resposta) =>
  ({ html, resposta, passos: semRepetir([...passos, mat(final, true)], html) });

/* ==========================================================================
   4) FATORAR
   ========================================================================== */
function passosFatorar(p, vars) {
  const d = p.dados, [fa, fb] = formula(vars);
  if (p.caso === 'difq') {
    const { a, b } = termos(d, vars);
    return [
      nota(`Diferença de quadrados: ${fa}<sup>2</sup> ${MENOS} ${fb}<sup>2</sup> = (${fa} + ${fb})(${fa} ${MENOS} ${fb}).`),
      mat(`${fa} = ${a}${E}${fb} = ${b}`),
    ];
  }
  if (p.caso === 'tqp') {
    const { a, b, ab2 } = termos(d, vars), s = MM(d.sinal < 0);
    return [
      nota(`Quadrado perfeito: (${fa} ${s} ${fb})<sup>2</sup> = ${fa}<sup>2</sup> ${s} 2${fa}${fb} + ${fb}<sup>2</sup>.`),
      mat(`${fa} = ${a}${E}${fb} = ${b}${E}2${fa}${fb} = ${ab2} ✓`),
    ];
  }
  if (p.caso === 'cubos') {
    const { a, b } = termos(d, vars), s = MM(d.sinal < 0), t = MM(d.sinal > 0);
    return [
      nota(`${d.sinal > 0 ? 'Soma' : 'Diferença'} de cubos: ${fa}<sup>3</sup> ${s} ${fb}<sup>3</sup> = `
         + `(${fa} ${s} ${fb})(${fa}<sup>2</sup> ${t} ${fa}${fb} + ${fb}<sup>2</sup>).`),
      mat(`${fa} = ${a}${E}${fb} = ${b}`),
    ];
  }
  if (p.caso === 'trin') {
    const [t2, t1, t0] = p.expandido, ac = t2.c.n * t0.c.n, b = t1.c.n;
    const m = d.a * d.q, n = d.p;
    const dupla = mat(`${par(m)} + ${par(n)} = ${nInt(b)}${E}${par(m)}·${par(n)} = ${nInt(ac)}`);
    if (d.a === 1) return [nota(`Soma e produto: procure a dupla que soma ${nInt(b)} e multiplica ${nInt(ac)}.`), dupla];
    const [x, y] = d.f1;
    return [
      nota(`Procure a dupla que soma ${nInt(b)} e multiplica ${d.a}·${par(t0.c.n)} = ${nInt(ac)}, `
         + 'e use-a para partir o termo do meio.'),
      dupla,
      mat(polHtml(parcelas(d.f1, d.f2), vars)),
      mat(evidencia([x, y], d.f2, vars)),
    ];
  }
  if (p.caso === 'compl') return [nota(d.abre), ...(d.antes ? [mat(d.antes)] : []), mat(d.meio), nota(d.fecha)];
  if (p.nome === 'agrupamento') {
    const { f1, f2 } = d;
    return [
      nota('Agrupe dois a dois e ponha o fator comum de cada grupo em evidência.'),
      mat(`(${polHtml(mulPol([f1[0]], f2), vars)}) + (${polHtml(mulPol([f1[1]], f2), vars)})`),
      mat(evidencia(f1, f2, vars)),
      nota(`O binômio ${parHtml(f2, vars)} se repete: é ele que vai para fora.`),
    ];
  }
  return [nota(`O que se repete em todos os termos é ${polHtml(d.fator, vars)} — esse é o fator comum.`)];
}

/* f[0]·(g) ± f[1]·(g), com o sinal do segundo já fora: nunca "+ −3(x + 1)". */
function evidencia(f, g, vars) {
  const abs = (t) => polHtml([{ c: rac(Math.abs(t.c.n), t.c.d), e: t.e }], vars);
  return `${abs(f[0])}${parHtml(g, vars)} ${MM(f[1].c.n < 0)} ${abs(f[1])}${parHtml(g, vars)}`;
}

function qFatorar(caso, vars, cfg) {
  const p = peca(caso, vars, cfg);
  if (!p) return null;
  const passos = passosFatorar(p, vars);
  let resp = p.prodHtml, final = resp;

  /* O caso pedido termina aqui, mas algum fator pode ainda fatorar: o gabarito
     mostra as duas formas, a do caso e a completa. */
  const sobra = p.fatores.filter((f) => f.length > 1 && quebra(f).length > 1);
  if (sobra.length) {
    const f = sobra[0], fim = produto(completa(p.fatores), vars);
    passos.push(mat(resp), nota(`${parHtml(f, vars)} ainda fatora: é ${f.length === 2 ? 'uma' : 'um'} ${nomeDe(f)}.`));
    final = fim;
    resp = `${resp} = ${fim}`;
  }
  return questao(ordem('Fatore:', polHtml(p.expandido, vars)), resp + selo(p.nome, cfg), passos, final);
}

/* ==========================================================================
   5) DESENVOLVER
   ========================================================================== */
function qDesenvolver(caso, vars, cfg) {
  const [fa, fb] = formula(vars);
  const pede = (h) => ordem('Desenvolva:', h);

  /* O cubo do binômio entra por opção, e só no lugar do quadrado. */
  if (caso === 'tqp' && cfg.cubo && moeda(0.4)) {
    const p = peca('tqp', vars, cfg);
    if (!p) return null;
    const { f, sinal } = p.dados, exp = polHtml(potPol(f, 3), vars), s = MM(sinal < 0), t = termos(p.dados, vars);
    return questao(pede(`${parHtml(f, vars)}<sup>3</sup>`), exp + selo('cubo do binômio', cfg), [
      nota(`(${fa} ${s} ${fb})<sup>3</sup> = ${fa}<sup>3</sup> ${s} 3${fa}<sup>2</sup>${fb} `
         + `+ 3${fa}${fb}<sup>2</sup> ${s} ${fb}<sup>3</sup>`),
      mat(`${fa} = ${t.a}${E}${fb} = ${t.b}`),
      mat(`${fa}<sup>3</sup> = ${t.a3}${E}3${fa}<sup>2</sup>${fb} = ${t.a2b}${E}3${fa}${fb}<sup>2</sup> = ${t.ab2t}${E}${fb}<sup>3</sup> = ${t.b3}`),
    ], exp);
  }

  const p = peca(caso, vars, caso === 'compl' ? { ...cfg, curto: true } : cfg);
  if (!p) return null;
  const d = p.dados, exp = polHtml(p.expandido, vars);
  let passos, rotulo = 'distributiva';
  if (p.caso === 'difq') {
    const t = termos(d, vars);
    rotulo = 'produto da soma pela diferença';
    passos = [
      nota(`Produto da soma pela diferença: (${fa} + ${fb})(${fa} ${MENOS} ${fb}) = ${fa}<sup>2</sup> ${MENOS} ${fb}<sup>2</sup>.`),
      mat(`${fa} = ${t.a}${E}${fb} = ${t.b}`),
      mat(`${fa}<sup>2</sup> = ${t.a2}${E}${fb}<sup>2</sup> = ${t.b2}`),
    ];
  } else if (p.caso === 'tqp') {
    const t = termos(d, vars), s = MM(d.sinal < 0);
    rotulo = 'quadrado do binômio';
    passos = [
      nota(`Quadrado do binômio: (${fa} ${s} ${fb})<sup>2</sup> = ${fa}<sup>2</sup> ${s} 2${fa}${fb} + ${fb}<sup>2</sup>.`),
      mat(`${fa} = ${t.a}${E}${fb} = ${t.b}`),
      mat(`${fa}<sup>2</sup> = ${t.a2}${E}2${fa}${fb} = ${t.ab2}${E}${fb}<sup>2</sup> = ${t.b2}`),
    ];
  } else if (p.caso === 'cubos') {
    rotulo = p.nome;
    passos = [
      nota(`É a forma fatorada da ${p.nome}. Na distributiva, os termos do meio se cancelam:`),
      mat(polHtml(parcelas(...p.fatores), vars)),
    ];
  } else if (p.caso === 'compl') {
    passos = [
      nota(`Multiplique primeiro os parênteses, e só depois por ${polHtml(d.fora, vars)}.`),
      mat(`${produto([d.f1, d.f2], vars)} = ${polHtml(mulPol(d.f1, d.f2), vars)}`),
      mat(d.meio),
    ];
  } else {
    passos = [
      nota(p.nome === 'fator comum' ? 'Distributiva: o fator de fora multiplica cada termo do parêntese.'
                                    : 'Distributiva: cada termo do primeiro fator multiplica cada termo do segundo.'),
      mat(polHtml(parcelas(...p.fatores), vars)),
    ];
  }
  return questao(pede(p.prodHtml), exp + selo(rotulo, cfg), passos, exp);
}

/* ==========================================================================
   6) FRAÇÕES ALGÉBRICAS
   Numerador e denominador são construídos com exatamente um fator em comum:
   o corte é único e a resposta não admite dúvida.
   ========================================================================== */
const difere = (letra, valores) =>
  valores.map((n) => `<i>${letra}</i> ≠ ${nInt(n)}`).join(', ').replace(/, ([^,]*)$/, ' e $1');
const comCondicao = (resp, ce) => `${resp}<span class="pergunta">Com ${ce}.</span>`;

/* Fração já reduzida: some o denominador 1 e não põe parêntese em fator sozinho. */
function fracaoDe(nums, dens, vars) {
  const lado = (fs) => { const uteis = fs.filter((f) => !(f.length === 1 && grauT(f[0]) === 0 && f[0].c.n === 1));
    return !uteis.length ? '1' : uteis.length === 1 ? polHtml(uteis[0], vars) : produto(uteis, vars); };
  const n = lado(nums), d = lado(dens);
  return d === '1' ? n : htmlFrac(n, d);
}

function simplifica(vars, { F, A, B, nomeN, nomeD, proibidos }) {
  const ce = difere(vars[0], proibidos), resp = fracaoDe(lista(A), lista(B), vars);
  const N = lista(A).reduce(mulPol, F), D = lista(B).reduce(mulPol, F);
  return questao(ordem('Simplifique:', htmlFrac(polHtml(N, vars), polHtml(D, vars))), comCondicao(resp, ce), [
    nota(`Fatore os dois: no numerador, ${nomeN}; no denominador, ${nomeD}. O fator ${parHtml(F, vars)} se repete.`),
    mat(htmlFrac(produto([...lista(A).filter((f) => f.length === 1), F, ...lista(A).filter((f) => f.length > 1)], vars),
                 produto([...lista(B).filter((f) => f.length === 1), F, ...lista(B).filter((f) => f.length > 1)], vars))),
    nota(`Condição de existência, lida no denominador <b>antes</b> do corte: ${ce}.`),
    nota(`${parHtml(F, vars)} cancela em cima e embaixo.`),
  ], resp);
}
/* A e B vêm como um polinômio só ou como lista de fatores. */
const lista = (x) => (Array.isArray(x[0]) ? x : [x]);

function qFracao(caso, vars, cfg) {
  const u = eA(vars, 1), z = eZero(vars), lim = cfg.basico ? 6 : 9;
  const bin = (k) => normaliza([mono(1, u), mono(k, z)]);
  const doisBin = 'o produto de dois binômios';

  if (caso === 'cubos') {
    for (let t = 0; t < 80; t++) {
      const p = naoZero(-5, 5), s = naoZero(-lim, lim);
      if (p === s) continue;
      const A = normaliza([mono(1, eA(vars, 2)), mono(-p, u), mono(p * p, z)]);
      return simplifica(vars, { F: bin(p), A, B: bin(s), proibidos: [-p, -s], nomeD: doisBin,
        nomeN: p > 0 ? 'soma de cubos' : 'diferença de cubos' });
    }
  }
  if (caso === 'compl') {
    for (let t = 0; t < 80; t++) {
      const k1 = inteiro(1, 6), k2 = inteiro(1, 6), p = naoZero(-lim, lim), q = naoZero(-lim, lim);
      if (p === q || (k1 === 1 && k2 === 1)) continue;
      const g = mdc(k1, k2), F = bin(p), ce = difere(vars[0], [0, -p]);
      const n = [mono(k1, z)], x = [mono(k2, u)];
      const resp = fracaoDe([[mono(k1 / g, z)], bin(q)], [[mono(k2 / g, u)]], vars);
      return questao(
        ordem('Simplifique:', htmlFrac(polHtml([n, F, bin(q)].reduce(mulPol), vars), polHtml(mulPol(x, F), vars))),
        comCondicao(resp, ce), [
          nota(k1 > 1 ? `No numerador, ponha o ${k1} em evidência e fatore o trinômio; no denominador, o fator comum é ${polHtml(x, vars)}.`
                      : `Fatore o numerador; no denominador, o fator comum é ${polHtml(x, vars)}.`),
          mat(htmlFrac(produto([n, F, bin(q)], vars), produto([x, F], vars))),
          nota(`Condição de existência, lida no denominador <b>antes</b> do corte: ${ce}.`),
          nota(`${parHtml(F, vars)} cancela em cima e embaixo${g > 1 ? `, e ${k1} e ${k2} dividem por ${g}` : ''}.`),
        ], resp);
    }
  }

  for (let t = 0; t < 80; t++) {
    const p = naoZero(-lim, lim), q = naoZero(-lim, lim);
    let s = naoZero(-lim, lim);
    if (p === q || p === s || q === s) continue;
    /* Na diferença de quadrados, s = −p daria (x² − 16)/(x² − 16). O q não é usado
       nesse caso e já é diferente dos dois: entra no lugar de s, sem sorteio a mais —
       que mudaria o resto das listas antigas. */
    if (caso === 'difq' && s === -p) s = q;
    const F = bin(p), B = bin(s);
    let A, nomeN;
    if (caso === 'difq')      { A = bin(-p); nomeN = 'diferença de quadrados'; }
    else if (caso === 'tqp')  { A = F; nomeN = 'trinômio quadrado perfeito'; }
    else if (caso === 'comum'){ A = [mono(inteiro(2, 7), z)]; nomeN = 'fator comum'; }
    else                      { A = bin(q); nomeN = q === -p ? 'diferença de quadrados' : 'trinômio do 2º grau'; }
    return simplifica(vars, { F, A, B, nomeN, proibidos: [-p, -s],
      nomeD: s === -p ? 'diferença de quadrados' : doisBin });
  }
  return null;
}

/* --- operar com frações algébricas ----------------------------------------- */
function qOperar(caso, vars, cfg) {
  const x = vars[0], V = [x], X = `<i>${x}</i>`, lim = cfg.basico ? 6 : 9;
  const c = (k) => [mono(k, [0])], bin = (k) => [mono(1, [1]), mono(k, [0])], h = (p) => polHtml(p, V);
  const sub = pesado(cfg.basico ? [['vezes', 3], ['igual', 3]] : [['vezes', 3], ['dividido', 2], ['igual', 2], ['mmc', 3], ['mmcq', 2]]);
  const efetue = (conta) => ordem('Efetue e simplifique:', conta);

  for (let t = 0; t < 200; t++) {
    const p = naoZero(-lim, lim), q = naoZero(-lim, lim), r = naoZero(-lim, lim);

    if (sub === 'vezes' || sub === 'dividido') {
      const k1 = inteiro(2, 6), k2 = inteiro(2, 6), ex = inteiro(1, 2);
      if (new Set([p, q, r]).size < 3) continue;
      const g = mdc(k1, k2), dir = cfg.basico ? [bin(p)] : [bin(p), bin(r)];
      const kx = [mono(k1, [1])], ky = [mono(k2, [ex])];
      const n1 = h(mulPol(bin(p), bin(q))), d1 = h(kx), n2 = h(ky), d2 = h(dir.reduce(mulPol));
      const resp = fracaoDe([[mono(k2 / g, [ex - 1])], bin(q)], [c(k1 / g), ...dir.slice(1)], V);
      const ce = difere(x, [0, -p, ...(cfg.basico ? [] : [-r])]);
      const vezes = `${htmlFrac(n1, d1)} · ${htmlFrac(n2, d2)}`;
      return questao(efetue(sub === 'vezes' ? vezes : `${htmlFrac(n1, d1)} ÷ ${htmlFrac(d2, n2)}`), comCondicao(resp, ce), [
        ...(sub === 'dividido' ? [nota('Dividir por uma fração é multiplicar pela inversa:'), mat(vezes)] : []),
        nota('Fatore tudo antes de multiplicar:'),
        mat(`${htmlFrac(produto([bin(p), bin(q)], V), d1)} · ${htmlFrac(n2, dir.length > 1 ? produto(dir, V) : h(dir[0]))}`),
        nota(`O que aparece em cima e embaixo cancela: ${parHtml(bin(p), V)}${g > 1 ? `, ${X} e o divisor comum ${g} de ${k1} e ${k2}` : ` e ${X}`}. Condição de existência: ${ce}.`),
      ], resp);
    }

    if (sub === 'igual') {
      /* N/(x + p) com N = (x + p)(x + q), partido em dois pedaços */
      const usaDif = moeda(0.5), qq = usaDif ? -p : q;
      if (p + qq === 0 !== usaDif || p === qq) continue;
      const N = mulPol(bin(p), bin(qq)), ult = N[N.length - 1], resto = N.slice(0, -1);
      const D = h(bin(p)), ce = difere(x, [-p]);
      return questao(efetue(`${htmlFrac(h(resto), D)} ${MM(ult.c.n < 0)} ${htmlFrac(String(Math.abs(ult.c.n)), D)}`), comCondicao(h(bin(qq)), ce), [
        nota('Os denominadores são iguais: junte os numeradores.'), mat(htmlFrac(h(N), D)),
        nota(`O numerador é ${usaDif ? 'uma diferença de quadrados' : 'um trinômio do 2º grau'}:`),
        mat(htmlFrac(produto([bin(p), bin(qq)], V), D)),
        nota(`${parHtml(bin(p), V)} cancela, com ${ce}.`),
      ], h(bin(qq)));
    }

    const m = inteiro(1, 6), n = inteiro(1, 6), s = moeda(0.5) ? 1 : -1;
    if (sub === 'mmc') {
      if (p === q) continue;
      const D = produto([bin(p), bin(q)], V), ce = difere(x, [-p, -q]);
      const cru = `${parcela(m, bin(q))} ${MM(s < 0)} ${parcela(n, bin(p))}`;
      const N = normaliza([mono(m + s * n, [1]), mono(m * q + s * n * p, [0])]);
      const resp = htmlFrac(h(N), D);
      return questao(efetue(`${htmlFrac(m, h(bin(p)))} ${MM(s < 0)} ${htmlFrac(n, h(bin(q)))}`), comCondicao(resp, ce), [
        nota(`O denominador comum é o produto ${D}. Cada numerador é multiplicado pelo que falta no seu denominador:`),
        mat(htmlFrac(cru, D)), nota(`Condição de existência: ${ce}.`),
      ], resp);
    }
    /* m/(x + p) ± n/(x² − p²): a raiz do numerador não pode ser p, ou haveria outro corte */
    if (2 * m * -p === -s * n) continue;
    const D = h(mulPol(bin(p), bin(-p))), ce = difere(x, [Math.abs(p), -Math.abs(p)]);
    const N = normaliza([mono(m, [1]), mono(-m * p + s * n, [0])]);
    if (s * n === 0 || valor(N, [p]) === 0 || valor(N, [-p]) === 0) continue;
    const resp = htmlFrac(h(N), D);
    return questao(efetue(`${htmlFrac(m, h(bin(p)))} ${MM(s < 0)} ${htmlFrac(n, D)}`), comCondicao(resp, ce), [
      nota(`Como ${D} = ${produto([bin(p), bin(-p)], V)}, ele já serve de denominador comum.`),
      mat(htmlFrac(`${parcela(m, bin(-p))} ${MM(s < 0)} ${n}`, D)), nota(`Condição de existência: ${ce}.`),
    ], resp);
  }
  return null;

  function parcela(k, pol) { return k === 1 ? parHtml(pol, V) : `${k}${parHtml(pol, V)}`; }
}

/* ==========================================================================
   7) COMPLETAR A IDENTIDADE
   ========================================================================== */
const LAC = '<span class="lacuna"></span>';
const respLacunas = (its) => (its.length === 1 ? its[0] : its.map((v, i) => `${i + 1}ª: ${v}`).join(' &nbsp;·&nbsp; '));

function qCompletar(caso, vars, cfg) {
  /* No fator comum a lacuna é o monômio em evidência — o agrupamento, que
     divide a mesma chave, não serve a esse molde. */
  const p = caso === 'comum' ? tenta(fabComum, vars, cfg) : peca(caso, vars, caso === 'compl' ? { ...cfg, curto: true } : cfg);
  if (!p) return null;
  const d = p.dados, [fa, fb] = formula(vars);
  const sai = (html, lacunas, passos) =>
    questao(ordem('Complete:', html), respLacunas(lacunas) + selo(p.nome, cfg), passos, respLacunas(lacunas));

  if (p.caso === 'tqp') {
    const t = termos(d, vars), s = MM(d.sinal < 0);
    return sai(`${t.a2} ${s} ${LAC} + ${t.b2} = ${junto(`(${t.a} ${s} ${LAC})<sup>2</sup>`)}`, [t.ab2, t.b], [
      nota(`Compare com ${fa}<sup>2</sup> ${s} 2${fa}${fb} + ${fb}<sup>2</sup> = (${fa} ${s} ${fb})<sup>2</sup>: faltam 2${fa}${fb} e ${fb}.`),
      mat(`${fa} = ${t.a}${E}${fb} = ${t.b}${E}2${fa}${fb} = ${t.ab2}`),
    ]);
  }
  if (p.caso === 'difq') {
    const t = termos(d, vars);
    return sai(`${t.a2} ${MENOS} ${LAC} = ${junto(`(${t.a} + ${t.b})`)}${junto(`(${t.a} ${MENOS} ${LAC})`)}`, [t.b2, t.b], [
      nota(`Compare com ${fa}<sup>2</sup> ${MENOS} ${fb}<sup>2</sup> = (${fa} + ${fb})(${fa} ${MENOS} ${fb}): faltam ${fb}<sup>2</sup> e ${fb}.`),
      mat(`${fb} = ${t.b}${LOGO}${fb}<sup>2</sup> = ${t.b2}`),
    ]);
  }
  if (p.caso === 'cubos') {
    const t = termos(d, vars), s = MM(d.sinal < 0), o = MM(d.sinal > 0);
    return sai(`${t.a3} ${s} ${t.b3} = ${junto(`(${t.a} ${s} ${LAC})`)}${junto(`(${t.a2} ${o} ${LAC} + ${t.b2})`)}`, [t.b, t.ab], [
      nota(`Compare com ${fa}<sup>3</sup> ${s} ${fb}<sup>3</sup> = (${fa} ${s} ${fb})(${fa}<sup>2</sup> ${o} ${fa}${fb} + ${fb}<sup>2</sup>): faltam ${fb} e ${fa}${fb}.`),
      mat(`${fa} = ${t.a}${E}${fb} = ${t.b}${E}${fa}${fb} = ${t.ab}`),
    ]);
  }
  if (p.caso === 'trin') {
    if (d.q <= 0) return null;                 // "+ ___" não comporta uma resposta negativa
    const [f1, f2] = p.fatores, q = polHtml([f2[1]], vars), ult = p.expandido[2];
    return sai(`${polHtml(p.expandido, vars)} = ${parHtml(f1, vars)}${junto(`(${polHtml([f2[0]], vars)} + ${LAC})`)}`, [q], [
      nota(`Os últimos termos dos parênteses se multiplicam e dão ${polHtml([ult], vars)}:`),
      mat(`${f1[1].c.n < 0 ? `(${polHtml([f1[1]], vars)})` : polHtml([f1[1]], vars)}·${q} = ${polHtml([ult], vars)}`),
    ]);
  }
  if (p.caso === 'compl') {
    const fora = polHtml(d.fora, vars), a = polHtml([d.f2[0]], vars), exp = polHtml(p.expandido, vars);
    const b = polHtml([mono(Math.abs(d.q), d.v)], vars), fim = junto(`(${a} ${MM(d.q < 0)} ${LAC})`);
    return sai(d.tipo === 'tqp' ? `${exp} = ${LAC}${fim}<sup>2</sup>` : `${exp} = ${LAC}${parHtml(d.f1, vars)}${fim}`, [fora, b], [
      nota('A primeira lacuna é o fator comum a todos os termos:'), mat(`${exp} = ${d.meio}`),
      nota(`A segunda sai de fatorar ${parHtml(mulPol(d.f1, d.f2), vars)}.`),
    ]);
  }
  /* fator comum: a lacuna é o próprio fator */
  return sai(`${polHtml(p.expandido, vars)} = ${LAC}${parHtml(d.dentro, vars)}`, [polHtml(d.fator, vars)],
    [nota('A lacuna é o fator comum a todos os termos.')]);
}

/* ==========================================================================
   8) VERDADEIRO OU FALSO
   As falsas trazem os enganos de sempre: esquecer o termo do meio, trocar um
   sinal, distribuir só no primeiro termo. A resposta traz a versão certa.
   ========================================================================== */
function enganos(p, vars) {
  const d = p.dados, exp = p.expandido, ult = exp[exp.length - 1];
  const trocaUltimo = [...exp.slice(0, -1), ...negPol([ult])];
  const m = (c, i, j) => mono(c, d.u.map((x, k) => i * x + j * d.v[k]));
  if (p.caso === 'comum') {
    return [
      { errado: normaliza([...mulPol(d.fator, [d.dentro[0]]), ...d.dentro.slice(1)]), por: 'O fator de fora multiplica todos os termos do parêntese, não só o primeiro.' },
      { errado: trocaUltimo, por: 'O sinal do último termo está trocado.' },
    ];
  }
  if (p.caso === 'difq') {
    const { A, B } = d, menos = [m(A, 1, 0), m(-B, 0, 1)];
    return [
      { errado: [m(A * A, 2, 0), m(B * B, 0, 2)], por: 'A soma vezes a diferença dá uma subtração de quadrados; soma de quadrados não fatora.' },
      { errado: exp, prod: `${parHtml(menos, vars)}<sup>2</sup>`, certo: mulPol(menos, menos), por: 'O quadrado da diferença não é a diferença dos quadrados.' },
      ...(A > 1 ? [{ errado: [m(A, 2, 0), m(-B * B, 0, 2)], por: `O coeficiente ${A} também é elevado ao quadrado.` }] : []),
    ];
  }
  if (p.caso === 'tqp') {
    const { A, B, sinal } = d;
    return [
      { errado: normaliza([m(A * A, 2, 0), m(sinal * B * B, 0, 2)]), por: 'Falta o termo do meio, que é o dobro do produto dos dois termos.' },
      { errado: normaliza([m(A * A, 2, 0), m(sinal * A * B, 1, 1), m(B * B, 0, 2)]), por: 'O termo do meio é o dobro do produto dos dois termos, e aqui entrou só o produto.' },
      ...(sinal < 0 ? [{ errado: trocaUltimo, por: 'O último termo é um quadrado, e por isso é positivo.' }] : []),
    ];
  }
  if (p.caso === 'cubos') {
    const { A, B, sinal } = d, f = p.fatores[0], ruim = normaliza([m(A * A, 2, 0), m(sinal * A * B, 1, 1), m(B * B, 0, 2)]);
    return [
      { errado: exp, prod: `${parHtml(f, vars)}<sup>3</sup>`, certo: potPol(f, 3), por: 'O cubo do binômio tem quatro termos: faltam os dois do meio.' },
      { errado: exp, prod: `${parHtml(f, vars)}${parHtml(ruim, vars)}`, certo: mulPol(f, ruim), certoHtml: `${p.prodHtml} = ${polHtml(exp, vars)}`,
        por: `No segundo parêntese, o sinal do meio é o contrário do sinal da ${sinal > 0 ? 'soma' : 'diferença'}.` },
    ];
  }
  return [
    { errado: [exp[0], ...negPol([exp[1]]), exp[2]], por: 'O sinal do termo do meio está trocado: confira a soma.' },
    { errado: trocaUltimo, por: 'O sinal do último termo está trocado: confira o produto.' },
  ];
}

function qVF(caso, vars, cfg) {
  const p = caso === 'comum' ? tenta(fabComum, vars, cfg) : peca(caso, vars, cfg);
  if (!p) return null;
  const invertida = moeda(0.4);
  const igual = (prod, pol) => (invertida ? `${polHtml(pol, vars)} = ${prod}` : `${prod} = ${polHtml(pol, vars)}`);
  const pede = (eq) => ordem('Verdadeiro ou falso?', eq);

  if (moeda(0.4)) {
    const meio = caso === 'trin' || caso === 'cubos' ? `${polHtml(parcelas(...p.fatores), vars)} = ` : '';
    return { html: pede(igual(p.prodHtml, p.expandido)), resposta: 'Verdadeira',
      passos: [nota('Desenvolvendo o produto, os dois lados ficam iguais:'),
        mat(`${p.prodHtml} = ${meio}${polHtml(p.expandido, vars)}`), mat('Verdadeira', true)] };
  }
  const e = escolhe(enganos(p, vars)), prod = e.prod ?? p.prodHtml, certo = e.certo ?? p.expandido;
  if (polHtml(e.errado, vars) === polHtml(certo, vars)) return null;
  const certa = e.certoHtml ?? `${prod} = ${polHtml(certo, vars)}`;
  /* um contraexemplo numérico, o menor que separa os dois lados */
  const vals = [[1, 1], [2, 1], [1, 2], [3, 2], [2, 3]].find((v) => valor(certo, v) !== valor(e.errado, v));
  const teste = vals && `Teste com ${vars.map((v, i) => `<i>${v}</i> = ${vals[i]}`).join(' e ')}: `
    + `o produto dá ${milhar(valor(certo, vals))}, e o outro lado, ${milhar(valor(e.errado, vals))}.`;
  return {
    html: pede(igual(prod, e.errado)), resposta: `Falsa. O certo é ${certa}`,
    passos: [nota(e.por), ...(teste ? [nota(teste)] : []), nota('O certo é:'), mat(certa), mat('Falsa', true)],
  };
}

/* ==========================================================================
   9) USAR A IDENTIDADE: contas com números e expressões com valores dados
   ========================================================================== */
function qNumerico(caso, vars, cfg) {
  const { basico } = cfg, n = milhar, q2 = (k) => `${n(k)}<sup>2</sup>`;
  const calcule = (conta) => ordem('Calcule usando fatoração ou produto notável:', conta);

  for (let t = 0; t < 200; t++) {
    if (caso === 'comum') {
      const alvo = escolhe(basico ? [10, 100] : [10, 20, 50, 100, 200]), a = inteiro(12, 98), c = inteiro(2, alvo - 2), s = moeda(0.6) ? 1 : -1;
      const b = alvo - s * c;
      if (a % 10 === 0 || c % 10 === 0) continue;
      return questao(calcule(`${a}·${b} ${MM(s < 0)} ${a}·${c}`), n(a * alvo), [
        nota(`O ${a} é fator comum:`), mat(`${a}·(${b} ${MM(s < 0)} ${c}) = ${a}·${alvo} = ${n(a * alvo)}`)]);
    }
    if (caso === 'difq') {
      if (moeda(0.5)) {
        const N = escolhe(basico ? [20, 30, 40, 50, 100] : [30, 40, 50, 60, 70, 80, 100, 200]), d = inteiro(1, basico ? 3 : 5);
        return questao(calcule(`${N + d}·${N - d}`), n(N * N - d * d), [
          nota('É o produto da soma pela diferença:'),
          mat(`(${N} + ${d})(${N} ${MENOS} ${d}) = ${q2(N)} ${MENOS} ${q2(d)} = ${n(N * N)} ${MENOS} ${d * d} = ${n(N * N - d * d)}`)]);
      }
      const S = escolhe([20, 40, 60, 80, 100, 200]), h = inteiro(1, Math.min(S / 2 - 3, basico ? 10 : 45)), p = S / 2 + h, q = S / 2 - h;
      if (p % 10 === 0) continue;
      return questao(calcule(`${q2(p)} ${MENOS} ${q2(q)}`), n(S * 2 * h), [
        nota('Diferença de quadrados:'), mat(`(${p} + ${q})(${p} ${MENOS} ${q}) = ${S}·${2 * h} = ${n(S * 2 * h)}`)]);
    }
    const s = moeda(0.5) ? 1 : -1;
    if (moeda(0.6)) {
      const N = escolhe(basico ? [20, 30, 40, 50, 100] : [30, 40, 50, 60, 70, 80, 100, 200]), d = inteiro(1, basico ? 2 : 5), v = N + s * d;
      return questao(calcule(q2(v)), n(v * v), [
        nota(`Quadrado ${s > 0 ? 'da soma' : 'da diferença'}, com ${v} = ${N} ${MM(s < 0)} ${d}:`),
        mat(`(${N} ${MM(s < 0)} ${d})<sup>2</sup> = ${q2(N)} ${MM(s < 0)} 2·${N}·${d} + ${q2(d)}`),
        mat(`${n(N * N)} ${MM(s < 0)} ${n(2 * N * d)} + ${d * d} = ${n(v * v)}`)]);
    }
    const R = escolhe(s > 0 ? [20, 30, 50, 100] : [10, 20, 30, 50]), q = inteiro(3, s > 0 ? Math.floor(R / 2) - 1 : 29), p = R - s * q;
    if (q % 10 === 0) continue;
    return questao(calcule(`${q2(p)} ${MM(s < 0)} 2·${p}·${q} + ${q2(q)}`), n(R * R), [
      nota('Trinômio quadrado perfeito:'), mat(`(${p} ${MM(s < 0)} ${q})<sup>2</sup> = ${q2(R)} = ${n(R * R)}`)]);
  }
  return null;
}

function qValor(caso, vars, cfg) {
  const [x, y] = escolhe([['x', 'y'], ['a', 'b'], ['m', 'n'], ['x', 'y']]).map((v) => `<i>${v}</i>`);
  const q = (h, k = 2) => `${h}<sup>${k}</sup>`, { basico } = cfg;
  const inv = htmlFrac(1, x), inv2 = htmlFrac(1, q(x)), inv3 = htmlFrac(1, q(x, 3));
  const se = (dados, pede) => `Se ${dados.join(' e ')}, calcule ${pede}.`;

  for (let t = 0; t < 200; t++) {
    const a = basico ? inteiro(2, 9) : naoZero(-7, 12), b = basico ? inteiro(1, 8) : naoZero(-7, 9);
    if (a <= b || a + b <= 0) continue;
    const S = a + b, D = a - b, P = a * b, Q = a * a + b * b;
    const soma = `${x} + ${y} = ${S}`, dif = `${x} ${MENOS} ${y} = ${D}`, prod = `${x}${y} = ${nInt(P)}`;
    const mais2P = (s) => `${MM(s * P < 0)} ${Math.abs(2 * P)}`;

    if (caso === 'difq') {
      const M = `${q(x)} ${MENOS} ${q(y)}`, id = nota(`${M} = (${x} + ${y})(${x} ${MENOS} ${y})`);
      if (moeda(0.6)) return questao(se([soma, dif], M), nInt(S * D), [id, mat(`${M} = ${S}·${D} = ${nInt(S * D)}`)]);
      if (S === 1) continue;
      const resp = `${x} ${MENOS} ${y} = ${D}`;
      return questao(se([`${M} = ${S * D}`, soma], `${x} ${MENOS} ${y}`), String(D),
        [id, mat(`${S * D} = ${S}·(${x} ${MENOS} ${y})`), mat(`${x} ${MENOS} ${y} = ${S * D} ÷ ${S} = ${D}`)], resp);
    }
    if (caso === 'comum') {
      const s = moeda(0.6) ? 1 : -1, v = s > 0 ? S : D;
      const M = `${q(x)}${y} ${MM(s < 0)} ${x}${q(y)}`;
      return questao(se([s > 0 ? soma : dif, prod], M), milhar(P * v), [
        nota(`O fator comum é ${x}${y}:`), mat(`${M} = ${x}${y}(${x} ${MM(s < 0)} ${y}) = ${par(P)}·${v} = ${milhar(P * v)}`)]);
    }
    if (caso === 'tqp') {
      const sub = pesado([['soma', 4], ['dif', 3], ['quad', 3], ['inv', basico ? 0 : 2]]), M = `${q(x)} + ${q(y)}`;
      if (sub === 'inv') {
        const k = inteiro(3, 12), alvo = `${q(x)} + ${inv2}`;
        return questao(se([`${x} + ${inv} = ${k}`], alvo), String(k * k - 2), [
          nota(`Eleve os dois lados ao quadrado; no termo do meio, 2·${x}·${inv} = 2.`),
          mat(`${q(x)} + 2 + ${inv2} = ${k * k}`), mat(`${alvo} = ${k * k} ${MENOS} 2 = ${k * k - 2}`)]);
      }
      const s = sub === 'dif' ? -1 : 1;
      if (sub === 'quad') {
        const sg = moeda(0.6) ? 1 : -1, alvo = `(${x} ${MM(sg < 0)} ${y})<sup>2</sup>`, v = Q + sg * 2 * P;
        return questao(se([`${M} = ${Q}`, prod], alvo), String(v), [
          mat(`${alvo} = ${q(x)} ${MM(sg < 0)} 2${x}${y} + ${q(y)}`),
          mat(`${alvo} = ${Q} ${MM(sg < 0)} 2·${par(P)} = ${v}`)]);
      }
      const v = s > 0 ? S : D;
      return questao(se([s > 0 ? soma : dif, prod], M), String(Q), [
        nota(`Eleve a ${s > 0 ? 'soma' : 'diferença'} ao quadrado:`),
        mat(`(${x} ${MM(s < 0)} ${y})<sup>2</sup> = ${q(x)} ${MM(s < 0)} 2${x}${y} + ${q(y)}`),
        mat(`${v * v} = ${M} ${mais2P(s)}`),
        mat(`${M} = ${v * v} ${mais2P(-s)} = ${Q}`)]);
    }
    /* cubos */
    if (!basico && moeda(0.3)) {
      const k = inteiro(3, 6), alvo = `${q(x, 3)} + ${inv3}`;
      return questao(se([`${x} + ${inv} = ${k}`], alvo), String(k ** 3 - 3 * k), [
        nota(`(${x} + ${inv})<sup>3</sup> = ${q(x, 3)} + ${inv3} + 3·(${x} + ${inv}), porque ${x}·${inv} = 1.`),
        mat(`${k ** 3} = ${alvo} + 3·${k}`), mat(`${alvo} = ${k ** 3} ${MENOS} ${3 * k} = ${k ** 3 - 3 * k}`)]);
    }
    const s = moeda(0.6) ? 1 : -1, v = s > 0 ? S : D, M = `${q(x, 3)} ${MM(s < 0)} ${q(y, 3)}`, R = a ** 3 + s * b ** 3;
    if (v > 10) continue;
    return questao(se([s > 0 ? soma : dif, prod], M), milhar(R), [
      nota(`(${x} ${MM(s < 0)} ${y})<sup>3</sup> = ${M} ${MM(s < 0)} 3${x}${y}(${x} ${MM(s < 0)} ${y})`),
      mat(`${milhar(v ** 3)} = ${M} ${MM(s < 0)} 3·${par(P)}·${v}`),
      mat(`${M} = ${milhar(v ** 3)} ${MM(s * P > 0)} ${milhar(Math.abs(3 * P * v))} = ${milhar(R)}`)]);
  }
  return null;
}

/* ==========================================================================
   10) PROBLEMAS DE ÁREA
   ========================================================================== */
function qArea(caso, vars, cfg) {
  const V = [vars[0]], X = `<i>${vars[0]}</i>`, { basico } = cfg;
  const pol = (...cs) => normaliza(cs.map((c, i) => mono(c, [cs.length - 1 - i]))), h = (p) => polHtml(p, V);
  const quad = (p) => `(${h(p)})<sup>2</sup>`;
  const sai = (texto, resposta, passos, final) => questao(`<span class="prob">${texto}</span>`, resposta, passos, final);

  for (let t = 0; t < 100; t++) {
    const b = inteiro(2, basico ? 8 : 12), A = comLider(cfg) ? pesado([[1, 4], [2, 3], [3, 2], [5, 1]]) : 1;
    if (mdc(A, b) !== 1) continue;
    const L = pol(A, b), L2 = mulPol(L, L), lado = pol(A, 0);

    if (caso === 'comum') {
      const k = inteiro(2, basico ? 5 : 8), base = pol(k, 0), area = mulPol(base, L);
      if (moeda(0.5)) {
        return sai(`Um retângulo tem área ${h(area)} e um dos lados mede ${h(base)}. Quanto mede o outro lado?`, h(L), [
          nota(`A área é o produto dos lados: ponha ${h(base)} em evidência.`), mat(`${h(area)} = ${h(base)}(${h(L)})`)]);
      }
      const n = inteiro(2, 9);
      return sai(`Um painel é formado por um quadrado de lado ${X} e, ao lado dele, um retângulo de altura ${X} e largura ${n}. Escreva a área do painel na forma fatorada.`,
        `${X}(${X} + ${n})`, [nota('Some as duas áreas e ponha o fator comum em evidência:'), mat(`${X}<sup>2</sup> + ${n}${X}`)]);
    }

    if (caso === 'difq') {
      if (moeda(0.65)) {
        const M = pol(A, -b);
        return sai(`De uma chapa quadrada de lado ${h(lado)}, recorta-se um quadrado menor, de lado ${b}. Escreva a área que sobra na forma fatorada.`,
          produto([L, M], V), [nota('A área que sobra é a diferença entre as áreas dos quadrados:'), mat(h(mulPol(L, M)))]);
      }
      const M = pol(1, -b), P = pol(1, b);
      return sai(`Num terreno quadrado de ${X} metros de lado, aumenta-se um dos lados em ${b} metros e diminui-se o outro em ${b} metros. O que acontece com a área?`,
        `Diminui ${b * b} m<sup>2</sup>`, [nota('A área nova é um produto da soma pela diferença:'),
          mat(`${produto([P, M], V)} = ${h(mulPol(P, M))}`), nota(`A área antiga era ${X}<sup>2</sup>.`)]);
    }

    if (caso === 'tqp') {
      const sub = escolhe(['lado', 'aumento', 'calcada']);
      if (sub === 'lado') {
        const per = normaliza(mulPol(L, [mono(4, [0])]));
        return sai(`A área de um quadrado é ${h(L2)}, com ${X} &gt; 0. Quanto mede o lado? E o perímetro?`, `Lado ${h(L)} e perímetro ${h(per)}`, [
          nota('O trinômio é quadrado perfeito:'), mat(`${h(L2)} = ${quad(L)}`), nota('O perímetro é quatro vezes o lado:'), mat(`4·(${h(L)}) = ${h(per)}`)]);
      }
      const n = sub === 'lado' ? 0 : inteiro(1, basico ? 6 : 10), m = sub === 'calcada' ? 2 * n : n;
      const novo = pol(1, m), dif = pol(2 * m, m * m);
      return sai(sub === 'aumento'
        ? `O lado de um quadrado mede ${X} e é aumentado em ${n}. Quanto a área aumenta?`
        : `Um canteiro quadrado de lado ${X} é contornado por uma calçada de largura ${n}. Qual é a área da calçada?`, h(dif), [
        nota(sub === 'aumento' ? 'Subtraia a área antiga da nova:'
          : `A calçada soma ${n} de cada lado, e o quadrado de fora tem lado ${X} + ${m}. Subtraia as áreas:`),
        mat(`${quad(novo)} ${MENOS} ${X}<sup>2</sup> = ${h(mulPol(novo, novo))} ${MENOS} ${X}<sup>2</sup>`)]);
    }

    /* trinômio do 2º grau */
    const p = inteiro(1, basico ? 6 : 9), q = inteiro(1, basico ? 6 : 9);
    if (p === q) continue;
    const f1 = pol(1, p), f2 = pol(1, q), area = mulPol(f1, f2);
    return sai(`Um terreno retangular tem área ${h(area)} e um dos lados mede ${h(f1)}. Quanto mede o outro lado?`, h(f2), [
      nota(`Fatore a área: a dupla que soma ${p + q} e multiplica ${p * q} é ${p} e ${q}.`), mat(`${h(area)} = ${produto([f1, f2], V)}`)]);
  }
  return null;
}

/* ==========================================================================
   11) CATÁLOGO
   `casos` são os que o tipo sabe usar; null quando o filtro não se aplica.
   ========================================================================== */
const TODOS = ['comum', 'difq', 'tqp', 'trin', 'cubos', 'compl'];

export const FAMILIAS = {
  fatorar:     { nome: 'fatorar',                    casos: TODOS, gerar: qFatorar },
  desenvolver: { nome: 'desenvolver',                casos: TODOS, gerar: qDesenvolver },
  fracao:      { nome: 'simplificar fração',         casos: TODOS, gerar: qFracao },
  opera:       { nome: 'operar com frações',         casos: null,  gerar: qOperar },
  completar:   { nome: 'completar a identidade',     casos: TODOS, gerar: qCompletar },
  vf:          { nome: 'verdadeiro ou falso',        casos: ['comum', 'difq', 'tqp', 'trin', 'cubos'], gerar: qVF },
  numerico:    { nome: 'contas com números',         casos: ['comum', 'difq', 'tqp'], gerar: qNumerico },
  valor:       { nome: 'valor sem achar as letras',  casos: ['comum', 'difq', 'tqp', 'cubos'], gerar: qValor },
  area:        { nome: 'problemas de área',          casos: ['comum', 'difq', 'tqp', 'trin'], gerar: qArea },
};

/* O trinômio do 2º grau entra em minoria quando está junto dos outros: é o
   caso mais demorado de resolver e uma lista inteira dele cansa. */
export const PESO_CASO = { comum: 1, difq: 1, tqp: 0.9, trin: 0.7, cubos: 0.7, compl: 0.7, livre: 1 };
