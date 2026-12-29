/* Regra de três e porcentagem: lê cada enunciado como o aluno o vê, refaz a conta pela fórmula
   do assunto e confere a resposta, a tabela das grandezas e cada linha do gabarito. */
import { U, SEMENTE, casos, relato, mil } from './apoio/ambiente.mjs';
import { md, q, mais, op, vez, inv, ig, v, T, avalia, corrente } from './apoio/ler-contas.mjs';

const M = await import(U + 'matematica.js');
const { FAMILIAS } = await import(U + 'proporcao.js');
const { montaLista } = await import(U + 'folha.js');
const N = casos(500),
  R = relato('regra de três e porcentagem');

const por = (a, b) => vez(a, inv(b)),
  menos = (a, b) => mais(a, op(b)),
  n = (k) => q(k),
  CEM = q(100),
  UM = q(1);
const inteiro = (a) => a[1] === 1;
/** 1234,5 → "1.234,5"; com casas = 2, "1.234,50". */
const f = (a, casas = 0) => v(a).toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: 6 });
const rs = (a) => `R$ ${f(a, 2)}`,
  pc = (a) => `${f(a)}%`;
const unid = (a, um, varios) => `${f(a)} ${ig(a, UM) ? um : varios}`;
const fr = (a) => (inteiro(a) ? f(a) : `{${a[0]}¦${a[1]}}`);
const e = (l) => (l.length > 1 ? `${l.slice(0, -1).join(', ')} e ${l.at(-1)}` : l[0]);

/* Nos moldes, # é um número; os trechos entre ( ) são texto e também chegam à conta. */
const NUM = '(\\d{1,3}(?:\\.\\d{3})+(?:,\\d+)?|\\d+(?:,\\d+)?)';
const molde = (re) =>
  new RegExp(
    '^' +
      re
        .replaceAll('R$', 'R\\$')
        .replace(/\?(?!:)/g, '\\?')
        .replaceAll('#', NUM) +
      '$',
  );
const usados = new Map();
/** Acha o molde do enunciado, refaz a conta e devolve o texto que a resposta deve ter. */
function resolve(grupo, moldes, t) {
  const i = moldes.findIndex(([re]) => molde(re).test(t));
  if (i < 0) throw new Error('molde sem conferência');
  usados.set(`${grupo}:${i}`, true);
  const g = t
    .match(molde(moldes[i][0]))
    .slice(1)
    .map((x) => (/^\d/.test(x) ? avalia(x) : x));
  return moldes[i][1](...g);
}

