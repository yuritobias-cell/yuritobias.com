/* ==========================================================================
   AS QUESTÕES DE media-mediana-e-desvio: o desafio da tela e a folha para
   imprimir sorteiam daqui.

   Cada questão traz o enunciado, os itens que o aluno responde e o gabarito:
     itens: [{ id, rot, tipo: 'num', v: fração ou raiz } | { …, tipo: 'esc', op: [...], v: 'opção' }]
     figs:  conjuntos a desenhar, [{ nome, vs }]
     monta: { n, min, max, media, mediana } quando a resposta é um conjunto
   Os dados são sorteados até as contas ficarem limpas: média com no máximo uma
   casa decimal e variância inteira quando o desvio é pedido.
   ========================================================================== */
import { inteiro as sorteia, escolhe, embaralha, moeda, htmlFrac, htmlRadical } from './matematica.js';
import { MIL, XB, F, deV, medidas, paraContas, escreve, escreveRaiz, igualA, comAp, txtV, fCmp, contaMedia, contaMediana, contaModa } from './estatistica.js';

const N = (l) => l.map((v) => v * MIL);
const t = (f) => escreve(f).t;
const tv = (v) => txtV(v);
const lista = (vs) => `<span class="dados">${vs.map((v, i) => `<span>${tv(v)}${i < vs.length - 1 ? ';' : ''}</span>`).join(' ')}</span>`;
const p = (h) => `<p>${h}</p>`, mat = (h) => `<p class="mat conta">${h}</p>`;
const junto = (s) => s.replace(/ /g, '&nbsp;');                       // não quebra no fim da linha
const inteira = (f) => f.d === 1n, umaCasa = (f) => 10n % f.d === 0n;
const distintos = (vs) => new Set(vs).size;

/** Sorteia n inteiros de min a max até o conjunto servir; null se as tentativas acabarem. */
function conjunto(n, min, max, serve, vezes = 4000) {
  for (let k = 0; k < vezes; k++) {
    const vs = N(Array.from({ length: n }, () => sorteia(min, max))), m = medidas(vs);
    if (umaCasa(m.media) && serve(m)) return vs;
  }
  return null;
}
const contaVar = (m) => {
  const dp = escreveRaiz(m.desvio), va = escreve(m.variancia);
  return mat(`σ² = ${htmlFrac(t(m.quadrados), m.n)} ${igualA(va)}`) + mat(`σ = ${htmlRadical(va.t)} ${igualA(dp)}`);
};
const somaQuad = (m) => {
  const l = m.rol.map((v) => { const d = Number(BigInt(v) * m.media.d - m.media.n * 1000n) / Number(m.media.d) / MIL; const s = Math.abs(d).toLocaleString('pt-BR', { maximumFractionDigits: 2 }); return `${d < 0 ? `(−${s})` : s}²`; });
  return mat(`${l.join(' + ')} = ${t(m.quadrados)}`);
};

/* ---------- 1. calcular ---------- */
const SITUACOES = [
  { ini: (n) => `As notas de ${n} alunos em uma prova foram`, min: 2, max: 10 },
  { ini: (n) => `Uma estação mediu a temperatura máxima, em °C, de ${n} dias seguidos:`, min: 19, max: 34 },
  { ini: (n) => `${n} amigos contaram quantos livros leram no ano:`, min: 0, max: 12 },
  { ini: (n) => `As idades, em anos, de ${n} pessoas em uma oficina são`, min: 14, max: 26 },
  { ini: (n) => `Um time marcou, em ${n} jogos de basquete, estas cestas de três pontos:`, min: 2, max: 15 },
  { ini: (n) => `Uma loja anotou quantas bicicletas vendeu em ${n} semanas:`, min: 1, max: 14 },
  { ini: (n) => `Um aluno cronometrou, em minutos, ${n} idas à escola:`, min: 12, max: 28 },
];
const EXTENSO = { 4: 'quatro', 5: 'cinco', 6: 'seis', 7: 'sete', 8: 'oito', 9: 'nove' };
const maiuscula = (s) => s[0].toUpperCase() + s.slice(1);
function calcular() {
  const s = escolhe(SITUACOES), quadrada = moeda(.6);
  let n, vs = null;
  while (!vs) vs = conjunto(n = sorteia(5, 8), s.min, s.max, (m) => inteira(m.media) && inteira(m.variancia) && m.variancia.n > 0n && distintos(m.rol) >= Math.min(4, n - 1) && !!m.desvio.exata === quadrada && fCmp(m.media, m.mediana) !== 0);
  const m = paraContas(vs);
  return {
    html: p(`${maiuscula(s.ini(EXTENSO[n]))} ${lista(vs)}. Calcule a média, a mediana e o desvio-padrão.`),
    itens: [{ id: 'media', rot: 'Média', tipo: 'num', v: m.media }, { id: 'mediana', rot: 'Mediana', tipo: 'num', v: m.mediana }, { id: 'desvio', rot: 'Desvio-padrão', tipo: 'num', v: m.desvio }],
    gab: contaMedia(m, false, 2) + contaMediana(m, false, 2) + p('Some os quadrados dos desvios e divida pelo número de dados.') + somaQuad(m) + contaVar(m), dados: { vs },
  };
}

