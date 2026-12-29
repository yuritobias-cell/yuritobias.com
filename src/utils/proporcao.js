/* ==========================================================================
   As questões do gerador de regra de três e porcentagem: sorteio, resolução e
   gabarito.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js), sem DOM — dá
   para testar no Node. A página cuida dos controles e da folha.

   cfg traz { basico, cent, regra, quadro }: nível introdutório, preços com
   centavos, lembrar a regra no gabarito comentado e pôr na folha do aluno a
   tabela em branco das grandezas. `regra` e `quadro` nunca mudam o sorteio — a
   URL de uma lista guarda só a semente.
   ========================================================================== */
import { MENOS, inteiro, escolhe, moeda, embaralha, mdc, rac, rSoma, rSub, rMul, rDiv, rIgual, htmlFrac, mat } from './matematica.js';
import { mmc, junto, lista, ordem, CAIXA, num, questao, lembra, tenta } from './inteiros-fracoes.js';

const X = '<i>x</i>';
const R = (v) => (typeof v === 'number' ? rac(v) : v);
const vezes = (...l) => l.map(R).reduce(rMul);
const por = (a, b) => rDiv(R(a), R(b));
const mais = (a, b) => rSoma(R(a), R(b));
const menos = (a, b) => rSub(R(a), R(b));

/** Casas decimais de um racional; Infinity para a dízima. */
function casas(r) {
  let c = 0, n = Math.abs(R(r).n);
  while (n % R(r).d) { n *= 10; if (++c > 6) return Infinity; }
  return c;
}
/** Decimal exato, com milhar e vírgula: 3/8 → 0,375. */
const dec = (r, minimo = 0) => {
  const c = Math.max(casas(r), minimo);
  return (R(r).n / R(r).d).toLocaleString('pt-BR', { minimumFractionDigits: c, maximumFractionDigits: c }).replace('-', MENOS);
};
const pct = (p) => `${dec(p)}%`;
const reais = (r) => junto(`R$ ${dec(r, 2)}`);
const fraq = (a, b) => htmlFrac(typeof a === 'string' ? a : dec(a), typeof b === 'string' ? b : dec(b));
const un = (n, um, varios) => `${dec(n)} ${dec(n) === '1' ? um : varios}`;
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
const VAO = ' &nbsp;&nbsp; ';
/** O enunciado em prosa: milhar com ponto, e o número não se separa da unidade no fim da linha. */
const prob = (texto) => `<span class="prob">${texto.replace(/\b\d{4,}\b/g, (n) => dec(Number(n))).replace(/(\d) (km\/h|km²|km|kg|cm|m|g)(?![\wà-ú])/g, '$1&nbsp;$2')}</span>`;
const escala = (e) => junto(`1 : ${dec(e)}`);

/** Sorteia um molde da lista e marca a questão com ele: montaLista evita repetir. */
const doMolde = (moldes, faz) => (cfg) => {
  const m = escolhe(moldes), q = tenta(() => faz(m, cfg));
  return q && { ...q, molde: moldes.indexOf(m), moldes: moldes.length };
};

/** O dinheiro cabe na folha: até os centavos ou, sem centavos, só reais inteiros. */
const paga = (cfg, ...l) => l.every((r) => casas(r) <= (cfg.cent && !cfg.basico ? 2 : 0));

/** Tabelinha: cada linha é uma lista de células; a primeira pode ser cabeçalho. */
function grade(linhas, tipo = '') {
  const celulas = linhas.flatMap((l, i) => l.map((c, j) =>
    `<span class="${(tipo === 'deitada' ? j === 0 : i === 0) ? 'cab' : 'cel'}">${c}</span>`));
  return `<span class="grade ${tipo}" style="--c:${linhas[0].length}">${celulas.join('')}</span>`;
}

/* ==========================================================================
   1) REGRA DE TRÊS
   ========================================================================== */
/* x é a grandeza pedida, com o valor conhecido; outras são { nome, de, para, inv, porque }.
   O gabarito sai todo daqui: a tabela, a proporção (inversa entra invertida) e a conta. */
function regra3(cfg, { texto, x, outras, resposta }) {
  const razoes = outras.map((o) => (o.inv ? [o.para, o.de] : [o.de, o.para]));
  const produto = razoes.reduce((t, [a, b]) => rMul(t, por(a, b)), rac(1));
  const valor = rDiv(R(x.de), produto);
  if (casas(valor) > 2) return null;

  const composta = outras.length > 1;
  const [p, q] = composta ? [produto.n, produto.d] : razoes[0];
  const igual1 = dec(p) === '1';
  const notas = composta
    ? [`${outras.map((o) => `${o.porque}: ${o.inv ? 'inversa' : 'direta'}.`).join(' ')} A razão da inversa entra invertida.`]
    : [`${outras[0].porque}: grandezas ${outras[0].inv ? 'inversamente proporcionais. Uma das razões entra invertida.' : 'diretamente proporcionais.'}`];
  if (composta && !outras.some((o) => o.inv)) notas[0] = notas[0].replace(' A razão da inversa entra invertida.', '');

  const cab = outras.map((o) => `${o.nome}<small>${o.inv ? 'inversa' : 'direta'}</small>`);
  const cheia = grade([[...cab, x.nome], [...outras.map((o) => dec(o.de)), dec(x.de)], [...outras.map((o) => dec(o.para)), X]]);
  const n = outras.length + 1, vazia = grade([Array(n).fill('&nbsp;'), Array(n).fill('&nbsp;'), Array(n).fill('&nbsp;')], 'vazia');

  const passos = [
    ...lembra(cfg, ...notas),
    mat(cheia),
    mat(`${fraq(x.de, X)} = ${razoes.map(([a, b]) => fraq(a, b)).join(' · ')}`),
    ...(composta ? [mat(`${fraq(x.de, X)} = ${num(produto)}`)] : []),
    ...(igual1 ? [] : [mat(`${dec(p)} · ${X} = ${dec(x.de)} · ${dec(q)}`)]),
    mat(`${X} = ${igual1 ? `${dec(x.de)} · ${dec(q)}` : fraq(vezes(x.de, q), p)} = ${dec(valor)}`),
  ];
  return questao(prob(texto) + (cfg.quadro ? vazia : ''), resposta(valor), passos);
}

/** Dois pares diretamente proporcionais, a → va e c → vc, com vc/c entre u0 e u1. */
function direto(b, u0, u1, ate) {
  return tenta(() => {
    const m = b ? 1 : escolhe([1, 2, 3, 4]), teto = Math.floor(ate / m);
    const n = inteiro(u0 * m, u1 * m), i = inteiro(1, teto), j = inteiro(1, teto);
    return mdc(n, m) === 1 && i !== j && m * i > 1 && m * j > 1 ? [m * i, n * i, m * j, n * j] : null;
  });
}
/** Dois pares inversamente proporcionais: a · va = c · vc. */
function inverso(b, g1, h1) {
  return tenta(() => {
    const [i, j] = b ? escolhe([[1, 2], [2, 1], [1, 3], [3, 1], [2, 3], [3, 2], [1, 4], [4, 1]]) : [inteiro(2, 9), inteiro(2, 9)];
    const g = inteiro(1, g1), h = inteiro(1, h1), l = [g * i, h * j, g * j, h * i];
    return i !== j && mdc(i, j) === 1 && l.every((n) => n > 1) ? l : null;
  });
}

const COMPRAS = [['cadernos', 4, 18], ['canetas', 2, 6], ['ingressos', 12, 40], ['camisetas', 20, 45], ['potes de sorvete', 14, 32], ['pacotes de figurinhas', 3, 8]];

