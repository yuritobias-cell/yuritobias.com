/* ==========================================================================
   AS CONTAS DE media-mediana-e-desvio, sem DOM.

   Um conjunto é uma lista de inteiros em MILÉSIMOS (7,5 é 7500), na ordem em
   que foi digitado. Média, mediana e variância são frações exatas de BigInt:
   nada é arredondado antes da hora de escrever, e escreve() avisa quando
   arredondou — é daí que sai o "≈" da tela e da folha.
   ========================================================================== */
import { htmlFrac, htmlRadical, MENOS } from './matematica.js';
import { F, fSoma, fSub, fMul, fAbs, fCmp, fIgual, fVal, raiz } from './fracoes.js';
export { F, fSoma, fSub, fMul, fAbs, fCmp, fIgual, fVal, raiz };

export const MIL = 1000;
export const MAX_N = 300;                 // valores por conjunto
export const MAX_V = 1e6;                 // maior valor aceito, em módulo

export const deV = (v) => F(v, MIL);

/* ---------- escrever números ---------- */
const milhar = (s) => s.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
/** Fração em decimal. Sai exata quando cabe em `exatas` casas; senão, arredondada em `casas`. */
export function escreve(f, casas = 2, exatas = 3) {
  let c = -1;
  for (let k = 0, p = 1n; k <= Math.max(exatas, casas); k++, p *= 10n) if (p % f.d === 0n) { c = k; break; }
  const ap = c < 0, k = ap ? casas : c, p = 10n ** BigInt(k);
  const neg = f.n < 0n, m = neg ? -f.n : f.n;
  const r = (2n * m * p + f.d) / (2n * f.d);                       // meio para cima
  const s = r.toString().padStart(k + 1, '0'), i = s.slice(0, s.length - k), d = k ? `,${s.slice(-k)}` : '';
  return { t: `${neg && r ? MENOS : ''}${milhar(i)}${d}`, ap };
}
/** A raiz, com as mesmas regras. */
export function escreveRaiz(r, casas = 2, exatas = 3) {
  if (r.exata) return escreve(r.exata, casas, exatas);
  return { t: r.v.toLocaleString('pt-BR', { minimumFractionDigits: casas, maximumFractionDigits: casas }), ap: true };
}
export const comAp = (e) => (e.ap ? `≈ ${e.t}` : e.t);
export const igualA = (e) => (e.ap ? `≈ ${e.t}` : `= ${e.t}`);
/** Um dado em texto. Com `k`, completa as casas: em 1,60 e 1,75 o zero fica. */
export function txtV(v, k = 0) {
  const t = escreve(deV(v)).t;
  if (!k) return t;
  const [i, d = ''] = t.split(',');
  return `${i},${d.padEnd(k, '0')}`;
}
/** Quantas casas decimais os dados têm (0 a 3). */
export const casasDe = (vs) => vs.reduce((c, v) => Math.max(c, v % 1000 === 0 ? 0 : v % 100 === 0 ? 1 : v % 10 === 0 ? 2 : 3), 0);
/** Casas a completar nos dados: só quando algum tem duas ou mais (alturas, preços). */
export const zeros = (vs) => { const c = casasDe(vs); return c >= 2 ? c : 0; };
/** Casas para arredondar: uma a mais que os dados, e nunca menos de duas. */
export const casasPara = (vs) => Math.max(2, casasDe(vs) + 1);

/** Casas para os quadrados e a variância: três algarismos que contam, sem exagero nos números grandes. */
export function casasQuad(m, casas) {
  const v = fVal(m.quadrados) / m.n;
  return v ? Math.max(2, Math.min(casas + casasDe(m.rol), 2 - Math.floor(Math.log10(v)))) : 2;
}

/* ---------- ler o que foi digitado ----------
   Aceita espaço, linha, tabulação, ponto e vírgula e "vírgula + espaço" entre os
   números; "7x3" (ou 7×3, 7*3) é o valor 7 três vezes. A vírgula é decimal. O
   ponto é de milhar em 1.500, a não ser que outro número do texto mostre que ali
   ele é decimal (1.62). */