/* ---------- 2. tabela de frequências ---------- */
const TABELAS = [
  { ini: 'A tabela mostra os gols de um time em cada partida do campeonato.', x: 'Gols', f: 'Partidas', de: 0 },
  { ini: 'Em uma turma, cada aluno disse quantos irmãos tem.', x: 'Irmãos', f: 'Alunos', de: 0 },
  { ini: 'A escola contou as faltas de cada aluno de uma turma no mês.', x: 'Faltas', f: 'Alunos', de: 0 },
  { ini: 'Uma fábrica abriu várias caixas e contou as peças com defeito em cada uma.', x: 'Defeitos', f: 'Caixas', de: 0 },
  { ini: 'Uma pesquisa perguntou quantas pessoas moram em cada casa de uma rua.', x: 'Moradores', f: 'Casas', de: 1 },
  { ini: 'Uma biblioteca registrou quantos livros cada leitor levou no mês.', x: 'Livros', f: 'Leitores', de: 1 },
];
function tabela() {
  const s = escolhe(TABELAS), k = sorteia(4, 5);
  let vs, m;
  for (let i = 0; i < 4000; i++) {
    vs = N(Array.from({ length: k }, (_, j) => Array(sorteia(1, 9)).fill(s.de + j)).flat());
    m = paraContas(vs);
    if (umaCasa(m.media) && m.moda.length === 1 && m.n >= 12 && m.n <= 30 && !(m.media.d === 1n && fCmp(m.media, m.mediana) === 0)) break;
  }
  const linha = (rot, l) => `<tr><th scope="row">${rot}</th>${l.map((x) => `<td>${x}</td>`).join('')}</tr>`;
  return {
    html: p(`${s.ini} Calcule a média, a mediana e a moda.`) + `<table class="freq">${linha(s.x, m.freq.map((x) => tv(x.v)))}${linha(s.f, m.freq.map((x) => x.f))}</table>`,
    itens: [{ id: 'media', rot: 'Média', tipo: 'num', v: m.media }, { id: 'mediana', rot: 'Mediana', tipo: 'num', v: m.mediana }, { id: 'moda', rot: 'Moda', tipo: 'num', v: deV(m.moda[0]) }],
    gab: contaMedia(m, true, 2) + contaMediana(m, true, 2) + contaModa(m), dados: { vs },
  };
}