/* Molde novo vai no fim da lista; um a mais muda o sorteio, então só antes de divulgar listas dele. */
const DIRETAS = [
  (cfg) => { // compra
    const [nome, lo, hi] = escolhe(COMPRAS), meio = cfg.cent && !cfg.basico && moeda() ? 2 : 1;
    const u = rac(inteiro(lo * meio, hi * meio), meio), [a, c] = [inteiro(2, 9), inteiro(2, cfg.basico ? 10 : 15)];
    return a !== c && { texto: `${a} ${nome} iguais custam ${reais(vezes(u, a))}. Quanto custam ${c} ${nome}?`,
      x: { nome: 'Preço (R$)', de: vezes(u, a) }, outras: [{ nome: maiuscula(nome), de: a, para: c, porque: `Mais ${nome}, mais dinheiro` }], resposta: reais };
  },
  ({ basico: b }) => { // receita
    const [a, va, c, vc] = direto(b, 4, 12, b ? 12 : 20);
    return vc && { texto: `Uma receita para ${a} pessoas leva ${va * 5} gramas de farinha. Quantos gramas de farinha são necessários para ${c} pessoas?`,
      x: { nome: 'Farinha (g)', de: va * 5 }, outras: [{ nome: 'Pessoas', de: a, para: c, porque: 'Mais pessoas, mais farinha' }], resposta: (v) => un(v, 'grama', 'gramas') };
  },
  ({ basico: b }) => { // carro
    const u = inteiro(8, 15), [l, m] = [inteiro(2, b ? 10 : 30), inteiro(3, b ? 12 : 45)];
    return l !== m && { texto: `Com ${l} litros de combustível, um carro anda ${u * l} km. Mantendo o consumo, de quantos litros ele precisa para andar ${u * m} km?`,
      x: { nome: 'Litros', de: l }, outras: [{ nome: 'Distância (km)', de: u * l, para: u * m, porque: 'Mais quilômetros, mais combustível' }], resposta: (v) => un(v, 'litro', 'litros') };
  },
  ({ basico: b }) => { // impressora
    const [a, va, c] = direto(b, 6, 24, b ? 12 : 20);
    return { texto: `Uma impressora faz ${va} páginas em ${a} minutos. Nesse ritmo, quantas páginas ela faz em ${c} minutos?`,
      x: { nome: 'Páginas', de: va }, outras: [{ nome: 'Tempo (min)', de: a, para: c, porque: 'Mais tempo, mais páginas' }], resposta: (v) => un(v, 'página', 'páginas') };
  },
  ({ basico: b }) => { // torneira
    const [a, va, c, vc] = direto(b, 6, 20, b ? 15 : 40);
    return { texto: `Uma torneira aberta despeja ${va} litros de água em ${a} minutos. Em quantos minutos ela enche um tanque vazio de ${vc} litros?`,
      x: { nome: 'Tempo (min)', de: a }, outras: [{ nome: 'Água (L)', de: va, para: vc, porque: 'Mais água, mais tempo' }], resposta: () => un(c, 'minuto', 'minutos') };
  },
  ({ basico: b }) => { // sombra
    const [n, m] = b ? escolhe([[1, 2], [2, 1], [1, 3], [1, 1]]) : escolhe([[3, 2], [2, 3], [4, 3], [5, 4], [5, 2], [3, 4], [4, 5]]);
    const meio = b ? 1 : 2, i = inteiro(1, 2), j = inteiro(3, 9);
    const [h1, s1, h2, s2] = [rac(n * i, meio), rac(m * i, meio), rac(n * j, meio), rac(m * j, meio)];
    if (h1.n / h1.d > 3 || h2.n / h2.d < 3 || h2.n / h2.d > 20 || n === m) return null;
    return { texto: `No mesmo instante, uma estaca de ${dec(h1)} m de altura faz sombra de ${dec(s1)} m, e um poste faz sombra de ${dec(s2)} m. Qual é a altura do poste?`,
      x: { nome: 'Altura (m)', de: h1 }, outras: [{ nome: 'Sombra (m)', de: s1, para: s2, porque: 'Sombra maior, altura maior' }], resposta: (v) => junto(`${dec(v)} m`) };
  },
  ({ basico: b }) => { // trem
    const v = 10 * inteiro(5, 12), [t1, t2] = [inteiro(2, 6), b ? inteiro(2, 9) : rac(inteiro(3, 17), 2)];
    return !rIgual(R(t1), R(t2)) && { texto: `Com velocidade constante, um trem percorre ${v * t1} km em ${t1} horas. Quantos quilômetros percorre em ${dec(t2)} horas?`,
      x: { nome: 'Distância (km)', de: v * t1 }, outras: [{ nome: 'Tempo (h)', de: t1, para: t2, porque: 'Mais tempo, mais distância' }], resposta: (k) => junto(`${dec(k)} km`) };
  },
  ({ basico: b }) => { // uniformes
    const [n, m] = b ? [escolhe([2, 3]), 1] : escolhe([[3, 2], [5, 2], [7, 4], [5, 3], [4, 3], [9, 4]]), [i, j] = [inteiro(2, 6), inteiro(2, 9)];
    return i !== j && { texto: `Com ${n * i} metros de tecido, uma oficina faz ${m * i} uniformes iguais. De quantos metros de tecido ela precisa para fazer ${m * j} uniformes?`,
      x: { nome: 'Tecido (m)', de: n * i }, outras: [{ nome: 'Uniformes', de: m * i, para: m * j, porque: 'Mais uniformes, mais tecido' }], resposta: (v) => un(v, 'metro', 'metros') };
  },
];

const INVERSAS = [
  ({ basico: b }) => { // pintores
    const [a, va, c] = inverso(b, b ? 4 : 2, 4);
    return { texto: `${a} pintores, todos no mesmo ritmo, pintam uma escola em ${va} dias. Em quantos dias ${c} pintores fariam o mesmo serviço?`,
      x: { nome: 'Dias', de: va }, outras: [{ nome: 'Pintores', de: a, para: c, inv: true, porque: 'Mais pintores, menos dias' }], resposta: (v) => un(v, 'dia', 'dias') };
  },
  ({ basico: b }) => { // viagem
    const [i, j] = [inteiro(2, 6), inteiro(2, 6)], g = mdc(i, j), h = inteiro(1, 3), [t1, t2] = [(h * j) / g, (h * i) / g];
    return i !== j && t1 > 1 && t2 > 1 && Math.max(t1, t2) <= (b ? 8 : 15) && {
      texto: `A ${20 * i} km/h, uma viagem leva ${t1} horas. Quantas horas ela leva a ${20 * j} km/h?`,
      x: { nome: 'Tempo (h)', de: t1 }, outras: [{ nome: 'Velocidade (km/h)', de: 20 * i, para: 20 * j, inv: true, porque: 'Mais velocidade, menos tempo' }], resposta: (v) => un(v, 'hora', 'horas') };
  },
  ({ basico: b }) => { // torneiras
    const [a, va, c] = inverso(b, b ? 3 : 1, 3);
    return { texto: `${a} torneiras iguais enchem uma piscina em ${va} horas. Em quantas horas ${c} dessas torneiras enchem a mesma piscina?`,
      x: { nome: 'Tempo (h)', de: va }, outras: [{ nome: 'Torneiras', de: a, para: c, inv: true, porque: 'Mais torneiras, menos tempo' }], resposta: (v) => un(v, 'hora', 'horas') };
  },
  ({ basico: b }) => { // ração
    const [a, va, c] = inverso(b, b ? 6 : 4, 5);
    return c > a && { texto: `Um abrigo tem ração para ${a} cães durante ${va} dias. ${c - a === 1 ? 'Chegou mais 1 cão' : `Chegaram mais ${c - a} cães`}. Se todos comerem a mesma quantidade, a ração dura quantos dias?`,
      x: { nome: 'Dias', de: va }, outras: [{ nome: 'Cães', de: a, para: c, inv: true, porque: 'Mais cães, menos dias' }], resposta: (v) => un(v, 'dia', 'dias') };
  },
  ({ basico: b }) => { // caixas
    const [a, va, c] = inverso(b, b ? 8 : 5, 6);
    return a > 5 && c > 5 && { texto: `Com ${a} livros em cada caixa, uma biblioteca usa ${va} caixas. Quantas caixas ela usaria com ${c} livros em cada uma?`,
      x: { nome: 'Caixas', de: va }, outras: [{ nome: 'Livros por caixa', de: a, para: c, inv: true, porque: 'Mais livros por caixa, menos caixas' }], resposta: (v) => un(v, 'caixa', 'caixas') };
  },
  ({ basico: b }) => { // fileiras
    const [a, va, c] = inverso(b, 4, 5);
    return a * va >= 24 && { texto: `Numa apresentação, os alunos formam ${a} fileiras com ${va} alunos cada. Se formarem ${c} fileiras iguais, quantos alunos ficam em cada uma?`,
      x: { nome: 'Alunos por fileira', de: va }, outras: [{ nome: 'Fileiras', de: a, para: c, inv: true, porque: 'Mais fileiras, menos alunos em cada uma' }], resposta: (v) => un(v, 'aluno', 'alunos') };
  },
  ({ basico: b }) => { // engrenagens
    const [a, va, c] = inverso(b, 3, 8).map((n, i) => (i % 2 ? n : n * (b ? 10 : 4)));
    return a >= 12 && c >= 12 && a <= 90 && c <= 90 && { texto: `Duas engrenagens giram encaixadas, uma com ${a} dentes e a outra com ${c}. Quando a de ${a} dentes dá ${va} voltas, quantas voltas dá a outra?`,
      x: { nome: 'Voltas', de: va }, outras: [{ nome: 'Dentes', de: a, para: c, inv: true, porque: 'Mais dentes, menos voltas' }], resposta: (v) => un(v, 'volta', 'voltas') };
  },
  ({ basico: b }) => { // a mesma quantia
    const [a, va, c] = inverso(b, 3, 5);
    return a > 2 && c > 2 && { texto: `Com certa quantia, dá para comprar ${va} cadernos de ${reais(a)} cada. Quantos cadernos de ${reais(c)} cada dá para comprar com a mesma quantia?`,
      x: { nome: 'Cadernos', de: va }, outras: [{ nome: 'Preço de cada um (R$)', de: a, para: c, inv: true, porque: 'Mais caro cada caderno, menos cadernos' }], resposta: (v) => un(v, 'caderno', 'cadernos') };
  },
];

