/* Busca do site: buscas típicas acham o que devem, plural vale como singular, sinônimo leva
   ao mesmo lugar, erro de digitação é corrigido e o que não existe continua sem resultado.
   A conferência é uma procura literal no texto, sem usar as regras do módulo. */
import fs from 'node:fs';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';
import { BUSCAS, NADA } from './apoio/buscas.mjs';
const { criaBusca, emOrdem } = await import(U + 'procura.js');

const R = relato('busca');
const json = (caminho) => JSON.parse(fs.readFileSync(new URL(caminho, RAIZ), 'utf8'));
const sinonimos = json('src/data/sinonimos.json');
const retrato = json('testes/apoio/busca-indice.json');
const busca = criaBusca(retrato, sinonimos);
let feitas = 0;

const limpo = (s) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[ºª°]/g, 'o')
    .toLowerCase();
const tudo = (i) => limpo([i.t, i.d, i.c ?? '', i.x ?? ''].join(' | '));
const inteira = (frase) => new RegExp(`(?<![a-z0-9])${limpo(frase).replace(/[^a-z0-9 ]/g, '.')}(?![a-z0-9])`);

/** Busca e confere o que vale para qualquer consulta: ordem, notas e destaques. */
function procura(consulta, motor = busca) {
  feitas++;
  const r = motor(consulta);
  for (let k = 0; k < r.achados.length; k++) {
    const { item, p, marcas } = r.achados[k];
    if (!(p > 0) || (k && p > r.achados[k - 1].p)) R.falha('resultado fora de ordem', consulta, item.t);
    let algum = false;
    for (const [campo, lista] of Object.entries(marcas)) {
      let fim = -1;
      for (const [i, j] of emOrdem(lista)) {
        algum = true;
        if (!(i > fim && j > i && j <= item[campo].length)) R.falha('destaque fora do texto', consulta, item[campo], [i, j]);
        if (/^[\s—·,.;:]|[\s—·,.;:]$/.test(item[campo].slice(i, j)))
          R.falha('destaque pega espaço', consulta, item[campo].slice(i, j));
        fim = j;
      }
    }
    if (!algum) R.falha('resultado sem nada que o explique', consulta, item.t);
  }
  return r;
}
const achou = (r, item) => r.achados.some((a) => a.item === item);

// Buscas típicas
for (const [consulta, titulo, ate] of BUSCAS) {
  const r = procura(consulta);
  const k = r.achados.findIndex((a) => new RegExp(titulo, 'i').test(a.item.t));
  if (k < 0 || k >= ate)
    R.falha(
      'busca típica não achou',
      `"${consulta}" → ${titulo}; veio: ${
        r.achados
          .slice(0, 3)
          .map((a) => a.item.t)
          .join(' / ') || 'nada'
      }`,
    );
}
for (const consulta of NADA) {
  const r = procura(consulta);
  if (r.achados.length) R.falha('inventou resultado', `"${consulta}" → ${r.achados[0].item.t}`);
}

// Nada se perdeu: toda palavra do índice acha todo item que a contém, e o título vem na frente
const palavras = new Set(retrato.flatMap((i) => tudo(i).match(/[a-z]{4,}/g)));
for (const w of palavras) {
  const r = procura(w);
  if (r.corrigida) R.falha('corrigiu palavra que existe', `${w} → ${r.corrigida}`);
  const com = retrato.filter((i) => tudo(i).includes(w));
  for (const i of com) if (!achou(r, i)) R.falha('palavra não acha o item que a contém', w, i.t);
  if (com.some((i) => inteira(w).test(limpo(i.t))) && w !== 'tres' && !limpo(r.achados[0]?.item.t ?? '').includes(w.slice(0, 4)))
    R.falha('título com a palavra não veio primeiro', w, r.achados[0]?.item.t ?? 'nada');
}

// Plural e singular acham os mesmos itens
const PARES = `função funções|equação equações|fração frações|proporção proporções|raiz raízes|vetor vetores|setor setores
|ângulo ângulos|prisma prismas|pirâmide pirâmides|poliedro poliedros|gráfico gráficos|triângulo triângulos|área áreas
|radical radicais|decimal decimais|circular circulares|irracional irracionais|exponencial exponenciais|ordem ordens
|questão questões|lista listas|volume volumes|malha malhas|senha senhas|par pares|mês meses|número números`;
const soTitulos = (...ts) => ts.map((t) => ({ t, d: '', u: '/', s: 'Teste' }));
for (const [um, varios] of PARES.replace(/\n/g, '')
  .split('|')
  .map((p) => p.split(' ')))
  for (const [q, outro] of [
    [um, varios],
    [varios, um],
  ]) {
    const r = procura(q);
    for (const i of retrato)
      if (inteira(outro).test(tudo(i)) && !achou(r, i)) R.falha('plural e singular diferem', `"${q}" não acha "${outro}"`, i.t);
    if (procura(q, criaBusca(soTitulos(um, varios), sinonimos)).achados.length !== 2)
      R.falha('plural e singular diferem', um, varios);
  }