/* ---------- 3. contas com a média ---------- */
function comMedia() {
  const caso = escolhe(['falta', 'chega', 'junta']);
  if (caso === 'falta') {
    for (;;) {
      const n = sorteia(4, 6), M = sorteia(5, 8), l = Array.from({ length: n - 1 }, () => sorteia(3, 10)), x = n * M - l.reduce((a, b) => a + b, 0);
      if (x < 0 || x > 10 || x === M || distintos(l) < 2) continue;
      return {
        html: p(`A média de ${EXTENSO[n]} provas de um aluno é ${M}. As outras notas foram ${lista(N(l))}. Qual é a nota que falta?`),
        itens: [{ id: 'x', rot: 'Nota que falta', tipo: 'num', v: F(x) }],
        gab: p(`Se a média das ${EXTENSO[n]} notas é ${M}, a soma delas é ${junto(`${n} · ${M} = ${n * M}`)}.`) + mat(`${n * M} − (${l.join(' + ')}) = ${n * M} − ${n * M - x} = ${x}`), dados: { caso, n, M, l },
      };
    }
  }
  if (caso === 'chega') {
    for (;;) {
      const n = sorteia(4, 9), M = sorteia(14, 30), d = escolhe([-3, -2, -1, 1, 2, 3, 4]), x = M + d * (n + 1);
      if (x < 5 || x > 70) continue;
      return {
        html: p(`A média das idades de ${EXTENSO[n]} pessoas em uma sala é ${M} anos. Entra uma pessoa de ${x} anos. Qual passa a ser a média?`),
        itens: [{ id: 'x', rot: 'Nova média', tipo: 'num', v: F(M + d) }],
        gab: p(`A soma das idades era ${junto(`${n} · ${M} = ${n * M}`)}. Agora são ${n + 1} pessoas.`) + mat(`${XB} = ${htmlFrac(`${n * M} + ${x}`, n + 1)} = ${htmlFrac(n * M + x, n + 1)} = ${M + d}`), dados: { caso, n, M, x },
      };
    }
  }
  for (;;) {
    const a = 5 * sorteia(2, 8), b = 5 * sorteia(2, 8), ma = sorteia(4, 9), mb = sorteia(4, 9), r = F(a * ma + b * mb, a + b);
    if (a === b || ma === mb || !umaCasa(r)) continue;
    return {
      html: p(`Na mesma prova, os ${a} alunos da turma A tiveram média ${ma} e os ${b} alunos da turma B tiveram média ${mb}. Qual é a média das duas turmas juntas?`),
      itens: [{ id: 'x', rot: 'Média das duas turmas', tipo: 'num', v: r }],
      gab: p('As turmas têm tamanhos diferentes: some os pontos de todos os alunos antes de dividir.') + mat(`${XB} = ${htmlFrac(`${a} · ${ma} + ${b} · ${mb}`, `${a} + ${b}`)} = ${htmlFrac(a * ma + b * mb, a + b)} = ${t(r)}`), dados: { caso, a, b, ma, mb },
    };
  }
}

/* ---------- 4. o que muda ---------- */
const MUDA = ['aumenta', 'diminui', 'não muda'];
const ACOES = {
  maior: { diz: (k) => `o maior valor aumenta ${k} unidades`, faz: (l, k) => { const v = [...l], i = v.indexOf(Math.max(...v)); v[i] += k; return v; } },
  soma: { diz: (k) => `todos os valores aumentam ${k} unidades`, faz: (l, k) => l.map((x) => x + k) },
  dobro: { diz: () => 'todos os valores dobram', faz: (l) => l.map((x) => 2 * x) },
  media: { diz: (_, M) => `entra mais um valor, igual a ${M}`, faz: (l, _, M) => [...l, M] },
  tira: { diz: (_, __, max) => `o maior valor, ${max}, sai do conjunto`, faz: (l) => { const v = [...l]; v.splice(v.indexOf(Math.max(...v)), 1); return v; } },
};
function oQueMuda() {
  const id = escolhe(Object.keys(ACOES)), k = sorteia(2, 5), n = escolhe([5, 6, 7]);
  // Tirar o maior nem sempre junta os dados (1; 10; 10; 10; 11): esses conjuntos ficam de fora.
  const junta = (m) => id !== 'tira' || fCmp(medidas(m.rol.slice(0, -1)).variancia, m.variancia) < 0;
  let vs = null;
  while (!vs) vs = conjunto(n, 2, 12, (m) => inteira(m.media) && distintos(m.rol) >= 4 && m.freq[m.freq.length - 1].f === 1 && junta(m));
  const l = vs.map((v) => v / MIL);
  const M = Number(medidas(vs).media.n), max = Math.max(...l);
  const novo = N(ACOES[id].faz(l, k, M)), a = medidas(vs), b = medidas(novo);
  const como = (x, y) => MUDA[fCmp(y, x) > 0 ? 0 : fCmp(y, x) < 0 ? 1 : 2];
  const v = { media: como(a.media, b.media), mediana: como(a.mediana, b.mediana), desvio: como(a.variancia, b.variancia) };
  const POR = {
    maior: 'Só um valor se afastou dos outros: a soma cresce, mas o centro da lista ordenada é o mesmo.',
    soma: 'O conjunto inteiro anda junto: o centro muda de lugar, e as distâncias até a média ficam iguais.',
    dobro: 'Tudo dobra, inclusive as distâncias até a média: média, mediana e desvio ficam multiplicados por 2.',
    media: 'Um valor igual à média não a desloca e está a distância zero dela, o que reduz o desvio.',
    tira: 'O valor que saiu estava acima da média: sem ele, a média cai, e os dados que ficam estão mais juntos.',
  };
  const linha = (rot, x, y) => `<tr><th scope="row">${rot}</th><td>${x}</td><td>${y}</td></tr>`;
  return {
    html: p(`No conjunto ${lista(vs)}, ${ACOES[id].diz(k, M, max)}. O que acontece com a média, com a mediana e com o desvio-padrão?`),
    itens: [['media', 'Média'], ['mediana', 'Mediana'], ['desvio', 'Desvio-padrão']].map(([i, rot]) => ({ id: i, rot, tipo: 'esc', op: MUDA, v: v[i] })),
    gab: p(POR[id]) + `<table class="freq"><tr><td></td><th scope="col">antes</th><th scope="col">depois</th></tr>${linha('Média', comAp(escreve(a.media)), comAp(escreve(b.media)))}${linha('Mediana', t(a.mediana), t(b.mediana))}${linha('Desvio-padrão', comAp(escreveRaiz(a.desvio)), comAp(escreveRaiz(b.desvio)))}</table>`,
    dados: { vs, id, k },
  };
}