/** Trabalho = ritmo · quantos · tempo, em duas situações com tudo diferente. */
function composto(b, ritmos) {
  return tenta(() => {
    const k = escolhe(ritmos), [a1, a2] = [inteiro(2, b ? 5 : 9), inteiro(2, b ? 6 : 10)], [d1, d2] = [inteiro(2, b ? 5 : 9), inteiro(2, b ? 6 : 12)];
    return a1 !== a2 && d1 !== d2 && a1 * d1 !== a2 * d2 ? [a1, d1, k * a1 * d1, a2, d2, k * a2 * d2] : null;
  });
}
const COMPOSTAS = [
  ({ basico: b }) => { // peças
    const [a1, d1, w1, a2, d2] = composto(b, b ? [2, 5, 10] : [4, 5, 6, 8, 12, 15]);
    return { texto: `${a1} máquinas iguais fazem ${w1} peças em ${d1} horas. Quantas peças ${a2} dessas máquinas fazem em ${d2} horas?`,
      x: { nome: 'Peças', de: w1 }, outras: [{ nome: 'Máquinas', de: a1, para: a2, porque: 'Mais máquinas, mais peças' }, { nome: 'Horas', de: d1, para: d2, porque: 'Mais horas, mais peças' }], resposta: (v) => un(v, 'peça', 'peças') };
  },
  ({ basico: b }) => { // obra
    const [a1, h1, d1, a2, h2] = [inteiro(2, b ? 6 : 12), inteiro(4, 9), inteiro(2, b ? 10 : 20), inteiro(2, b ? 6 : 12), inteiro(4, 9)], d2 = (a1 * h1 * d1) / (a2 * h2);
    return a1 !== a2 && h1 !== h2 && d1 !== d2 && Number.isInteger(d2) && d2 > 1 && d2 <= 40 && {
      texto: `Trabalhando ${h1} horas por dia, ${a1} pedreiros fazem uma obra em ${d1} dias. Em quantos dias ${a2} pedreiros, no mesmo ritmo, fariam essa obra trabalhando ${h2} horas por dia?`,
      x: { nome: 'Dias', de: d1 }, outras: [{ nome: 'Horas por dia', de: h1, para: h2, inv: true, porque: 'Mais horas por dia, menos dias' }, { nome: 'Pedreiros', de: a1, para: a2, inv: true, porque: 'Mais pedreiros, menos dias' }], resposta: (v) => un(v, 'dia', 'dias') };
  },
  ({ basico: b }) => { // ração
    const [a1, d1, w1, a2, , w2] = composto(b, [1, 2]);
    return { texto: `${w1} kg de ração alimentam ${a1} cães por ${d1} dias. Por quantos dias ${w2} kg da mesma ração alimentam ${a2} cães?`,
      x: { nome: 'Dias', de: d1 }, outras: [{ nome: 'Ração (kg)', de: w1, para: w2, porque: 'Mais ração, mais dias' }, { nome: 'Cães', de: a1, para: a2, inv: true, porque: 'Mais cães, menos dias' }], resposta: (v) => un(v, 'dia', 'dias') };
  },
  ({ basico: b }) => { // impressoras
    const [a1, d1, w1, a2, , w2] = composto(b, b ? [10, 20] : [12, 15, 18, 24, 25]);
    return { texto: `${a1} impressoras iguais fazem ${dec(w1)} páginas em ${d1} minutos. Em quantos minutos ${a2} dessas impressoras fazem ${dec(w2)} páginas?`,
      x: { nome: 'Tempo (min)', de: d1 }, outras: [{ nome: 'Páginas', de: w1, para: w2, porque: 'Mais páginas, mais tempo' }, { nome: 'Impressoras', de: a1, para: a2, inv: true, porque: 'Mais impressoras, menos tempo' }], resposta: (v) => un(v, 'minuto', 'minutos') };
  },
  ({ basico: b }) => { // caminhões
    const [a1, d1, w1, a2, , w2] = composto(b, b ? [5, 10] : [6, 8, 12, 15]);
    return { texto: `${a1} caminhões iguais, com ${d1} viagens cada um, levam ${w1} toneladas de areia. Quantas viagens cada um de ${a2} desses caminhões faz para levar ${w2} toneladas?`,
      x: { nome: 'Viagens', de: d1 }, outras: [{ nome: 'Areia (t)', de: w1, para: w2, porque: 'Mais areia, mais viagens' }, { nome: 'Caminhões', de: a1, para: a2, inv: true, porque: 'Mais caminhões, menos viagens' }], resposta: (v) => un(v, 'viagem', 'viagens') };
  },
  ({ basico: b }) => { // costura
    const [a1, d1, w1, a2, d2, w2] = composto(b, b ? [2, 3, 5] : [3, 4, 5, 6, 7]);
    return { texto: `${a1} pessoas, no mesmo ritmo, costuram ${w1} camisas em ${d1} dias. Quantas pessoas são necessárias para costurar ${w2} camisas em ${d2} dias?`,
      x: { nome: 'Pessoas', de: a1 }, outras: [{ nome: 'Camisas', de: w1, para: w2, porque: 'Mais camisas, mais pessoas' }, { nome: 'Dias', de: d1, para: d2, inv: true, porque: 'Mais dias, menos pessoas' }], resposta: () => un(a2, 'pessoa', 'pessoas') };
  },
];
const regraDe = (moldes) => doMolde(moldes, (molde, cfg) => {
  const m = molde(cfg);
  return m && regra3(cfg, m);
});

/* ==========================================================================
   2) RAZÃO E PROPORÇÃO
   ========================================================================== */