export function leDados(texto) {
  const limpo = String(texto ?? '').replace(/[−–]/g, '-').replace(/R\$\s*/gi, '').replace(/(\d)\s*%/g, '$1')
    .replace(/(\d)\s*[x×*]\s*(?=\d)/gi, '$1x').replace(/,(?=\s|$)/g, ' ').replace(/[;|/\s]+/g, ' ').trim();
  const pedacos = limpo ? limpo.split(' ').flatMap((t) => ((t.match(/,/g) ?? []).length > 1 ? t.split(',').filter(Boolean) : [t])) : [];
  const numeros = pedacos.map((t) => t.split(/x/i)[0]);
  const ponto = numeros.some((t) => /^-?\d*\.\d+$/.test(t) && !/^-?[1-9]\d{0,2}(\.\d{3})+$/.test(t)) && !numeros.some((t) => t.includes(','));
  const vs = [], fora = [];
  let arredondou = false, cortou = false, tabela = false;
  for (const t of pedacos) {
    const m = t.match(/^(-?[\d.,]+)(?:x(\d+))?$/i), v = m && um(m[1], ponto), f = m?.[2] === undefined ? 1 : Number(m[2]);
    if (!v || Math.abs(v.v) > MAX_V * MIL) { fora.push(t); continue; }
    if (m[2] !== undefined) tabela = true;
    arredondou ||= v.ap;
    for (let i = 0; i < f; i++) { if (vs.length >= MAX_N) { cortou = true; break; } vs.push(v.v); }
  }
  return { vs, fora, arredondou, cortou, tabela };
}
function um(t, ponto) {
  let s = t;
  if (ponto) { if (!/^-?\d*\.?\d+$/.test(s)) return null; }
  else if (/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(s)) s = s.replace(/\./g, '').replace(',', '.');
  else if (/^-?\d*,?\d+$/.test(s)) s = s.replace(',', '.');
  else return null;
  const v = Math.round(Number(s) * MIL);
  return Number.isFinite(v) ? { v: v + 0 || 0, ap: (s.split('.')[1] ?? '').replace(/0+$/, '').length > 3 } : null;
}
/** Tabela de frequências: [{ v, f, ate }], do menor para o maior; `ate` é a acumulada. */
export function frequencias(vs) {
  const m = new Map();
  for (const v of [...vs].sort((a, b) => a - b)) m.set(v, (m.get(v) ?? 0) + 1);
  let ate = 0;
  return [...m].map(([v, f]) => ({ v, f, ate: (ate += f) }));
}
/** O conjunto de volta em texto. Com `tabela`, junta os repetidos: "7x3 8x2". */
export const escreveDados = (vs, tabela = false) => {
  const n = (v) => (v / MIL).toLocaleString('pt-BR', { maximumFractionDigits: 3, useGrouping: false });
  return tabela ? frequencias(vs).map(({ v, f }) => `${n(v)}x${f}`).join('  ') : vs.map(n).join('  ');
};
/* No link: ponto decimal, "_" entre os valores e "x" nas repetições seguidas. */
export const paraLink = (vs) => {
  const s = [];
  for (const v of vs) { const u = s[s.length - 1]; if (u?.v === v) u.f++; else s.push({ v, f: 1 }); }
  return s.map(({ v, f }) => `${v / MIL}${f > 1 ? `x${f}` : ''}`).join('_');
};
export function doLink(t) {
  const vs = [];
  for (const p of String(t ?? '').split('_')) {
    const m = p.match(/^(-?\d{1,7}(?:\.\d{1,3})?)(?:x(\d{1,3}))?$/);
    const v = m && Math.round(Number(m[1]) * MIL);
    if (!m || Math.abs(v) > MAX_V * MIL) continue;
    for (let i = 0; i < Number(m[2] ?? 1) && vs.length < MAX_N; i++) vs.push(v + 0 || 0);
  }
  return vs;
}