/* ---------- 5. comparar pelo gráfico ---------- */
const DUPLAS = [
  { ini: 'Os gráficos mostram os pontos de Caio e de Lia nas mesmas partidas.', a: 'Caio', b: 'Lia', min: 1, max: 10 },
  { ini: 'Os gráficos mostram os minutos de atraso de dois trens em vários dias.', a: 'Trem 1', b: 'Trem 2', min: 0, max: 12 },
  { ini: 'Os gráficos mostram as notas de duas turmas pequenas na mesma prova.', a: 'Turma A', b: 'Turma B', min: 1, max: 10 },
  { ini: 'Os gráficos mostram quantos pacotes duas máquinas embalaram por minuto.', a: 'Máquina 1', b: 'Máquina 2', min: 4, max: 16 },
];
function comparar() {
  const s = escolhe(DUPLAS), n = sorteia(6, 9), iguais = moeda(.55);
  let a = null, b = null, ma;
  // Só entra em jogo diferença que dá para ver no desenho.
  const folga = (x, y) => Math.abs(Number(x.n) / Number(x.d) - Number(y.n) / Number(y.d));
  while (!b) {
    a = conjunto(n, s.min, s.max, (m) => inteira(m.media) && distintos(m.rol) >= 4); if (!a) continue;
    ma = medidas(a);
    b = conjunto(n, s.min, s.max, (m) => inteira(m.media) && distintos(m.rol) >= 3 && (iguais ? fCmp(m.media, ma.media) === 0 : folga(m.media, ma.media) >= 2) && Math.abs(m.desvio.v - ma.desvio.v) >= 1);
  }
  const mb = medidas(b);
  const c = fCmp(ma.media, mb.media), d = fCmp(ma.variancia, mb.variancia);
  const op = [s.a, s.b, 'iguais'], quem = (x) => (x === 0 ? op[2] : x > 0 ? s.a : s.b);
  const linha = (nome, m) => `<tr><th scope="row">${nome}</th><td>${comAp(escreve(m.media))}</td><td>${comAp(escreveRaiz(m.desvio))}</td></tr>`;
  return {
    html: p(`${s.ini} Compare as médias e os desvios-padrão.`), figs: [{ nome: s.a, vs: a }, { nome: s.b, vs: b }],
    itens: [{ id: 'media', rot: 'Maior média', tipo: 'esc', op, v: quem(c) }, { id: 'desvio', rot: 'Maior desvio-padrão', tipo: 'esc', op, v: quem(d) }],
    gab: p('A média é o ponto de equilíbrio do gráfico. O desvio é maior onde os pontos ficam mais longe dela.') + `<table class="freq"><tr><td></td><th scope="col">média</th><th scope="col">desvio</th></tr>${linha(s.a, ma)}${linha(s.b, mb)}</table>`,
    dados: { a, b },
  };
}