const ESCALAS = { basico: [50, 100, 200, 1000], padrao: [25, 50, 75, 150, 250, 400, 100000, 250000, 500000, 2000000] };
const RAZOES = [
  ({ basico: b }) => { // meninas e meninos
    const [i, j] = [inteiro(2, b ? 5 : 9), inteiro(2, b ? 5 : 9)], k = inteiro(2, b ? 6 : 5), total = !b && moeda();
    if (i === j || mdc(i, j) > 1 || k * (i + j) > 45) return null;
    const f = total ? por(i, i + j) : por(i, j);
    return { texto: `Numa turma há ${k * i} meninas e ${k * j} meninos. Qual é a razão entre o número de meninas e o ${total ? 'total de alunos' : 'de meninos'}?`,
      regra: 'O primeiro número citado vai em cima. Depois, simplifique.', passos: [...(total ? [`${k * i} + ${k * j} = ${k * (i + j)}`] : []), `${fraq(k * i, k * (total ? i + j : j))} = ${num(f)}`], resposta: num(f) };
  },
  ({ basico: b }) => { // escala
    const e = escolhe(b ? ESCALAS.basico : ESCALAS.padrao), mapa = e >= 100000;
    const cm = mapa || b ? inteiro(2, 12) : rac(inteiro(4, 30), 2), un1 = mapa ? 'km' : 'm', real = por(vezes(cm, e), mapa ? 100000 : 100);
    if (casas(real) > 1) return null;
    const onde = mapa ? 'Num mapa' : 'Numa planta', fator = mapa ? '100.000' : '100';
    const forma = escolhe(b ? ['real', 'real', 'papel'] : ['real', 'papel', 'escala']);
    const regra = `A escala ${escala(e)} diz que 1 cm no papel são ${dec(e)} cm na realidade.`;
    if (forma === 'real') return { texto: `${onde} na escala ${escala(e)}, uma distância mede ${dec(cm)} cm. Quanto ela mede na realidade, em ${mapa ? 'quilômetros' : 'metros'}?`,
      regra, passos: [`${dec(cm)} · ${dec(e)} = ${dec(vezes(cm, e))}`, `${dec(vezes(cm, e))} ÷ ${fator} = ${dec(real)}`], resposta: junto(`${dec(real)} ${un1}`) };
    if (forma === 'papel') return { texto: `${onde} na escala ${escala(e)}, quantos centímetros representam uma distância real de ${dec(real)} ${un1}?`,
      regra, passos: [`${dec(real)} · ${fator} = ${dec(vezes(cm, e))}`, `${dec(vezes(cm, e))} ÷ ${dec(e)} = ${dec(cm)}`], resposta: junto(`${dec(cm)} cm`) };
    return { texto: `${onde}, ${dec(cm)} cm representam ${dec(real)} ${un1} na realidade. Qual é a escala?`,
      regra: 'Passe a medida real para centímetros e divida pela do papel.', passos: [`${dec(real)} · ${fator} = ${dec(vezes(cm, e))}`, `${dec(vezes(cm, e))} ÷ ${dec(cm)} = ${dec(e)}`], resposta: escala(e) };
  },
  ({ basico: b }) => { // velocidade média
    const v = b ? 10 * inteiro(4, 10) : inteiro(38, 96), t = b ? inteiro(2, 6) : rac(inteiro(3, 15), 2), d = vezes(v, t);
    return d.d === 1 && { texto: `Um ônibus percorreu ${dec(d)} km em ${dec(t)} horas. Qual foi a velocidade média, em quilômetros por hora?`,
      regra: 'Velocidade média é a razão entre a distância e o tempo.', passos: [`${fraq(d, t)} = ${v}`], resposta: junto(`${v} km/h`) };
  },
  ({ basico: b }) => { // densidade demográfica
    const d = inteiro(12, b ? 60 : 240), a = b ? 100 * inteiro(1, 9) : 10 * inteiro(12, 95);
    return { texto: `Um município tem ${dec(d * a)} habitantes e ${dec(a)} km² de área. Qual é a densidade demográfica, em habitantes por quilômetro quadrado?`,
      regra: 'Densidade demográfica é a razão entre a população e a área.', passos: [`${fraq(d * a, a)} = ${d}`], resposta: junto(`${d} hab/km²`) };
  },
  (cfg) => { // qual compensa mais
    const [a, c] = embaralha([2, 3, 4, 5, 6, 8]), meio = cfg.cent && !cfg.basico ? 4 : 1, [u, v] = [rac(inteiro(4 * meio, 12 * meio), meio), rac(inteiro(4 * meio, 12 * meio), meio)];
    if (rIgual(u, v) || Math.abs(u.n / u.d - v.n / v.d) > 2 || !paga(cfg, vezes(u, a), vezes(v, c))) return null;
    const melhor = u.n / u.d < v.n / v.d ? a : c;
    return { texto: `O mesmo arroz é vendido em pacotes de ${a} kg por ${reais(vezes(u, a))} e de ${c} kg por ${reais(vezes(v, c))}. Em qual deles o quilo sai mais barato?`,
      regra: 'Compare o preço de 1 kg em cada pacote.', passos: [`${dec(vezes(u, a))} ÷ ${a} = ${dec(u)}${VAO}${dec(vezes(v, c))} ÷ ${c} = ${dec(v)}`], resposta: `No de ${melhor} kg` };
  },
];

function proporcao(cfg) {
  return tenta(() => {
    let v;
    if (cfg.basico || moeda(0.55)) {
      const [n, d] = [inteiro(1, 9), inteiro(2, 9)], [i, j] = [inteiro(1, 5), inteiro(2, cfg.basico ? 8 : 12)];
      if (mdc(n, d) > 1 || i === j) return null;
      v = [n * i, d * i, n * j, d * j];
    } else {
      const [a, b, c] = [inteiro(2, 12), inteiro(2, 12), inteiro(2, 15)], x = por(b * c, a);   // a/b = c/x
      if (x.d === 1 || x.d > 9 || a === b) return null;
      v = [a, b, c, x];
    }
    // trocar os lados, ou as frações de cabeça para baixo, não muda a proporção
    const falta = v[3].d ? 3 : inteiro(0, 3);
    let l = v.map((n, i) => (i === falta ? X : dec(n)));
    if (moeda()) l = [l[2], l[3], l[0], l[1]];
    if (moeda()) l = [l[1], l[0], l[3], l[2]];
    const k = l.indexOf(X), cruz = l[3 - k], [p, q] = [0, 1, 2, 3].filter((i) => i !== k && i !== 3 - k).map((i) => l[i]);
    const valor = R(v[falta]), prod = vezes(...[0, 1, 2, 3].filter((i) => i !== falta && i !== 3 - falta).map((i) => v[i]));
    return questao(`${ordem('Calcule o valor de x:')}${junto(`${htmlFrac(l[0], l[1])} = ${htmlFrac(l[2], l[3])}`)}`, junto(`${X} = ${num(valor)}`), [
      ...lembra(cfg, 'Numa proporção, os produtos em cruz são iguais.'),
      ...(cruz === '1' ? [] : [mat(`${cruz} · ${X} = ${p} · ${q}`)]),
      ...(valor.d > 1 && valor.d === Number(cruz) ? [] : [mat(`${X} = ${cruz === '1' ? `${p} · ${q}` : htmlFrac(dec(prod), cruz)}`)]),
    ]);
  });
}

function dividir(cfg) {
  return tenta(() => {
    const b = cfg.basico, k = inteiro(3, b ? 12 : 30);
    const pesos = embaralha([1, 2, 3, 4, 5, 6, 7, 8]).slice(0, b ? 2 : escolhe([2, 3, 3])).sort((x, y) => x - y);
    if (pesos.reduce(mdc) > 1) return null;
    const inversa = !b && moeda(0.35), forma = inversa ? 'pura' : escolhe(['pura', 'socios', 'mistura']);
    if (inversa && pesos.includes(1)) return null;
    const m = pesos.reduce(mmc), w = inversa ? pesos.map((p) => m / p) : pesos;
    if (inversa && (m > 24 || w.reduce(mdc) > 1)) return null;
    const soma = w.reduce((x, y) => x + y), escala = forma === 'socios' ? 100 : 1, total = k * soma * escala, partes = w.map((p) => p * k * escala);
    const nomes = lista(pesos.map(String));
    const [texto, resposta] = {
      pura: () => [`${ordem('Divida')}${dec(total)}${ordem(` em partes ${inversa ? 'inversamente' : 'diretamente'} proporcionais a`)}${nomes}.`, lista(partes.map((p) => dec(p)))],
      socios: () => [prob(`${pesos.length === 2 ? 'Dois' : 'Três'} sócios investiram ${lista(pesos.map((p) => reais(1000 * p)))} e vão dividir um lucro de ${reais(total)} em partes proporcionais ao que cada um investiu. Quanto recebe cada um?`), lista(partes.map(reais))],
      mistura: () => (pesos.length === 2 ? [prob(`Uma tinta verde mistura azul e amarelo na razão de ${pesos[0]} para ${pesos[1]}. Quantos litros de cada cor há em ${total} litros dessa tinta?`), `${un(partes[0], 'litro', 'litros')} de azul e ${un(partes[1], 'litro', 'litros')} de amarelo`]
        : [prob(`Um suco mistura polpa, água e gelo na razão de ${pesos[0]} para ${pesos[1]} para ${pesos[2]}, em copos iguais. Quantos copos de cada um entram em ${total} copos da mistura?`), `${un(partes[0], 'copo', 'copos')} de polpa, ${partes[1]} de água e ${partes[2]} de gelo`]),
    }[forma]();
    return questao(texto, resposta, [
      ...lembra(cfg, inversa ? `Ser inversamente proporcional a ${nomes} é ser diretamente proporcional aos inversos deles. Com denominador ${m}, os numeradores são ${lista(w.map(String))}.` : 'Some as partes, ache quanto vale uma delas e multiplique.'),
      ...(inversa ? [mat(pesos.map((p, i) => `${htmlFrac(1, p)} = ${htmlFrac(w[i], m)}`).join(VAO))] : []),
      mat(`${w.join(' + ')} = ${soma}`), mat(`${dec(total)} ÷ ${soma} = ${dec(k * escala)}`),
      mat(w.map((p, i) => `${p} · ${dec(k * escala)} = ${dec(partes[i])}`).join(VAO)),
    ]);
  });
}