/* ---------- as medidas ----------
   `amostra` troca o divisor da variância de n para n − 1. */
export function medidas(vs, amostra = false) {
  const n = vs.length;
  if (!n) return null;
  const rol = [...vs].sort((a, b) => a - b), N = BigInt(n);
  let S = 0n, Q = 0n;
  for (const v of vs) { const b = BigInt(v); S += b; Q += b * b; }
  const media = F(S, N * 1000n), quadrados = F(N * Q - S * S, N * 1000000n);
  const div = amostra ? n - 1 : n;
  const variancia = div > 0 ? F(quadrados.n, quadrados.d * BigInt(div)) : null;
  const freq = frequencias(vs), topo = Math.max(...freq.map((x) => x.f));
  const semModa = freq.length > 1 && freq.every((x) => x.f === topo);
  let D = F(0);
  for (const { v, f } of freq) D = fSoma(D, fMul(F(f), fAbs(fSub(deV(v), media))));
  const c1 = Math.floor((n - 1) / 2), c2 = Math.floor(n / 2);      // posições centrais do rol, a partir de 0
  return {
    n, rol, freq, soma: F(S, 1000n), media, c1, c2, mediana: F(rol[c1] + rol[c2], 2 * MIL),
    moda: semModa ? [] : freq.filter((x) => x.f === topo).map((x) => x.v),
    min: rol[0], max: rol[n - 1], amplitude: rol[n - 1] - rol[0],
    quadrados, div, variancia, desvio: variancia && raiz(variancia), dm: F(D.n, D.d * N),
  };
}
/** Quantos valores ficam a até um desvio da média (as pontas contam). */
export function dentroDaFaixa(m) {
  if (!m.desvio) return null;
  return m.rol.filter((v) => { const d = fSub(deV(v), m.media); return fCmp(fMul(d, d), m.variancia) <= 0; }).length;
}