/* ---------- 6. montar um conjunto ---------- */
function montar() {
  for (;;) {
    const n = escolhe([5, 5, 7]), vs = conjunto(n, 0, 10, (m) => inteira(m.media) && fCmp(m.media, m.mediana) !== 0 && distintos(m.rol) >= 4);
    if (!vs) continue;
    const m = medidas(vs), M = Number(m.media.n), Md = Number(m.mediana.n);
    return {
      html: p(`Monte um conjunto de ${EXTENSO[n]} números inteiros, de 0 a 10, com média&nbsp;${M} e mediana&nbsp;${Md}.`), itens: [],
      monta: { n, min: 0, max: 10, media: M, mediana: Md, exemplo: m.rol },
      gab: p(`A soma precisa ser ${junto(`${n} · ${M} = ${n * M}`)}, e o ${m.c1 + 1}º número em ordem crescente precisa ser ${Md}. Há várias respostas. Uma delas: ${lista(m.rol)}.`), dados: { n, M, Md, rol: m.rol },
    };
  }
}
/** Confere o conjunto que o aluno montou. */
export function confereMonta(q, vs) {
  const { n, min, max, media, mediana } = q.monta, m = medidas(vs);
  if (!m) return { certo: false, media: false, mediana: false, tamanho: false };
  const r = { tamanho: m.n === n && m.min >= min * MIL && m.max <= max * MIL && vs.every((v) => v % MIL === 0), media: fCmp(m.media, F(media)) === 0, mediana: fCmp(m.mediana, F(mediana)) === 0 };
  return { ...r, certo: r.tamanho && r.media && r.mediana };
}

/* ---------- 7. verdadeiro ou falso ---------- */
export const FRASES = [
  { id: 'entre', v: true, f: 'A média nunca é maior que o maior valor do conjunto.', por: 'A média equilibra os valores: fica sempre entre o menor e o maior.' },
  { id: 'metade', v: false, f: 'Metade dos valores é sempre maior que a média.', por: 'Isso é parecido com o papel da mediana. Em 1; 1; 1; 9 a média é 3, e só um valor passa dela.' },
  { id: 'zero', v: true, f: 'Se o desvio-padrão é zero, todos os valores são iguais.', por: 'Desvio zero quer dizer que nenhum valor se afasta da média.' },
  { id: 'membro', v: false, f: 'A mediana é sempre um dos valores do conjunto.', por: 'Com quantidade par de dados, ela é a média dos dois centrais: em 2; 4 a mediana é 3.' },
  { id: 'somar', v: false, f: 'Somar 3 a todos os valores aumenta o desvio-padrão em 3.', por: 'A média também sobe 3, e as distâncias até ela não mudam: o desvio fica igual.' },
  { id: 'dobrar', v: true, f: 'Dobrar todos os valores dobra o desvio-padrão.', por: 'As distâncias até a média também dobram.' },
  { id: 'desvios', v: true, f: 'A soma das diferenças entre cada valor e a média é zero.', por: 'O que falta aos valores abaixo da média é o que sobra aos que estão acima.' },
  { id: 'mesmamedia', v: false, f: 'Dois conjuntos com a mesma média têm o mesmo desvio-padrão.', por: 'Os conjuntos 5; 5; 5 e 0; 5; 10 têm média 5, mas só o segundo varia.' },
  { id: 'maior', v: true, f: 'Em um conjunto com cinco valores, aumentar só o maior deles não muda a mediana.', por: 'A mediana é o 3º valor da lista em ordem, e ele continua no lugar.' },
  { id: 'negativo', v: false, f: 'O desvio-padrão pode ser negativo.', por: 'Ele é a raiz quadrada de uma média de quadrados: é zero ou positivo.' },
  { id: 'extremo', v: true, f: 'Um valor muito distante dos outros costuma mexer mais com a média do que com a mediana.', por: 'A média usa o tamanho de cada valor; a mediana usa só a posição.' },
  { id: 'mediadasmedias', v: false, f: 'A média de duas turmas juntas é sempre a média das duas médias.', por: 'Só vale se as turmas têm o mesmo tamanho. Senão, a turma maior pesa mais.' },
];
function vf() {
  let l; do l = embaralha(FRASES).slice(0, 4); while (new Set(l.map((x) => x.v)).size < 2);
  return {
    html: p('Diga se cada frase é verdadeira ou falsa.'),
    itens: l.map((x) => ({ id: x.id, rot: x.f, tipo: 'esc', op: ['verdadeira', 'falsa'], v: x.v ? 'verdadeira' : 'falsa' })),
    gab: `<ul>${l.map((x) => `<li><b>${x.v ? 'Verdadeira' : 'Falsa'}.</b> ${x.por}</li>`).join('')}</ul>`, dados: {},
  };
}