/* D: diretamente proporcionais; I: inversamente; N: nem uma coisa nem outra. */
const SITUACOES = {
  D: ['a quantidade de pães iguais e o preço total', 'o tempo de viagem e a distância, com velocidade constante', 'o lado de um quadrado e o perímetro dele',
    'os litros de gasolina e os quilômetros rodados, com consumo constante', 'as voltas numa pista e a distância percorrida', 'o número de semanas e o total de dias',
    'o raio de uma circunferência e o comprimento dela', 'os quilos de arroz e o valor pago, com preço fixo por quilo'],
  I: ['o número de pintores no mesmo ritmo e o tempo para pintar uma casa', 'a velocidade e o tempo de um mesmo trajeto', 'o número de torneiras iguais e o tempo para encher um tanque',
    'o número de pessoas e a parte de cada uma numa conta dividida por igual', 'a base e a altura de retângulos de mesma área', 'os livros em cada caixa e o número de caixas, para os mesmos livros',
    'o preço do litro e os litros que R$ 100,00 compram', 'o número de animais e os dias que a mesma ração dura'],
  N: ['a idade de uma pessoa e a altura dela', 'o lado de um quadrado e a área dele', 'a idade de uma mãe e a da filha', 'as páginas já lidas e as que faltam num livro',
    'os quilômetros e o preço de um táxi que cobra taxa inicial', 'a aresta de um cubo e o volume dele', 'o número do calçado e a nota em Matemática', 'as horas do dia e a temperatura'],
};
const TIPO = { D: 'diretamente proporcionais', I: 'inversamente proporcionais', N: 'nem uma coisa nem outra' };

function grandezas(cfg) {
  const forma = escolhe(['tabela', 'tabela', 'completa', 'situacoes']);
  if (forma === 'situacoes') {
    return tenta(() => {
      const l = Array.from({ length: 3 }, () => { const t = escolhe(['D', 'I', 'N']); return [t, escolhe(SITUACOES[t])]; });
      if (new Set(l.map((s) => s[1])).size < 3 || new Set(l.map((s) => s[0])).size < 2) return null;
      return questao(`${prob('Escreva D (direta), I (inversa) ou N (nenhuma das duas) para cada par de grandezas:')}<span class="itens">${l.map(([, s]) => `<span>${CAIXA} ${s}</span>`).join('')}</span>`,
        l.map((s) => s[0]).join(', '), lembra(cfg, 'Pergunte: se uma dobrar, o que acontece com a outra? Dobra: direta. Cai pela metade: inversa. Outra coisa: nenhuma.'));
    });
  }
  return tenta(() => {
    const b = cfg.basico, t = forma === 'completa' ? escolhe(['D', 'I']) : escolhe(['D', 'I', 'N']);
    let xs, ys;
    if (t === 'I') {
      const T = escolhe(b ? [12, 24, 36, 60] : [36, 48, 60, 72, 90, 120, 180]);
      xs = embaralha([2, 3, 4, 5, 6, 8, 9, 10, 12, 15].filter((n) => T % n === 0 && T / n > 1)).slice(0, 4);
      if (xs.length < 4) return null;
      xs.sort((p, q) => p - q); ys = xs.map((n) => T / n);
    } else {
      const m = b || t === 'N' ? 1 : escolhe([1, 2, 3, 4]), k = inteiro(2, b ? 6 : 9);
      if (mdc(k, m) > 1 || k === m) return null;
      xs = embaralha([1, 2, 3, 4, 5, 6, 7, 8, 10]).slice(0, 4).sort((p, q) => p - q).map((n) => n * m);
      ys = xs.map((n) => (k * n) / m);
      if (t === 'N') {
        const c = inteiro(1, 9), S = xs[3] + inteiro(1, 8);
        ys = escolhe([() => ys.map((y) => y + c), () => xs.map((n) => S - n), () => xs.map((n) => n * n)])();
        // as duas primeiras colunas já têm de derrubar as duas hipóteses
        if (ys[0] * xs[1] === ys[1] * xs[0] || xs[0] * ys[0] === xs[1] * ys[1]) return null;
      }
    }
    const linha = (nome, l, some = []) => [`<i>${nome}</i>`, ...l.map((n, i) => (some.includes(i) ? CAIXA : dec(n)))];
    const cheia = grade([linha('x', xs), linha('y', ys)], 'deitada');
    const conta = t === 'D' ? `${xs.map((n, i) => htmlFrac(ys[i], n)).join(' = ')} = ${num(por(ys[0], xs[0]))}`
      : t === 'I' ? `${xs.map((n, i) => `${n}·${ys[i]}`).join(' = ')} = ${xs[0] * ys[0]}`
        : `${htmlFrac(ys[0], xs[0])} ≠ ${htmlFrac(ys[1], xs[1])} &nbsp;e&nbsp; ${xs[0]}·${ys[0]} ≠ ${xs[1]}·${ys[1]}`;
    const regra = { D: 'Na direta, dividir y por x dá sempre o mesmo número.', I: 'Na inversa, multiplicar x por y dá sempre o mesmo número.', N: 'Nem a divisão nem a multiplicação dá sempre o mesmo número.' }[t];
    if (forma === 'tabela') {
      return questao(`${ordem('As grandezas x e y são diretamente proporcionais, inversamente proporcionais ou nem uma coisa nem outra?')}${cheia}`, maiuscula(TIPO[t]), [...lembra(cfg, regra), mat(conta)]);
    }
    const some = embaralha([1, 2, 3]), emX = some.slice(0, 1), emY = some.slice(1);
    return questao(`${ordem(`As grandezas x e y são ${TIPO[t]}. Complete a tabela:`)}${grade([linha('x', xs, emX), linha('y', ys, emY)], 'deitada')}`, cheia, [...lembra(cfg, regra), mat(conta)]);
  });
}

/* ==========================================================================
   3) PORCENTAGEM
   ========================================================================== */
const FACEIS = [5, 10, 15, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90];
const percento = (cfg, max = 95) => (cfg.basico ? escolhe(FACEIS.filter((p) => p <= max)) : moeda() ? 5 * inteiro(1, Math.floor(max / 5)) : inteiro(2, max));
const cem = (p) => por(p, 100);
/** Um total entre lo e hi que dá p% inteiro. */
function total(p, lo, hi) {
  const passo = 100 / mdc(100, p), a = Math.ceil(lo / passo), z = Math.floor(hi / passo);
  return a > z ? null : passo * inteiro(a, z);
}

function formas(cfg) {
  return tenta(() => {
    const p = cfg.basico ? escolhe([1, 5, 10, 20, 25, 30, 40, 50, 60, 70, 75, 80, 90, 100]) : escolhe([() => inteiro(1, 99), () => 5 * inteiro(1, 40), () => rac(inteiro(1, 199), 2), () => rac(125 * escolhe([1, 3, 5, 7]), 10)])();
    const r = cem(p), forma = escolhe(['de', 'dec', 'frac']);
    if (forma === 'de') {
      if (R(p).d > 1 || r.d === 1) return null;
      return questao(`${ordem('Escreva como fração irredutível e como número decimal:')}${pct(p)}`, `${num(r)} e ${dec(r)}`,
        [...lembra(cfg, 'Por cento quer dizer dividido por 100.'), mat(`${pct(p)} = ${htmlFrac(dec(p), 100)}`)]);
    }
    if (forma === 'dec') return questao(`${ordem('Escreva em porcentagem:')}${dec(r)}`, pct(p), [...lembra(cfg, 'Multiplique por 100: a vírgula anda duas casas para a direita.'), mat(`${dec(r)} · 100 = ${dec(p)}`)]);
    if (r.d === 1 || r.d === 100 || r.d > 50) return null;
    return questao(`${ordem('Escreva em porcentagem:')}${num(r)}`, pct(p), [...lembra(cfg, 'Divida o numerador pelo denominador e multiplique por 100.'), mat(`${num(r)} = ${dec(r)}`)]);
  });
}