/* --- tabelas ----------------------------------------------------------------- */
function leGrade(html) {
  const m = html
    .replace(/<span class="caixa"><\/span>/g, '□')
    .match(/<span class="grade ([a-z]*)" style="--c:(\d)">((?:<span class="c(?:ab|el)">.*?<\/span>)+)<\/span>/);
  if (!m) return null;
  const cel = [...m[3].matchAll(/<span class="c(?:ab|el)">(.*?)<\/span>/g)].map((x) => T(x[1].replace('<small>', '|'))),
    c = Number(m[2]);
  if (cel.length % c) throw new Error('tabela incompleta');
  return { tipo: m[1], linhas: Array.from({ length: cel.length / c }, (_, i) => cel.slice(i * c, i * c + c)) };
}
const semGrade = (h) => h.replace(/<span class="grade.*$/s, '');

/* --- regra de três ------------------------------------------------------------ */
const dir = (va, a, c) => por(vez(va, c), a),
  inversa = (va, a, c) => por(vez(va, a), c);
const DIRETA = [
  ['# (.+) iguais custam R$ #. Quanto custam # (.+)?', (a, x, p, c, y) => x === y && rs(dir(p, a, c))],
  [
    'Uma receita para # pessoas leva # gramas de farinha. Quantos gramas de farinha são necessários para # pessoas?',
    (a, g, c) => unid(dir(g, a, c), 'grama', 'gramas'),
  ],
  [
    'Com # litros de combustível, um carro anda # km. Mantendo o consumo, de quantos litros ele precisa para andar # km?',
    (l, a, c) => unid(dir(l, a, c), 'litro', 'litros'),
  ],
  [
    'Uma impressora faz # páginas em # minutos. Nesse ritmo, quantas páginas ela faz em # minutos?',
    (p, a, c) => unid(dir(p, a, c), 'página', 'páginas'),
  ],
  [
    'Uma torneira aberta despeja # litros de água em # minutos. Em quantos minutos ela enche um tanque vazio de # litros?',
    (l, t, c) => unid(dir(t, l, c), 'minuto', 'minutos'),
  ],
  [
    'No mesmo instante, uma estaca de # m de altura faz sombra de # m, e um poste faz sombra de # m. Qual é a altura do poste?',
    (h, s, z) => `${f(dir(h, s, z))} m`,
  ],
  [
    'Com velocidade constante, um trem percorre # km em # horas. Quantos quilômetros percorre em # horas?',
    (d, a, c) => `${f(dir(d, a, c))} km`,
  ],
  [
    'Com # metros de tecido, uma oficina faz # uniformes iguais. De quantos metros de tecido ela precisa para fazer # uniformes?',
    (m, a, c) => unid(dir(m, a, c), 'metro', 'metros'),
  ],
];
const INVERSA = [
  [
    '# pintores, todos no mesmo ritmo, pintam uma escola em # dias. Em quantos dias # pintores fariam o mesmo serviço?',
    (a, d, c) => unid(inversa(d, a, c), 'dia', 'dias'),
  ],
  ['A # km/h, uma viagem leva # horas. Quantas horas ela leva a # km/h?', (a, h, c) => unid(inversa(h, a, c), 'hora', 'horas')],
  [
    '# torneiras iguais enchem uma piscina em # horas. Em quantas horas # dessas torneiras enchem a mesma piscina?',
    (a, h, c) => unid(inversa(h, a, c), 'hora', 'horas'),
  ],
  [
    'Um abrigo tem ração para # cães durante # dias. (?:Chegou|Chegaram) mais # (cão|cães). Se todos comerem a mesma quantidade, a ração dura quantos dias?',
    (a, d, m, x) => (x === 'cão') === ig(m, UM) && unid(inversa(d, a, mais(a, m)), 'dia', 'dias'),
  ],
  [
    'Com # livros em cada caixa, uma biblioteca usa # caixas. Quantas caixas ela usaria com # livros em cada uma?',
    (a, k, c) => unid(inversa(k, a, c), 'caixa', 'caixas'),
  ],
  [
    'Numa apresentação, os alunos formam # fileiras com # alunos cada. Se formarem # fileiras iguais, quantos alunos ficam em cada uma?',
    (a, k, c) => unid(inversa(k, a, c), 'aluno', 'alunos'),
  ],
  [
    'Duas engrenagens giram encaixadas, uma com # dentes e a outra com #. Quando a de # dentes dá # voltas, quantas voltas dá a outra?',
    (a, c, b, k) => ig(a, b) && unid(inversa(k, a, c), 'volta', 'voltas'),
  ],
  [
    'Com certa quantia, dá para comprar # cadernos de R$ # cada. Quantos cadernos de R$ # cada dá para comprar com a mesma quantia?',
    (k, a, c) => unid(inversa(k, a, c), 'caderno', 'cadernos'),
  ],
];
/* Ritmo de um só: trabalho ÷ (quantos · tempo). O resto sai dele. */
const ritmo = (w, a, d) => por(w, vez(a, d));
const COMPOSTA = [
  [
    '# máquinas iguais fazem # peças em # horas. Quantas peças # dessas máquinas fazem em # horas?',
    (a, w, d, b, z) => unid(vez(ritmo(w, a, d), vez(b, z)), 'peça', 'peças'),
  ],
  [
    'Trabalhando # horas por dia, # pedreiros fazem uma obra em # dias. Em quantos dias # pedreiros, no mesmo ritmo, fariam essa obra trabalhando # horas por dia?',
    (h, a, d, b, z) => unid(por(vez(vez(h, a), d), vez(b, z)), 'dia', 'dias'),
  ],
  [
    '# kg de ração alimentam # cães por # dias. Por quantos dias # kg da mesma ração alimentam # cães?',
    (w, a, d, z, b) => unid(por(z, vez(ritmo(w, a, d), b)), 'dia', 'dias'),
  ],
  [
    '# impressoras iguais fazem # páginas em # minutos. Em quantos minutos # dessas impressoras fazem # páginas?',
    (a, w, d, b, z) => unid(por(z, vez(ritmo(w, a, d), b)), 'minuto', 'minutos'),
  ],
  [
    '# caminhões iguais, com # viagens cada um, levam # toneladas de areia. Quantas viagens cada um de # desses caminhões faz para levar # toneladas?',
    (a, d, w, b, z) => unid(por(z, vez(ritmo(w, a, d), b)), 'viagem', 'viagens'),
  ],
  [
    '# pessoas, no mesmo ritmo, costuram # camisas em # dias. Quantas pessoas são necessárias para costurar # camisas em # dias?',
    (a, w, d, z, b) => unid(por(z, vez(ritmo(w, a, d), b)), 'pessoa', 'pessoas'),
  ],
];
/** A tabela do gabarito: x no fim, e cada razão entra direta ou invertida como o rótulo diz. */
function confereTabela(x, notas) {
  const g = leGrade(x.passos.find((p) => p.html.includes('class="grade')).html),
    [cab, de, para] = g.linhas,
    u = cab.length - 1;
  if (g.linhas.length !== 3 || para[u] !== 'x' || cab[u].includes('|')) throw new Error('tabela mal montada');
  const conta = T(x.passos.filter((p) => p.tipo === 'mat')[1].html);
  const razoes = cab.slice(0, u).map((c, i) => {
    const [nome, rotulo] = c.split('|');
    if (!['direta', 'inversa'].includes(rotulo)) throw new Error(`sem rótulo: ${nome}`);
    return rotulo === 'inversa' ? `{${para[i]}¦${de[i]}}` : `{${de[i]}¦${para[i]}}`;
  });
  if (conta !== `{${de[u]}¦x} = ${razoes.join(' · ')}`) throw new Error(`proporção diferente da tabela: ${conta}`);
  const inv1 = cab.filter((c) => c.endsWith('|inversa')).length,
    txt = notas.join(' ');
  if ((txt.match(/, menos/g) ?? []).length !== inv1) throw new Error(`motivo não bate com o rótulo: ${txt}`);
  if (/entra invertida/.test(txt) !== inv1 > 0 || (u === 1 && txt.includes('inversamente') !== inv1 > 0))
    throw new Error(`nota errada: ${txt}`);
  return u;
}
const regra3 = (grupo, moldes) => (t, r, x, notas) => {
  confereTabela(x, notas);
  return resolve(grupo, moldes, t) === r;
};

/* --- razão e proporção -------------------------------------------------------- */
const cm = (lugar, d) => vez(d, lugar === 'mapa' ? n(100000) : CEM),
  daPlanta = (onde) => (onde.includes('mapa') ? 'mapa' : 'planta');
const RAZAO = [
  [
    'Numa turma há # meninas e # meninos. Qual é a razão entre o número de meninas e o (de meninos|total de alunos)?',
    (a, b, x) => fr(por(a, x === 'de meninos' ? b : mais(a, b))),
  ],
  [
    '(Num mapa|Numa planta) na escala 1 : #, uma distância mede # cm. Quanto ela mede na realidade, em (quilômetros|metros)?',
    (o, k, c, u) =>
      (u === 'quilômetros') === (daPlanta(o) === 'mapa') &&
      `${f(por(vez(c, k), cm(daPlanta(o), UM)))} ${u === 'metros' ? 'm' : 'km'}`,
  ],
  [
    '(Num mapa|Numa planta) na escala 1 : #, quantos centímetros representam uma distância real de # (km|m)?',
    (o, k, d, u) => (u === 'km') === (daPlanta(o) === 'mapa') && `${f(por(cm(daPlanta(o), d), k))} cm`,
  ],
  [
    '(Num mapa|Numa planta), # cm representam # (km|m) na realidade. Qual é a escala?',
    (o, c, d, u) => (u === 'km') === (daPlanta(o) === 'mapa') && `1 : ${f(por(cm(daPlanta(o), d), c))}`,
  ],
  [
    'Um ônibus percorreu # km em # horas. Qual foi a velocidade média, em quilômetros por hora?',
    (d, h) => `${f(por(d, h))} km/h`,
  ],
  [
    'Um município tem # habitantes e # km² de área. Qual é a densidade demográfica, em habitantes por quilômetro quadrado?',
    (p, a) => `${f(por(p, a))} hab/km²`,
  ],
  [
    'O mesmo arroz é vendido em pacotes de # kg por R$ # e de # kg por R$ #. Em qual deles o quilo sai mais barato?',
    (a, p, b, z) => !ig(por(p, a), por(z, b)) && `No de ${f(v(por(p, a)) < v(por(z, b)) ? a : b)} kg`,
  ],
];
/* Classificação feita à mão, sem olhar a do site. */
const SITUACAO = {
  'pães iguais': 'D',
  'velocidade constante': 'D',
  'o perímetro dele': 'D',
  'consumo constante': 'D',
  'voltas numa pista': 'D',
  'total de dias': 'D',
  'comprimento dela': 'D',
  'preço fixo por quilo': 'D',
  'pintar uma casa': 'I',
  'um mesmo trajeto': 'I',
  'encher um tanque': 'I',
  'conta dividida por igual': 'I',
  'retângulos de mesma área': 'I',
  'os mesmos livros': 'I',
  'R$ 100,00 compram': 'I',
  'a mesma ração dura': 'I',
  'a altura dela': 'N',
  'a área dele': 'N',
  'a da filha': 'N',
  'faltam num livro': 'N',
  'taxa inicial': 'N',
  'o volume dele': 'N',
  'nota em Matemática': 'N',
  'a temperatura': 'N',
};
const vistas = new Set();
const classe = (s) => {
  const k = Object.keys(SITUACAO).filter((c) => s.includes(c));
  if (k.length !== 1) throw new Error(`situação sem classificação: ${s}`);
  vistas.add(k[0]);
  return SITUACAO[k[0]];
};
const NOME = { D: 'diretamente proporcionais', I: 'inversamente proporcionais', N: 'nem uma coisa nem outra' };
function tipoDaTabela(xs, ys) {
  const d = xs.every((x, i) => ig(por(ys[i], x), por(ys[0], xs[0]))),
    i = xs.every((x, j) => ig(vez(ys[j], x), vez(ys[0], xs[0])));
  if (d && i) throw new Error('tabela com duas respostas');
  return d ? 'D' : i ? 'I' : 'N';
}
const nums = (l) => l.slice(1).map((x) => avalia(x));

function partes(total, pesos, invertido) {
  const w = invertido ? pesos.map(inv) : pesos,
    k = por(total, w.reduce(mais));
  return w.map((p) => vez(p, k));
}
const DIVIDE = [
  [
    'Divida # em partes (diretamente|inversamente) proporcionais a # e #.',
    (t, m, ...p) => e(partes(t, p, m[0] === 'i').map((x) => f(x))),
  ],
  [
    'Divida # em partes (diretamente|inversamente) proporcionais a #, # e #.',
    (t, m, ...p) => e(partes(t, p, m[0] === 'i').map((x) => f(x))),
  ],
  [
    'Dois sócios investiram R$ # e R$ # e vão dividir um lucro de R$ # em partes proporcionais ao que cada um investiu. Quanto recebe cada um?',
    (a, b, t) => e(partes(t, [a, b]).map(rs)),
  ],
  [
    'Três sócios investiram R$ #, R$ # e R$ # e vão dividir um lucro de R$ # em partes proporcionais ao que cada um investiu. Quanto recebe cada um?',
    (a, b, c, t) => e(partes(t, [a, b, c]).map(rs)),
  ],
  [
    'Uma tinta verde mistura azul e amarelo na razão de # para #. Quantos litros de cada cor há em # litros dessa tinta?',
    (a, b, t) => {
      const p = partes(t, [a, b]);
      return `${unid(p[0], 'litro', 'litros')} de azul e ${unid(p[1], 'litro', 'litros')} de amarelo`;
    },
  ],
  [
    'Um suco mistura polpa, água e gelo na razão de # para # para #, em copos iguais. Quantos copos de cada um entram em # copos da mistura?',
    (a, b, c, t) => {
      const p = partes(t, [a, b, c]);
      return `${unid(p[0], 'copo', 'copos')} de polpa, ${f(p[1])} de água e ${f(p[2])} de gelo`;
    },
  ],
];

/* --- porcentagem --------------------------------------------------------------- */
const de = (p, x) => vez(por(p, CEM), x),
  resto = (...p) => p.reduce((a, b) => menos(a, b), CEM);
const quanto = (a, b) => pc(vez(por(a, b), CEM));
const CALC = [
  ['Calcule #% de #.', (p, x) => f(de(p, x))],
  ['# é quantos por cento de #?', quanto],
  ['#% de um número é #. Qual é esse número?', (p, a) => f(por(a, por(p, CEM)))],
];
const PROB = [
  ['Numa escola de # alunos, #% vão de ônibus. Quantos alunos não vão de ônibus?', (t, p) => `${f(de(resto(p), t))} alunos`],
  ['Numa prova com # questões, uma pessoa acertou #. Quantos por cento da prova ela acertou?', (t, a) => quanto(a, t)],
  [
    'Numa votação, a chapa A teve #% dos votos, a chapa B teve #% e a chapa C ficou com os # votos restantes. Quantas pessoas votaram?',
    (a, b, w) => `${f(por(w, por(resto(a, b), CEM)))} pessoas`,
  ],
  ['Uma mistura tem # g de sal e # g de água. Quantos por cento da mistura são sal?', (s, a) => quanto(s, mais(s, a))],
  [
    'Um reservatório estava com #% da capacidade. Recebeu # litros e passou a #%. Qual é a capacidade dele, em litros?',
    (a, l, b) => `${f(por(l, por(menos(b, a), CEM)))} litros`,
  ],
  [
    'Quem trabalha numa loja recebe R$ # fixos mais #% do valor que vende. Quanto recebe no mês em que vende R$ #?',
    (x, p, w) => rs(mais(x, de(p, w))),
  ],
  [
    'Um celular custa R$ # à vista ou # parcelas de R$ #. Quantos por cento a mais paga quem compra parcelado?',
    (x, k, c) => quanto(menos(vez(k, c), x), x),
  ],
];

/* --- aumento e desconto --------------------------------------------------------- */
const sobe = (x, p) => mais(x, de(p, x)),
  desce = (x, p) => menos(x, de(p, x));
const muda = (verbo, x, p) => (verbo === 'aumentou' ? sobe(x, p) : desce(x, p));
const FINAL = [
  ['.+, de R$ #, vai aumentar #%. Qual será o novo valor?', (x, p) => rs(sobe(x, p))],
  ['.+ de R$ # entrou em promoção, com #% de desconto. Qual é o preço com o desconto?', (x, p) => rs(desce(x, p))],
  [
    'Uma cidade tinha # habitantes, e a população cresceu #% em dez anos. Quantos habitantes ela passou a ter?',
    (x, p) => `${f(sobe(x, p))} habitantes`,
  ],
];
const TAXA = [
  ['.+ passou de R$ # para R$ #. De quantos por cento foi o aumento?', (a, b) => v(b) > v(a) && quanto(menos(b, a), a)],
  [
    'O preço de .+ baixou de R$ # para R$ #. De quantos por cento foi o desconto?',
    (a, b) => v(b) < v(a) && quanto(menos(a, b), a),
  ],
];
const ANTES = [
  ['Depois de um aumento de #%, .+ passou a custar R$ #. Qual era o valor antes do aumento?', (p, x) => rs(por(x, sobe(UM, p)))],
  ['Com #% de desconto, .+ saiu por R$ #. Qual era o preço sem o desconto?', (p, x) => rs(por(x, desce(UM, p)))],
];
const VERBO = '(aumentou|baixou)';
const SEGUIDAS = [
  [
    `Um preço ${VERBO} #% e, depois, ${VERBO} #%. No fim, qual foi a variação total, em porcentagem?`,
    (s, a, z, b) => {
      const d = menos(muda(z, muda(s, CEM, a), b), CEM);
      return !d[0] ? 'Voltou ao valor inicial' : d[0] > 0 ? `Aumento de ${pc(d)}` : `Redução de ${pc(op(d))}`;
    },
  ],
  [
    `.+ custava R$ #. O preço ${VERBO} #% e, depois, ${VERBO} #%. Quanto passou a custar?`,
    (x, s, a, z, b) => rs(muda(z, muda(s, x, a), b)),
  ],
];
const JUROS = [
  [
    'Um empréstimo de R$ # cobra juros simples de #% ao mês. Quanto se paga de juros em # meses?',
    (c, i, t) => rs(vez(de(i, c), t)),
  ],
  [
    'Uma aplicação de R$ # rende juros simples de #% ao mês. Qual é o valor total depois de # meses?',
    (c, i, t) => rs(mais(c, vez(de(i, c), t))),
  ],
  [
    'Em quantos meses uma aplicação de R$ #, com juros simples de #% ao mês, rende R$ #?',
    (c, i, j) => `${f(por(j, de(i, c)))} meses`,
  ],
  [
    'Uma aplicação de R$ # rendeu R$ # de juros simples em # meses. Qual foi a taxa mensal?',
    (c, j, t) => `${quanto(por(j, t), c)} ao mês`,
  ],
];

/* --- verdadeiro ou falso: [é verdade?, o que a correção tem de dizer] ------------ */
const VFPROP = [
  [
    'As razões \\{#¦#\\} e \\{#¦#\\} formam uma proporção.',
    (a, b, c, d) => [ig(vez(a, d), vez(b, c)), `${f(a)}·${f(d)} = ${f(vez(a, d))} e ${f(b)}·${f(c)} = ${f(vez(b, c))}.`],
  ],
  [
    'Se # pintores levam # dias para pintar um muro, # pintores, no mesmo ritmo, levam # (?:dias|dia).',
    (a, d, c, z) => [ig(z, inversa(d, a, c)), `levam ${unid(inversa(d, a, c), 'dia', 'dias')}.`],
  ],
  ['Se # kg de uma fruta custam R$ #, # kg custam R$ #.', (a, p, c, z) => [ig(z, dir(p, a, c)), `custam ${rs(dir(p, a, c))}.`]],
  [
    'Na escala 1 : #, # cm no papel são # m na realidade.',
    (k, c, z) => [ig(vez(z, CEM), vez(k, c)), `São ${f(vez(k, c))} cm, ou ${f(por(vez(k, c), CEM))} m.`],
  ],
  [
    'Se há # (?:menina|meninas) para cada # meninos e a turma tem # meninas, então ela tem # meninos.',
    (a, b, m, z) => [ig(z, dir(b, a, m)), `São ${f(dir(b, a, m))} meninos.`],
  ],
  [
    'São (diretamente|inversamente) proporcionais: (.+)\\.',
    (m, s) => {
      const c = classe(s);
      return [c === (m === 'diretamente' ? 'D' : 'I'), c === 'N' ? 'Não são proporcionais.' : `São ${NOME[c]}.`];
    },
  ],
];
const fator = (a) => vez(a, CEM),
  VEZES = { Dobrar: 2, Triplicar: 3, Quadruplicar: 4 };
const VFPCT = [
  [
    'Aumentar um preço em #% e, depois, baixar #% leva de volta ao preço inicial.',
    (a, b) => {
      const x = desce(sobe(CEM, a), b);
      return [ig(x, CEM), `é ${pc(x)} do inicial.`];
    },
  ],
  [
    '(Dobrar|Triplicar|Quadruplicar) um valor é aumentá-lo em #%.',
    (m, p) => [ig(sobe(UM, p), n(VEZES[m])), `aumentá-lo em ${100 * VEZES[m] - 100}%.`],
  ],
  [
    '#% de # é (igual a|maior que|menor que) #% de #.',
    (p, a, s, z, b) => {
      const d = v(de(p, a)) - v(de(z, b));
      return [s[1] === 'g' ? !d : s[1] === 'a' ? d > 0 : d < 0, `dão ${f(de(p, a))}.`];
    },
  ],
  [
    'Um aumento de #% seguido de outro de #% equivale a um aumento só de #%.',
    (a, b, z) => {
      const d = menos(sobe(sobe(CEM, a), b), CEM);
      return [ig(d, z), `aumento de ${pc(d)}.`];
    },
  ],
  ['# é o mesmo que #%.', (a, z) => [ig(fator(a), z), `o mesmo que ${pc(fator(a))}.`]],
  ['\\{#¦#\\} é o mesmo que #%.', (a, b, z) => [ig(fator(por(a, b)), z), `o mesmo que ${pc(fator(por(a, b)))}.`]],
  [
    'Pagar \\{#¦#\\} de um preço é ter #% de desconto.',
    (a, b, z) => {
      const d = menos(CEM, fator(por(a, b)));
      return [ig(d, z), `desconto é de ${pc(d)}.`];
    },
  ],
  [
    'Se um preço sobe de R$ # para R$ #, o aumento é de #%.',
    (a, b, z) => [ig(fator(por(menos(b, a), a)), z), `aumento é de ${quanto(menos(b, a), a)}.`],
  ],
];
const vf = (grupo, moldes) => (t, r) => {
  const [vale, certo] = resolve(grupo, moldes, t.replace(/^Verdadeiro ou falso\? /, ''));
  return vale ? r === 'Verdadeira' : r.startsWith('Falsa. ') && r.endsWith(certo);
};
const simples = (grupo, moldes) => (t, r) => resolve(grupo, moldes, t) === r;

const CONFERE = {
  razao: simples('razao', RAZAO),
  divide: simples('divide', DIVIDE),
  direta: regra3('direta', DIRETA),
  inversa: regra3('inversa', INVERSA),
  composta: regra3('composta', COMPOSTA),
  vfprop: vf('vfprop', VFPROP),
  calc: simples('calc', CALC),
  prob: simples('prob', PROB),
  vfpct: vf('vfpct', VFPCT),
  final: simples('final', FINAL),
  taxa: simples('taxa', TAXA),
  antes: simples('antes', ANTES),
  seguidas: simples('seguidas', SEGUIDAS),
  juros: simples('juros', JUROS),
  prop: (t, r) => /^x = \S/.test(r) && Boolean(corrente(t.replace('Calcule o valor de x: ', ''), avalia(r.slice(4)))),
  forma(t, r) {
    const dado = t.slice(t.indexOf(':') + 1).trim();
    if (t.startsWith('Escreva em porcentagem:'))
      return /^[\d.,]+%$/.test(r) && !dado.includes('%') && Boolean(corrente(`${dado} = ${r}`));
    const [a, b] = r.split(' e ');
    return /%$/.test(dado) && /^\{\d+¦\d+\}$/.test(a) && /^\d+,\d+$/.test(b) && Boolean(corrente(`${dado} = ${a} = ${b}`));
  },
  grandezas(t, r, x) {
    if (t.startsWith('Escreva D')) {
      const itens = [...x.html.matchAll(/<span><span class="caixa"><\/span> (.*?)<\/span>/g)].map((m) => T(m[1]));
      return itens.length === 3 && r === itens.map(classe).join(', ');
    }
    const [xs, ys] = leGrade(x.html).linhas;
    if (t.startsWith('As grandezas x e y são diretamente proporcionais, inversamente'))
      return r.toLowerCase() === NOME[tipoDaTabela(nums(xs), nums(ys))];
    const cheia = leGrade(x.resposta).linhas,
      pede = t.includes('são diretamente') ? 'D' : 'I';
    const falta = [...xs, ...ys].filter((c) => c === '□').length,
      inteira = [0, 1, 2, 3].some((i) => xs[i + 1] !== '□' && ys[i + 1] !== '□');
    return (
      falta === 3 &&
      inteira &&
      [xs, ys].every((l, i) => l.every((c, j) => c === '□' || c === cheia[i][j])) &&
      tipoDaTabela(nums(cheia[0]), nums(cheia[1])) === pede
    );
  },
};
const LISTAS = {
  razao: RAZAO,
  divide: DIVIDE,
  direta: DIRETA,
  inversa: INVERSA,
  composta: COMPOSTA,
  vfprop: VFPROP,
  calc: CALC,
  prob: PROB,
  vfpct: VFPCT,
  final: FINAL,
  taxa: TAXA,
  antes: ANTES,
  seguidas: SEGUIDAS,
  juros: JUROS,
};

const ESTRANHO = /NaN|undefined|null|Infinity|--|\(\)|\.\.|(?<![\d,])\d{4}|(?<![\d.,])1 (?!km)[a-zãõçéíá]+s\b/;
const CENTAVOS = /R\$ [\d.]+,(?!00)\d\d/;
let feitas = 0,
  linhas = 0,
  comCentavos = 0;

for (const [k, fam] of Object.entries(FAMILIAS)) {
  if (!CONFERE[k]) R.falha('tipo sem conferência', k);
  for (const basico of [true, false])
    for (const cent of basico ? [true] : [true, false]) {
      const onde = `${k} ${basico ? 'introdutório' : 'padrão'}${cent ? '' : ' sem centavos'}`,
        cfg = { basico, cent, regra: true, quadro: false },
        semente = onde + SEMENTE;

      /* A regra e a tabela em branco não podem mudar o sorteio: o link guarda só a semente. */
      const lista = (muda1) => {
        M.semear(semente);
        return Array.from({ length: 40 }, () =>
          fam.gerar({ ...cfg, ...muda1 }).html.replace(/<span class="grade vazia.*$/s, ''),
        ).join();
      };
      const base = lista({});
      if (base !== lista({ regra: false }) || base !== lista({ quadro: true })) R.falha('a exibição mudou o sorteio', onde);

      M.semear(semente);
      for (let i = 0; i < N; i++) {
        const x = fam.gerar(cfg);
        if (!x) {
          R.falha('não saiu questão', onde);
          continue;
        }
        feitas++;
        const t = T(k === 'grandezas' ? semGrade(x.html) : x.html),
          r = T(x.resposta),
          notas = x.passos.filter((p) => p.tipo === 'nota').map((p) => T(p.html));
        try {
          if (!CONFERE[k](t, r, x, notas)) R.falha('resposta errada', onde, t, r);
          for (const s of [x.html, x.resposta, ...x.passos.map((p) => p.html)].map((h) =>
            T(h.replaceAll('<span class="c', ' <span class="c')),
          ))
            if (ESTRANHO.test(s)) R.falha('texto estranho', onde, s);
          if (CENTAVOS.test(t + r)) {
            comCentavos++;
            if (basico || !cent) R.falha('centavos onde não devia', onde, t, r);
          }
          if (!notas.length) R.falha('gabarito sem a regra', onde, t);
          const fim = x.passos.at(-1);
          if (!fim.final || x.passos.filter((p) => p.final).length !== 1 || T(fim.html) !== r)
            R.falha('última linha diferente da resposta', onde, t, T(fim.html));
          for (const [, a, b] of r.matchAll(/\{(\d+)¦(\d+)\}/g))
            if (md(+a, +b) !== 1 || +b === 1) R.falha('fração por simplificar', onde, t, r);

          /* Cada linha do meio é uma igualdade verdadeira; com x, trocando x pela resposta. */
          const antes = [r],
            valor =
              /x/.test(x.passos.map((p) => T(p.html)).join()) && !['grandezas'].includes(k)
                ? avalia(r.match(/\{\d+¦\d+\}|[\d.]*\d(?:,\d+)?/)[0])
                : undefined;
          for (const p of x.passos.filter((y) => y.tipo === 'mat' && !y.final && !y.html.includes('class="grade'))) {
            const linha = T(p.html);
            if (antes.includes(linha)) R.falha('linha repetida', onde, t, linha);
            antes.push(linha);
            for (const pedaco of p.html.split(/ &nbsp;&nbsp; | &nbsp;e&nbsp; /)) {
              const s = T(pedaco);
              linhas++;
              if (s.includes('≠')) {
                const [a, b] = s.split('≠').map((y) => avalia(y.replace(/·/g, ' · ')));
                if (ig(a, b)) R.falha('desigualdade falsa', onde, s);
              } else if (!s.includes('=')) R.falha('linha que não é conta', onde, s);
              else corrente(s, valor);
            }
          }
        } catch (erro) {
          R.falha('não deu para ler', onde, t, r, erro.message);
        }
      }

      /* A tabela em branco tem uma coluna para cada grandeza. */
      if (['direta', 'inversa', 'composta'].includes(k)) {
        M.semear(semente);
        const x = fam.gerar({ ...cfg, quadro: true }),
          g = leGrade(x.html);
        if (
          g?.tipo !== 'vazia' ||
          g.linhas.length !== 3 ||
          g.linhas[0].length !== (k === 'composta' ? 3 : 2) ||
          g.linhas.flat().some(Boolean)
        )
          R.falha('tabela em branco errada', onde);
      }
    }
}
/* Numa lista, o tipo passa por todos os enunciados que tem antes de repetir um. */
for (const k of ['razao', 'direta', 'inversa', 'composta', 'vfprop', 'prob', 'vfpct'])
  for (const basico of [true, false])
    for (let i = 0; i < 20; i++) {
      M.semear(`${k}/${i}${SEMENTE}`);
      const { moldes } = FAMILIAS[k].gerar({ basico, cent: true });
      const l = montaLista([{ k }], moldes, true, () => FAMILIAS[k].gerar({ basico, cent: true }));
      if (new Set(l.map((x) => x.molde)).size !== moldes)
        R.falha('enunciado repetido cedo demais', k, l.map((x) => x.molde).join());
    }
const faltou = Object.entries(LISTAS)
  .flatMap(([g, l]) => l.map((_, i) => `${g}:${i}`))
  .filter((c) => !usados.has(c));
if (faltou.length) R.falha('molde que nunca saiu', faltou.join());
if (vistas.size !== Object.keys(SITUACAO).length)
  R.falha(
    'situação que nunca saiu',
    Object.keys(SITUACAO)
      .filter((s) => !vistas.has(s))
      .join(),
  );
if (!comCentavos) R.falha('nenhum preço com centavos', '');
R.fim(`${mil(feitas)} questões e ${mil(linhas)} linhas de gabarito`);