// O número anda com a palavra seguinte: o "2" de "2º EM" não serve para "2º grau"
const graus = soTitulos('Inequação do 1º grau', 'Inequação do 2º grau').map((i, k) => ({ ...i, c: `${2 - k}º EM` }));
for (const [q, k] of [
  ['inequação do 1 grau', 0],
  ['inequações do segundo grau', 1],
  ['inequação 2o grau', 1],
]) {
  const veio = procura(q, criaBusca(graus, sinonimos)).achados;
  if (veio.length !== 1 || veio[0].item !== graus[k])
    R.falha(
      'número solto',
      q,
      veio.map((a) => a.item.t),
    );
}

// Sinônimos: uma frase do grupo acha todo item que traz qualquer outra
const leva = (de, para) => {
  const r = procura(de);
  for (const i of retrato)
    if (inteira(para).test(tudo(i)) && !achou(r, i)) R.falha('sinônimo não leva', `"${de}" não acha "${para}"`, i.t);
};
for (const g of sinonimos.iguais) for (const a of g) for (const b of g) if (a !== b) leva(a, b);
for (const [de, para] of Object.entries(sinonimos.levam)) for (const p of para) leva(de, p);

// Um erro de digitação em palavra de título, de 7 letras ou mais, ainda acha o item
const sorteio = (n) => Math.floor(Math.random() * n);
const ERROS = [
  (w, i) => w.slice(0, i) + w.slice(i + 1),
  (w, i) => w.slice(0, i) + w[i] + w.slice(i),
  (w, i) => w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2),
  (w, i) => w.slice(0, i) + 'abcdefghilmnoprstuvz'[sorteio(20)] + w.slice(i + 1),
];
const longas = [...new Set(retrato.flatMap((i) => limpo(i.t).match(/[a-z]{7,}/g) ?? []))];
let erros = 0;
let certos = 0;
for (let n = casos(1500); n > 0; n--) {
  const w = longas[sorteio(longas.length)];
  const errada = ERROS[n % 4](w, 1 + sorteio(w.length - 2));
  if (errada === w || palavras.has(errada)) continue;
  erros++;
  const alvo = retrato.filter((i) => inteira(w).test(limpo(i.t)));
  const veio = procura(errada).achados.slice(0, 10);
  if (alvo.some((i) => veio.some((a) => a.item === i))) certos++;
}
if (certos < erros * 0.95) R.falha('erros de digitação de menos corrigidos', `${certos} de ${erros}`);

// O catálogo de hoje: cada ferramenta é achada pelo título e por todos os seus termos
const hoje = json('src/data/ferramentas.json').ferramentas.map((f) => ({
  t: f.titulo,
  d: f.descricao,
  c: f.assunto,
  x: f.termos,
  u: f.slug,
  s: 'Ferramenta',
}));
const buscaHoje = criaBusca(hoje, sinonimos);
for (const f of hoje) {
  if (procura(f.t, buscaHoje).achados[0]?.item !== f) R.falha('ferramenta não vem primeiro pelo título', f.t);
  for (const termo of (f.x ?? '').split(', ').filter(Boolean))
    if (!achou(procura(termo, buscaHoje), f)) R.falha('termo não acha a ferramenta', termo, f.t);
}

// "três" vale 3, por isso fica fora da conferência acima
if (!/Três/.test(procura('regra de três').achados[0]?.item.t)) R.falha('título com a palavra não veio primeiro', 'regra de três');

// A consulta corrigida é mostrada inteira, só com a palavra errada trocada; o resto é inofensivo
for (const [q, certa] of [
  ['trigonometia', 'trigonometria'],
  ['Prova de probalidade do 2º ano', 'Prova de probabilidade do 2º ano'],
  ['100% de porsentagem', '100% de porcentagem'],
  ['% de porsentagem', '% de porcentagem'],
  ['trigonometria', ''],
])
  if (procura(q).corrigida !== certa) R.falha('consulta corrigida', q, procura(q).corrigida);
for (const q of ['', '   ', '<b>', '"', '.*+?(', '—', '%', "d'", 'constructor', '__proto__', 'a'.repeat(5000), '9'.repeat(40)])
  procura(q);

R.fim(
  `${mil(feitas)} buscas; ${((100 * certos) / erros).toFixed(1).replace('.', ',')}% de ${mil(erros)} erros de digitação corrigidos`,
);