function calcular(cfg) {
  return tenta(() => {
    const p = percento(cfg), n = total(p, 20, cfg.basico ? 400 : 900), forma = escolhe(['parte', 'parte', 'quanto', 'todo']);
    if (!n) return null;
    const a = (n * p) / 100;
    if (forma === 'parte') {
      return questao(`${ordem('Calcule')}${p}% de ${dec(n)}.`, dec(a), [...lembra(cfg, `${p}% são ${p} centésimos. “De” vira multiplicação.`), mat(`${htmlFrac(p, 100)} · ${dec(n)} = ${htmlFrac(dec(p * n), 100)}`)]);
    }
    if (forma === 'quanto') {
      return questao(`${dec(a)}${ordem(' é quantos por cento de')}${dec(n)}?`, `${p}%`, [...lembra(cfg, 'Divida a parte pelo todo.'), mat(`${htmlFrac(dec(a), dec(n))} = ${dec(cem(p))}`)]);
    }
    return questao(`${p}%${ordem(' de um número é')}${dec(a)}. ${ordem('Qual é esse número?')}`, dec(n), [...lembra(cfg, 'Chame o número de x: a porcentagem dele é a parte dada.'),
      mat(`${dec(cem(p))} · ${X} = ${dec(a)}`), mat(`${X} = ${dec(a)} ÷ ${dec(cem(p))} = ${dec(n)}`)]);
  });
}

const PROBLEMAS = [
  (cfg) => { // quem não vai de ônibus
    const p = percento(cfg, 85), n = total(p, 80, 900);
    return n && { texto: `Numa escola de ${n} alunos, ${p}% vão de ônibus. Quantos alunos não vão de ônibus?`, regra: 'Quem não vai de ônibus é o que falta para 100%.', passos: [`100% ${MENOS} ${p}% = ${100 - p}%`, `${dec(cem(100 - p))} · ${n} = ${(n * (100 - p)) / 100}`], resposta: `${(n * (100 - p)) / 100} alunos` };
  },
  ({ basico: b }) => { // acertos na prova
    const n = escolhe(b ? [10, 20, 25, 50] : [20, 25, 40, 50, 80]), a = inteiro(Math.ceil(n / 4), n - 1), p = por(100 * a, n);
    return casas(p) <= (b ? 0 : 1) && { texto: `Numa prova com ${n} questões, uma pessoa acertou ${a}. Quantos por cento da prova ela acertou?`, regra: 'Divida a parte pelo todo.', passos: [`${htmlFrac(a, n)} = ${dec(por(a, n))} = ${pct(p)}`], resposta: pct(p) };
  },
  (cfg) => { // votação
    const [p, q] = [percento(cfg, 55), percento(cfg, 40)], r = 100 - p - q, n = r >= 5 && total(r, 100, 800), v = n && (n * r) / 100;
    return n && p !== q && { texto: `Numa votação, a chapa A teve ${p}% dos votos, a chapa B teve ${q}% e a chapa C ficou com os ${v} votos restantes. Quantas pessoas votaram?`, regra: 'Os votos da chapa C são o que falta para 100%. Divida esses votos pela porcentagem deles.', passos: [`100% ${MENOS} ${p}% ${MENOS} ${q}% = ${r}%`, `${v} ÷ ${dec(cem(r))} = ${n}`], resposta: `${n} pessoas` };
  },
  (cfg) => { // sal na mistura
    const p = percento(cfg, 40), n = total(p, 100, 800), s = n && (n * p) / 100;
    return n && { texto: `Uma mistura tem ${s} g de sal e ${n - s} g de água. Quantos por cento da mistura são sal?`, regra: 'O todo é a mistura inteira, não só a água.', passos: [`${s} + ${n - s} = ${n}`, `${htmlFrac(s, n)} = ${dec(cem(p))} = ${p}%`], resposta: `${p}%` };
  },
  (cfg) => { // reservatório
    const [p, q] = [percento(cfg, 60), percento(cfg, 95)], n = q - p >= 5 && total(q - p, 200, cfg.basico ? 2000 : 5000), l = n && (n * (q - p)) / 100;
    return n && n % 50 === 0 && { texto: `Um reservatório estava com ${p}% da capacidade. Recebeu ${dec(l)} litros e passou a ${q}%. Qual é a capacidade dele, em litros?`, regra: 'Os litros que entraram valem a diferença entre as duas porcentagens.', passos: [`${q}% ${MENOS} ${p}% = ${q - p}%`, `${dec(l)} ÷ ${dec(cem(q - p))} = ${dec(n)}`], resposta: `${dec(n)} litros` };
  },
  (cfg) => { // comissão
    const p = inteiro(2, cfg.basico ? 5 : 12), v = 500 * inteiro(4, 40), f = 100 * inteiro(12, 24);
    return { texto: `Quem trabalha numa loja recebe ${reais(f)} fixos mais ${p}% do valor que vende. Quanto recebe no mês em que vende ${reais(v)}?`, regra: 'A porcentagem é só sobre as vendas. Depois, some a parte fixa.', passos: [`${dec(cem(p))} · ${dec(v)} = ${dec((p * v) / 100)}`, `${dec(f)} + ${dec((p * v) / 100)} = ${dec(f + (p * v) / 100)}`], resposta: reais(f + (p * v) / 100) };
  },
  (cfg) => { // à vista ou parcelado
    const p = cfg.basico ? escolhe([5, 10, 20, 25]) : inteiro(4, 28), n = total(p, 200, 2400), k = escolhe([4, 5, 6, 8, 10, 12]), q = n && por(n * (100 + p), 100 * k);
    return n && paga(cfg, q) && { texto: `Um celular custa ${reais(n)} à vista ou ${k} parcelas de ${reais(q)}. Quantos por cento a mais paga quem compra parcelado?`, regra: 'Compare o que se paga a mais com o preço à vista.', passos: [`${k} · ${dec(q)} = ${dec(vezes(k, q))}`, `${dec(vezes(k, q))} ${MENOS} ${dec(n)} = ${dec((n * p) / 100)}`, `${htmlFrac(dec((n * p) / 100), dec(n))} = ${dec(cem(p))} = ${p}%`], resposta: `${p}%` };
  },
];

/* ==========================================================================
   4) AUMENTO E DESCONTO
   ========================================================================== */
const ITENS = [['um tênis', 120, 480], ['uma mochila', 60, 260], ['um jogo', 40, 240], ['uma bicicleta', 400, 1600], ['um fone de ouvido', 40, 360], ['um casaco', 80, 400], ['um livro', 20, 90], ['um celular', 600, 2400]];
const CONTAS = [['o aluguel de uma casa', 600, 2000], ['a mensalidade de um curso', 100, 600], ['a conta de internet', 60, 200], ['o ingresso de um parque', 30, 150], ['a passagem de ônibus para outra cidade', 40, 200]];

/** Um preço e a taxa de mudança: { nome, n, p, s } com s = 1 no aumento e −1 no desconto. */
function mudanca(cfg) {
  return tenta(() => {
    const s = moeda() ? 1 : -1, [nome, lo, hi] = escolhe(s > 0 ? CONTAS : ITENS), p = percento(cfg, s > 0 ? 40 : 60);
    const n = cfg.cent && !cfg.basico && moeda(0.4) ? rac(inteiro(2 * lo, 2 * hi), 2) : R(total(p, lo, hi) ?? 0);
    const dif = vezes(cem(p), n);
    return n.n && paga(cfg, dif) ? { nome, n, p, s, dif, fator: cem(100 + s * p), fim: mais(n, vezes(s, dif)) } : null;
  });
}
const cento = ({ p, s }) => `100% ${s > 0 ? '+' : MENOS} ${p}% = ${100 + s * p}%`;