/* ---------- as contas, linha por linha ---------- */
export const XB = '<i class="xb">x</i>';
const parN = (t) => (t.startsWith(MENOS) ? `(${t})` : t);
const lista = (l, sep = '; ') => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(sep)} e ${l[l.length - 1]}`);
const mat = (h) => `<p class="mat conta">${h}</p>`;
const p = (h) => `<p>${h}</p>`;

export function contaMedia(m, tabela, casas) {
  const e = escreve(m.media, casas), S = escreve(m.soma).t, z = zeros(m.rol);
  const total = `${htmlFrac(S, m.n)} ${igualA(e)}`;
  if (tabela && m.freq.length <= 8) {
    const cima = m.freq.map(({ v, f }) => `${parN(txtV(v, z))} · ${f}`).join(' + ');
    return mat(`${XB} = ${htmlFrac(cima, m.freq.map((x) => x.f).join(' + '))} = ${total}`);
  }
  if (!tabela && m.n <= 12) return mat(`${XB} = ${htmlFrac(m.vs.map((v) => parN(txtV(v, z))).join(' + '), m.n)} = ${total}`);
  return p(tabela ? 'Multiplique cada valor pela frequência, some tudo e divida pelo total de dados.' : `Some os ${m.n} valores e divida por ${m.n}.`) + mat(`${XB} = ${total}`);
}
export function contaMediana(m, tabela, casas) {
  const { n, c1, c2, rol } = m, md = escreve(m.mediana, casas).t, w = (v) => txtV(v, zeros(rol));
  const pos = n % 2 ? `São ${n} valores, quantidade ímpar: a mediana é o ${c1 + 1}º.` : `São ${n} valores, quantidade par: a mediana é a média entre o ${c1 + 1}º e o ${c2 + 1}º.`;
  const conta = n % 2 ? mat(`Md = ${md}`) : mat(`Md = ${htmlFrac(`${parN(w(rol[c1]))} + ${parN(w(rol[c2]))}`, 2)} = ${md}`);
  if (n === 1) return p('Há um valor só, e ele é a mediana.') + mat(`Md = ${md}`);
  if (tabela) {
    const onde = (c) => m.freq.find((x) => c < x.ate).v, a = onde(c1), b = onde(c2);
    const acum = `Frequências acumuladas, do menor valor para o maior: ${lista(m.freq.map((x) => String(x.ate)), ', ')}.`;
    const quem = n % 2 ? `O ${c1 + 1}º vale&nbsp;${w(a)}.` : a === b ? `O ${c1 + 1}º e o ${c2 + 1}º valem&nbsp;${w(a)}.` : `O ${c1 + 1}º vale ${w(a)} e o ${c2 + 1}º vale ${w(b)}.`;
    return p(pos) + p(`${acum} ${quem}`) + conta;
  }
  const rolH = rol.map((v, i) => (i === c1 || i === c2 ? `<b class="centro">${w(v)}</b>` : `<span>${w(v)}</span>`)).join(' ');
  return p('Ponha os valores em ordem crescente.') + `<p class="rol">${rolH}</p>` + p(pos) + conta;
}
export function contaModa(m) {
  const w = (v) => txtV(v, zeros(m.rol));
  if (m.freq.length === 1) return p(`Só aparece o valor ${w(m.moda[0])}.`);
  if (!m.moda.length) return p(m.freq[0].f === 1 ? 'Nenhum valor se repete: não há moda.' : 'Todos os valores aparecem a mesma quantidade de vezes: não há moda.');
  const f = m.freq.find((x) => x.v === m.moda[0]).f;
  return p(m.moda.length === 1 ? `O valor que mais aparece é ${w(m.moda[0])} (${f} vezes).` : `${lista(m.moda.map(w))} aparecem ${f} vezes cada: há ${m.moda.length} modas.`);
}
/** As linhas da tabela dos desvios, em texto; `colunas` diz o que vai no cabeçalho. */
export function linhasDesvio(m, tabela, casas, comDm = false) {
  const cq = casasQuad(m, casas), base = tabela ? m.freq : m.rol.map((v) => ({ v, f: 1 }));
  let ap = false;
  const w = (f, c = casas, ex = 3) => { const e = escreve(f, c, ex); ap ||= e.ap; return comAp(e); };
  const linhas = base.map(({ v, f }) => {
    const d = fSub(deV(v), m.media), q = fMul(d, d);
    return [txtV(v, zeros(m.rol)), ...(tabela ? [String(f)] : []), w(d), ...(comDm ? [w(fMul(F(f), fAbs(d)))] : []), w(q, cq, 4), ...(tabela ? [w(fMul(F(f), q), cq, 4)] : [])];
  });
  const N = BigInt(m.n), soma = ['Soma', ...(tabela ? [String(m.n)] : []), tabela ? '' : '0', ...(comDm ? [w(F(m.dm.n * N, m.dm.d))] : []), ...(tabela ? [''] : []), w(m.quadrados, cq, 4)];
  const colunas = [`<i>x</i>`, ...(tabela ? ['<i>f</i>'] : []), `<i>x</i> − ${XB}`, ...(comDm ? [tabela ? `<i>f</i> · |<i>x</i> − ${XB}|` : `|<i>x</i> − ${XB}|`] : []), `(<i>x</i> − ${XB})²`, ...(tabela ? [`<i>f</i> · (<i>x</i> − ${XB})²`] : [])];
  return { colunas, linhas, soma, ap };
}
export function contaDesvio(m, casas) {
  if (!m.variancia) return p('Com um valor só, a divisão seria por 1 − 1 = 0: não há desvio-padrão de amostra.');
  const cq = casasQuad(m, casas), va = escreve(m.variancia, cq, 4), s = m.div === m.n ? 'σ' : 's';
  const Q = escreve(m.quadrados, cq, 4), dp = escreveRaiz(m.desvio, casas);
  return mat(`${s}² = ${htmlFrac((Q.ap ? '≈ ' : '') + Q.t, m.div === m.n ? m.n : `${m.n} − 1`)} ${igualA(va)}`) + mat(`${s} = ${htmlRadical(va.t)} ${igualA(dp)}`);
}
export const contaDm = (m, casas) => {
  const S = escreve(F(m.dm.n * BigInt(m.n), m.dm.d), casas);
  return mat(`DM = ${htmlFrac((S.ap ? '≈ ' : '') + S.t, m.n)} ${igualA(escreve(m.dm, casas))}`);
};
/** Tudo de que os passos precisam: as medidas mais os valores na ordem digitada. */
export const paraContas = (vs, amostra = false) => ({ ...medidas(vs, amostra), vs });

/* ---------- exemplos (dados inventados) ---------- */
export const EXEMPLOS = [
  { id: 'notas', nome: 'Notas', d: '4 9 6 8 10 4 8 6 8', nota: 'Notas de nove alunos em uma prova.' },
  { id: 'salarios', nome: 'Um salário muito alto', d: '1800 2000 2000 2200 2400 2600 15000', nota: 'Salários, em reais, de uma empresa pequena. Arraste o maior e veja quem se mexe.' },
  { id: 'gols', nome: 'Gols (com frequências)', d: '0x4 1x7 2x5 3x3 4x1', nota: 'Gols de um time em 20 partidas: 0x4 quer dizer que ele ficou sem marcar em 4 delas.' },
  { id: 'onibus', nome: 'Dois grupos', d: '11 28 12 29 12 27 13 28', nota: 'Tempo, em minutos, até a escola: quem vai de bicicleta e quem vai de ônibus. Ninguém leva o tempo médio.' },
  { id: 'alturas', nome: 'Alturas', d: '1,71 1,60 1,77 1,66 1,75 1,62 1,77 1,68 1,74', nota: 'Alturas, em metros, de um time.' },
  { id: 'iguais', nome: 'Tudo igual', d: '6 6 6 6 6', nota: 'Sem variação, o desvio-padrão é zero.' },
];
export const PARES = [
  { id: 'atletas', nome: 'Mesma média, desvios diferentes', na: 'Ana', nb: 'Bia', a: '6 4 7 6 5 7 6 7', b: '10 3 7 1 6 10 4 7', nota: 'Pontos de duas jogadoras em oito partidas.' },
  { id: 'linhas', nome: 'Duas linhas de ônibus', na: 'Linha azul', nb: 'Linha verde', a: '20 19 22 18 21 20', b: '20 10 26 14 30 20', nota: 'Minutos de espera em seis dias. Em qual delas dá para confiar?' },
  { id: 'soma', nome: 'Todos ganham 2 pontos', na: 'Antes', nb: 'Depois', a: '4 5 6 7 8', b: '6 7 8 9 10', nota: 'O professor somou 2 pontos à nota de cada aluno.' },
  { id: 'dobro', nome: 'Tudo em dobro', na: 'Receita', nb: 'Dobro', a: '1 2 3 4 5', b: '2 4 6 8 10', nota: 'Cada valor foi multiplicado por 2.' },
];

/** A comparação de dois conjuntos em palavras: quem tem média e desvio maiores. */
export function compara(a, b, na, nb) {
  const m = fCmp(a.media, b.media), media = m ? `Maior média: ${m > 0 ? na : nb}.` : 'As médias são iguais.';
  if (!a.variancia || !b.variancia) return media;
  const d = fCmp(a.variancia, b.variancia);
  if (!d) return `${media} Os desvios-padrão ${m ? '' : 'também '}são iguais: os dois conjuntos variam na mesma medida.`;
  return `${media} Maior desvio-padrão: ${d > 0 ? na : nb}. Os valores de ${d > 0 ? nb : na} são mais regulares, ficam mais perto da própria média.`;
}