export const TIPOS = {
  calcular: { nome: 'Calcular as três medidas', faz: calcular },
  tabela: { nome: 'Tabela de frequências', faz: tabela },
  media: { nome: 'Contas com a média', faz: comMedia },
  muda: { nome: 'O que muda', faz: oQueMuda },
  comparar: { nome: 'Comparar gráficos', faz: comparar },
  montar: { nome: 'Montar um conjunto', faz: montar },
  vf: { nome: 'Verdadeiro ou falso', faz: vf },
};
export const questao = (tipo) => ({ tipo, ...TIPOS[tipo].faz() });
/** Lista com os tipos marcados, revezados para nenhum sumir e sem repetir enunciado. */
export function listaDe(tipos, qtd) {
  const saida = [], vistos = new Set();
  for (let i = 0; i < qtd; i++) {
    let q; for (let k = 0; k < 40; k++) { q = questao(tipos[i % tipos.length]); if (!vistos.has(q.html + JSON.stringify(q.itens.map((x) => x.rot)))) break; }
    vistos.add(q.html + JSON.stringify(q.itens.map((x) => x.rot))); saida.push(q);
  }
  return saida;
}

/* ---------- conferir a resposta digitada ----------
   Aceita 7,5 · 7.5 · 15/2 · √8 · 2√2. Quando a resposta é irracional ou dízima,
   vale o arredondamento com uma casa ou mais. */
export function leResposta(txt) {
  const s = String(txt).replace(/\s/g, '').replace(/−/g, '-').replace('.', ',');
  let m;
  if ((m = s.match(/^(-?\d+(?:,\d+)?)$/))) return { v: Number(s.replace(',', '.')), casas: (s.split(',')[1] ?? '').length };
  if ((m = s.match(/^(-?\d+)\/(\d+)$/)) && +m[2]) return { v: m[1] / m[2], casas: 9 };
  if ((m = s.match(/^(\d*)√\(?(\d+(?:,\d+)?)\)?$/))) return { v: (m[1] === '' ? 1 : +m[1]) * Math.sqrt(Number(m[2].replace(',', '.'))), casas: 9 };
  return null;
}
export function confereItem(it, r) {
  if (it.tipo === 'esc') return r === it.v;
  const x = leResposta(r); if (!x) return false;
  const exata = it.v.q ? it.v.exata : it.v, v = it.v.q ? it.v.v : Number(it.v.n) / Number(it.v.d);
  if (Math.abs(x.v - v) < 1e-7) return true;
  const redonda = exata && 1000n % exata.d === 0n;                 // resposta que se escreve inteira em decimal
  return !redonda && x.casas >= 1 && Math.abs(x.v - v) <= .5 * 10 ** -x.casas + 1e-9;
}
export const respostaDe = (it) => (it.tipo === 'esc' ? junto(it.v) : it.v.q ? (it.v.exata ? escreve(it.v.exata).t : `${htmlRadical(escreve(it.v.q).t)} ≈ ${escreveRaiz(it.v).t}`) : comAp(escreve(it.v)));