function precoFinal(cfg) {
  if (!cfg.basico && moeda(0.15)) {
    const p = inteiro(2, 30), n = 1000 * inteiro(8, 90), fim = n + (n * p) / 100;
    return questao(prob(`Uma cidade tinha ${dec(n)} habitantes, e a população cresceu ${p}% em dez anos. Quantos habitantes ela passou a ter?`), `${dec(fim)} habitantes`,
      [...lembra(cfg, `A população nova é ${100 + p}% da antiga.`), mat(cento({ p, s: 1 })), mat(`${dec(cem(100 + p))} · ${dec(n)} = ${dec(fim)}`)]);
  }
  const m = mudanca(cfg);
  if (!m) return null;
  const texto = m.s > 0 ? `${maiuscula(m.nome)}, de ${reais(m.n)}, vai aumentar ${m.p}%. Qual será o novo valor?`
    : `${maiuscula(m.nome)} de ${reais(m.n)} entrou em promoção, com ${m.p}% de desconto. Qual é o preço com o desconto?`;
  return questao(prob(texto), reais(m.fim), [...lembra(cfg, m.s > 0 ? `O novo valor é ${100 + m.p}% do antigo.` : `Quem tem ${m.p}% de desconto paga ${100 - m.p}% do preço.`),
    mat(cento(m)), mat(`${dec(m.fator)} · ${dec(m.n)} = ${dec(m.fim)}`)]);
}

function taxa(cfg) {
  const m = mudanca(cfg);
  if (!m) return null;
  const conta = m.s > 0 ? `${dec(m.fim)} ${MENOS} ${dec(m.n)}` : `${dec(m.n)} ${MENOS} ${dec(m.fim)}`;
  return questao(prob(m.s > 0 ? `${maiuscula(m.nome)} passou de ${reais(m.n)} para ${reais(m.fim)}. De quantos por cento foi o aumento?` : `O preço de ${m.nome} baixou de ${reais(m.n)} para ${reais(m.fim)}. De quantos por cento foi o desconto?`),
    `${m.p}%`, [...lembra(cfg, 'Compare a diferença com o valor de antes, não com o de depois.'), mat(`${conta} = ${dec(m.dif)}`), mat(`${htmlFrac(dec(m.dif), dec(m.n))} = ${dec(cem(m.p))}`)]);
}

function antes(cfg) {
  const m = mudanca(cfg);
  if (!m) return null;
  return questao(prob(m.s > 0 ? `Depois de um aumento de ${m.p}%, ${m.nome} passou a custar ${reais(m.fim)}. Qual era o valor antes do aumento?` : `Com ${m.p}% de desconto, ${m.nome} saiu por ${reais(m.fim)}. Qual era o preço sem o desconto?`),
    reais(m.n), [...lembra(cfg, `${m.s > 0 ? 'O aumento' : 'O desconto'} foi calculado sobre o valor antigo, que é o x.`), mat(cento(m)),
      mat(`${dec(m.fator)} · ${X} = ${dec(m.fim)}`), mat(`${X} = ${dec(m.fim)} ÷ ${dec(m.fator)} = ${dec(m.n)}`)]);
}

const mudou = (t) => (t > 0 ? `aumentou ${t}%` : `baixou ${-t}%`);
/** O que sobra de uma taxa total: "Aumento de 8%", "Redução de 4%". */
const saldo = (r) => (r.n === 0 ? 'Voltou ao valor inicial' : `${r.n > 0 ? 'Aumento' : 'Redução'} de ${pct(r.n > 0 ? r : vezes(r, -1))}`);
function seguidas(cfg) {
  return tenta(() => {
    const q = cfg.basico ? 10 : 5, t = () => q * inteiro(1, 50 / q) * (moeda() ? 1 : -1), [a, b] = [t(), t()];
    const [fa, fb] = [cem(100 + a), cem(100 + b)], f = rMul(fa, fb), regra = 'As porcentagens não se somam: a segunda é calculada sobre o valor que já mudou.';
    if (moeda(0.6)) {
      return questao(prob(`Um preço ${mudou(a)} e, depois, ${mudou(b)}. No fim, qual foi a variação total, em porcentagem?`), saldo(vezes(menos(f, 1), 100)),
        [...lembra(cfg, regra), mat(`${dec(fa)} · ${dec(fb)} = ${dec(f)}`), mat(`${pct(vezes(f, 100))} ${MENOS} 100% = ${pct(vezes(menos(f, 1), 100))}`)]);
    }
    const [nome, lo, hi] = escolhe(ITENS), n = 10 * inteiro(Math.ceil(lo / 10), Math.floor(hi / 10)), [m, fim] = [vezes(n, fa), vezes(n, f)];
    return paga(cfg, m, fim) && questao(prob(`${maiuscula(nome)} custava ${reais(n)}. O preço ${mudou(a)} e, depois, ${mudou(b)}. Quanto passou a custar?`), reais(fim),
      [...lembra(cfg, regra), mat(`${dec(fa)} · ${dec(n)} = ${dec(m)}`), mat(`${dec(fb)} · ${dec(m)} = ${dec(fim)}`)]);
  });
}

function juros(cfg) {
  return tenta(() => {
    const b = cfg.basico, c = 100 * inteiro(2, b ? 20 : 60), i = b ? inteiro(1, 5) : rac(inteiro(1, 10), 2), t = inteiro(2, b ? 10 : 18);
    const mes = vezes(cem(i), c), j = vezes(mes, t);
    if (!paga(cfg, mes, j)) return null;
    const abre = mat(`${dec(cem(i))} · ${dec(c)} = ${dec(mes)}`), regra = 'Nos juros simples, cada mês rende a mesma quantia, calculada sobre o valor inicial.';
    return {
      juros: () => questao(prob(`Um empréstimo de ${reais(c)} cobra juros simples de ${pct(i)} ao mês. Quanto se paga de juros em ${t} meses?`), reais(j), [...lembra(cfg, regra), abre, mat(`${t} · ${dec(mes)} = ${dec(j)}`)]),
      total: () => questao(prob(`Uma aplicação de ${reais(c)} rende juros simples de ${pct(i)} ao mês. Qual é o valor total depois de ${t} meses?`), reais(mais(c, j)), [...lembra(cfg, regra), abre, mat(`${t} · ${dec(mes)} = ${dec(j)}`), mat(`${dec(c)} + ${dec(j)} = ${dec(mais(c, j))}`)]),
      tempo: () => questao(prob(`Em quantos meses uma aplicação de ${reais(c)}, com juros simples de ${pct(i)} ao mês, rende ${reais(j)}?`), `${t} meses`, [...lembra(cfg, regra), abre, mat(`${dec(j)} ÷ ${dec(mes)} = ${t}`)]),
      taxa: () => questao(prob(`Uma aplicação de ${reais(c)} rendeu ${reais(j)} de juros simples em ${t} meses. Qual foi a taxa mensal?`), `${pct(i)} ao mês`, [...lembra(cfg, regra), mat(`${dec(j)} ÷ ${t} = ${dec(mes)}`), mat(`${htmlFrac(dec(mes), dec(c))} = ${dec(cem(i))} = ${pct(i)}`)]),
    }[escolhe(b ? ['juros', 'total'] : ['juros', 'total', 'tempo', 'taxa'])]();
  });
}

/* ==========================================================================
   5) VERDADEIRO OU FALSO
   Cada molde devolve [frase, é verdade?, o certo, por quê]. Os falsos são os
   enganos de sempre: somar em vez de multiplicar, tratar inversa como direta,
   somar porcentagens. A verdade sai da conta, não do molde.
   ========================================================================== */
const VF_PROP = [
  () => { // é proporção?
    const [n, d] = [inteiro(2, 7), inteiro(2, 9)], [i, j] = [inteiro(1, 4), inteiro(2, 6)], t = inteiro(2, 6);
    if (mdc(n, d) > 1 || i === j) return null;
    const [a, b] = [n * i, d * i], [c, e] = moeda() ? [n * j, d * j] : [a + t, b + t];
    return [`As razões ${htmlFrac(a, b)} e ${htmlFrac(c, e)} formam uma proporção.`, a * e === b * c, `Os produtos em cruz são diferentes: ${a}·${e} = ${dec(a * e)} e ${b}·${c} = ${dec(b * c)}.`, 'Numa proporção, os produtos em cruz são iguais.'];
  },
  () => { // pintores
    const [a, va, c, vc] = inverso(true, 3, 5), z = moeda() ? vc : (va * c) / a;
    return Number.isInteger(z) && [`Se ${a} pintores levam ${va} dias para pintar um muro, ${c} pintores, no mesmo ritmo, levam ${z} ${z === 1 ? 'dia' : 'dias'}.`, z === vc, `${c} pintores levam ${vc} dias.`, 'Mais pintores, menos dias: é inversa.'];
  },
  () => { // quilo a quilo
    const u = inteiro(3, 12), [a, c] = [inteiro(2, 6), inteiro(3, 12)], z = moeda() ? u * c : u * a + (c - a);
    return a < c && [`Se ${a} kg de uma fruta custam ${reais(u * a)}, ${c} kg custam ${reais(z)}.`, z === u * c, `${c} kg custam ${reais(u * c)}.`, `Cada quilo custa ${reais(u)}.`];
  },
  () => { // escala
    const e = escolhe([50, 100, 200, 500]), cm = inteiro(2, 12), m = por(cm * e, 100), z = moeda() ? m : vezes(m, 10);
    return [`Na escala ${escala(e)}, ${cm} cm no papel são ${dec(z)} m na realidade.`, rIgual(m, z), `São ${dec(cm * e)} cm, ou ${dec(m)} m.`, `Cada centímetro do papel são ${e} cm na realidade.`];
  },
  () => { // razão na turma
    const [i, j] = [inteiro(1, 5), inteiro(2, 6)], k = inteiro(3, 6), z = moeda() ? j * k : i * k + (j - i);
    return i < j && mdc(i, j) === 1 && [`Se há ${un(i, 'menina', 'meninas')} para cada ${j} meninos e a turma tem ${i * k} meninas, então ela tem ${z} meninos.`, z === j * k, `São ${j * k} meninos.`, `O número de meninas foi multiplicado por ${k}, e o de meninos também tem de ser.`];
  },
  () => { // grandezas
    const t = escolhe(['D', 'I', 'N', 'N']), diz = escolhe(['D', 'I']);
    return [`São ${TIPO[diz]}: ${escolhe(SITUACOES[t])}.`, t === diz, t === 'N' ? 'Não são proporcionais.' : `São ${TIPO[t]}.`, 'Teste: se uma dobrar, a outra dobra (direta), cai pela metade (inversa) ou faz outra coisa?'];
  },
];
const VF_PCT = [
  () => { // sobe e desce
    const [a, b] = moeda(0.35) ? escolhe([[25, 20], [100, 50]]) : Array(2).fill(10 * inteiro(1, 5)), f = rMul(cem(100 + a), cem(100 - b));
    return [`Aumentar um preço em ${a}% e, depois, baixar ${b}% leva de volta ao preço inicial.`, rIgual(f, rac(1)), `O preço final é ${pct(vezes(f, 100))} do inicial.`, 'A segunda porcentagem é calculada sobre um valor maior.'];
  },
  () => { // dobrar
    const [verbo, k] = escolhe([['Dobrar', 2], ['Triplicar', 3], ['Quadruplicar', 4]]), z = 100 * (moeda() ? k - 1 : k);
    return [`${verbo} um valor é aumentá-lo em ${z}%.`, z === 100 * (k - 1), `É aumentá-lo em ${100 * (k - 1)}%.`, `O valor passa a ${100 * k}% do que era, e 100% já estavam lá.`];
  },
  () => { // p% de q e q% de p
    const [p, q] = [5 * inteiro(1, 19), 5 * inteiro(1, 19)], rel = escolhe(['é igual a', 'é igual a', 'é maior que', 'é menor que']);
    return p !== q && [`${p}% de ${q} ${rel} ${q}% de ${p}.`, rel === 'é igual a', `As duas contas dão ${dec(por(p * q, 100))}.`, 'A ordem dos fatores não muda o produto.'];
  },
  () => { // dois aumentos
    const a = 10 * inteiro(1, 5), b = 10 * inteiro(1, 5), t = vezes(menos(rMul(cem(100 + a), cem(100 + b)), 1), 100), z = moeda() ? t : rac(a + b);
    return [`Um aumento de ${a}% seguido de outro de ${b}% equivale a um aumento só de ${pct(z)}.`, rIgual(t, z), `Equivale a um aumento de ${pct(t)}.`, 'As porcentagens não se somam: multiplique os fatores.'];
  },
  () => { // decimal
    const d = escolhe([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]), r = por(Math.round(d * 10), 10), z = moeda() ? vezes(r, 100) : vezes(r, 10);
    return [`${dec(r)} é o mesmo que ${pct(z)}.`, rIgual(z, vezes(r, 100)), `É o mesmo que ${pct(vezes(r, 100))}.`, 'Multiplique por 100.'];
  },
  () => { // fração
    const d = escolhe([4, 5]), n = inteiro(1, d - 1), certo = por(100 * n, d), z = moeda() ? certo : rac(10 * n + d);
    return [`${htmlFrac(n, d)} é o mesmo que ${pct(z)}.`, rIgual(certo, z), `É o mesmo que ${pct(certo)}.`, 'Divida o numerador pelo denominador e multiplique por 100.'];
  },
  () => { // pagar uma fração
    const [n, d] = escolhe([[3, 4], [1, 4], [2, 5], [3, 5], [4, 5], [1, 5], [7, 10], [9, 10], [3, 10]]), paga1 = (100 * n) / d, z = moeda() ? 100 - paga1 : paga1;
    return [`Pagar ${htmlFrac(n, d)} de um preço é ter ${z}% de desconto.`, z === 100 - paga1, `O desconto é de ${100 - paga1}%.`, `Quem paga ${htmlFrac(n, d)} do preço paga ${paga1}% dele.`];
  },
  () => { // sobre o quê?
    const p = escolhe([20, 25, 50, 60, 100]), n = 20 * inteiro(2, 10), fim = n + (n * p) / 100, z = rac(moeda() ? p : fim - n), sobre = por(100 * (fim - n), n);
    return z.n <= 150 && [`Se um preço sobe de ${reais(n)} para ${reais(fim)}, o aumento é de ${pct(z)}.`, rIgual(sobre, z), `O aumento é de ${pct(sobre)}.`, 'A diferença em reais tem de ser comparada com o preço de antes.'];
  },
];
const vfDe = (moldes) => doMolde(moldes, (molde, cfg) => {
  const m = molde();
  if (!m) return null;
  const [frase, vale, certo, porque] = m;
  return questao(`${ordem('Verdadeiro ou falso?')}${prob(frase)}`, vale ? 'Verdadeira' : `Falsa. ${certo}`, lembra(cfg, porque));
});

const textoDe = (moldes) => doMolde(moldes, (molde, cfg) => {
  const m = molde(cfg);
  return m && questao(prob(m.texto), m.resposta, [...lembra(cfg, m.regra), ...m.passos.map((h) => mat(h))]);
});

/* ==========================================================================
   6) AS FAMÍLIAS
   ========================================================================== */
export const FAMILIAS = {
  razao:     { nome: 'Razão e escala', gerar: textoDe(RAZOES) },
  grandezas: { nome: 'Direta ou inversa', gerar: grandezas },
  prop:      { nome: 'Termo que falta', gerar: proporcao },
  divide:    { nome: 'Dividir em partes', gerar: dividir },
  direta:    { nome: 'Regra de três direta', gerar: regraDe(DIRETAS) },
  inversa:   { nome: 'Regra de três inversa', gerar: regraDe(INVERSAS) },
  composta:  { nome: 'Regra de três composta', gerar: regraDe(COMPOSTAS) },
  vfprop:    { nome: 'Verdadeiro ou falso de proporção', gerar: vfDe(VF_PROP) },
  forma:     { nome: 'Porcentagem, fração e decimal', gerar: formas },
  calc:      { nome: 'Calcular porcentagens', gerar: calcular },
  prob:      { nome: 'Problemas de porcentagem', gerar: textoDe(PROBLEMAS) },
  vfpct:     { nome: 'Verdadeiro ou falso de porcentagem', gerar: vfDe(VF_PCT) },
  final:     { nome: 'Preço final', gerar: precoFinal },
  taxa:      { nome: 'Taxa da variação', gerar: taxa },
  antes:     { nome: 'Valor de antes', gerar: antes },
  seguidas:  { nome: 'Variações seguidas', gerar: seguidas },
  juros:     { nome: 'Juros simples', gerar: juros },
};
