/* Testador de senhas: a fila de senhas possíveis, a busca por força bruta, os tempos por extenso e o link.
   Nada aqui toca na página: quem desenha é testador-senhas.astro.

   A fila vai de 0000 a 9999 (ou zzzz, ou ZZZZ), na ordem dos símbolos de cada conjunto, e a 1ª senha é a nº 1.
   A busca é função do tempo: em `t` segundos foram testadas velocidade × t senhas. Por isso ela dá o mesmo
   resultado em um aparelho rápido, em um lento ou com a aba escondida. */

const D = '0123456789', MIN = 'abcdefghijklmnopqrstuvwxyz';
/** @type {Record<number, { simbolos: string, nome: string, curto: string }>} */
export const CONJUNTOS = {
  10: { simbolos: D, nome: 'Apenas dígitos', curto: 'só dígitos' },
  36: { simbolos: D + MIN, nome: 'Dígitos e letras minúsculas', curto: 'dígitos e minúsculas' },
  62: { simbolos: D + MIN + MIN.toUpperCase(), nome: 'Dígitos, minúsculas e maiúsculas', curto: 'dígitos, minúsculas e maiúsculas' },
};
export const TAMANHOS = [2, 3, 4];
export const VELOCIDADES = [5, 50, 500, 5000, 50000];
export const LIMITE = [10, 600];
export const CENARIOS = [
  { id: 'online', nome: 'Ataque online', obs: 'o site limita as tentativas', vel: 10, escrita: '10' },
  { id: 'cpu', nome: 'CPU moderna', obs: 'com o arquivo de senhas em mãos', vel: 1e6, escrita: '10⁶' },
  { id: 'gpu', nome: 'GPU dedicada', obs: 'com o arquivo em mãos; ex.: RTX 4090', vel: 1e10, escrita: '10¹⁰' },
];
/** Tamanhos da tabela "E com mais caracteres?". Vão além do que a simulação aceita. */
export const MAIORES = [4, 6, 8, 10, 12];

export const novo = () => ({ conj: 10, tam: 4, vel: 50, limite: 30 });
export const n = (v) => v.toLocaleString('pt-BR');

/* ---------- a fila ---------- */
export const total = (conj, tam) => conj ** tam;
/** O primeiro caractere que não é do conjunto, ou '' se todos forem. */
export const estranho = (senha, conj) => [...senha].find((c) => !CONJUNTOS[conj].simbolos.includes(c)) ?? '';
/** Número da senha na fila, a partir de 1. */
export const posicao = (senha, conj) => [...senha].reduce((p, c) => p * conj + CONJUNTOS[conj].simbolos.indexOf(c), 0) + 1;
/** A senha que ocupa um lugar da fila. */
export function naPosicao(p, conj, tam) {
  let s = '';
  for (let r = p - 1, i = 0; i < tam; i++, r = Math.floor(r / conj)) s = CONJUNTOS[conj].simbolos[r % conj] + s;
  return s;
}
/** Todas as senhas da fila têm a mesma chance: em média, a sorteada fica na metade. */
export const sorteia = (conj, tam, acaso = Math.random) => naPosicao(1 + Math.floor(acaso() * total(conj, tam)), conj, tam);

/* ---------- por extenso ---------- */
export function pct(parte, todo) {
  const v = (parte / todo) * 100;
  return v < 0.01 ? 'menos de 0,01%' : `${v.toLocaleString('pt-BR', { maximumFractionDigits: 2 })}%`;
}
const ANO = 365 * 86400;
const UNIDADES = [
  [1, 'segundo', 'segundos'], [60, 'minuto', 'minutos'], [3600, 'hora', 'horas'], [86400, 'dia', 'dias'], [ANO, 'ano', 'anos'],
  [ANO * 1e3, 'mil anos', 'mil anos'], [ANO * 1e6, 'milhão de anos', 'milhões de anos'], [ANO * 1e9, 'bilhão de anos', 'bilhões de anos'],
  [ANO * 1e12, 'trilhão de anos', 'trilhões de anos'],
];
/** Duração na maior unidade que dá pelo menos 1. Leva ≈ quando foi arredondada; o plural começa no 2. */
export function duracao(s) {
  if (s < 0.001) return 'menos de 0,001 s';
  if (s < 1) return 'menos de 1 segundo';
  let i = UNIDADES.findLastIndex(([u]) => s >= u), v;
  const arredonda = () => { const x = s / UNIDADES[i][0]; v = x < 10 ? Math.round(x * 10) / 10 : Math.round(x); };
  arredonda();
  if (UNIDADES[i + 1] && v * UNIDADES[i][0] >= UNIDADES[i + 1][0]) { i++; arredonda(); }      // 59,97 minutos é 1 hora, não 60 minutos
  const exato = Math.abs(v * UNIDADES[i][0] - s) < 1e-9 * s;
  return `${exato ? '' : '≈ '}${n(v)} ${UNIDADES[i][v < 2 ? 1 : 2]}`;
}
/** Tempo do relógio da simulação: 45 s, 1 min 30 s. */
export function relogio(s) {
  const t = Math.ceil(s - 1e-9), m = Math.floor(t / 60);
  return [m && `${m} min`, (t % 60 || !m) && `${t % 60} s`].filter(Boolean).join(' ');
}
/** Duração de uma busca: 1,48 s, 147,9 s. */
export const seg = (s) => (s > 0 && s < 0.01 ? 'menos de 0,01 s' : `${s.toLocaleString('pt-BR', { maximumFractionDigits: s < 10 ? 2 : 1 })} s`);

/** 10 × 10 × 10 × 10 = 10⁴ = 10.000 */
export const conta = (conj, tam) => `${Array(tam).fill(conj).join(' × ')} = ${conj}<sup>${tam}</sup> = ${n(total(conj, tam))}`;

/* ---------- a busca ---------- */
/** Tudo o que a busca precisa, fixado na hora em que ela começa. */
export function busca(e, senha) {
  const alvo = posicao(senha, e.conj), cabem = e.vel * e.limite;
  return { senha, conj: e.conj, tam: senha.length, vel: e.vel, limite: e.limite, total: total(e.conj, senha.length), alvo, cabem, da: alvo <= cabem };
}
/** Como está a busca depois de `t` segundos. */
export function passo(b, t) {
  const feitas = Math.min(Math.floor(b.vel * Math.max(0, t) + 1e-6), b.alvo, b.cabem), achou = feitas >= b.alvo;
  return { feitas, achou, acabou: achou || t >= b.limite, atual: naPosicao(Math.max(1, feitas), b.conj, b.tam), resta: Math.max(0, b.limite - t) };
}
/** O fim da busca. `feitas` menor que o alvo quer dizer que a senha não foi testada: o texto não pode dizer que achou. */
export function fim(b, feitas, parou = false) {
  if (feitas >= b.alvo) return { tipo: 'found', titulo: 'Senha encontrada!', texto: `“${b.senha}” foi a tentativa nº ${n(b.alvo)} de ${n(b.total)} possíveis (${pct(b.alvo, b.total)} da fila), em ${seg(b.alvo / b.vel)}.` };
  const falta = b.alvo - feitas;
  return {
    tipo: 'capped', titulo: parou ? 'Busca interrompida' : 'O tempo acabou antes de achar a senha',
    texto: `Em ${seg(feitas / b.vel)}, ${feitas === 1 ? 'foi testada 1 senha' : `foram testadas ${n(feitas)} senhas`} (${feitas ? pct(feitas, b.total) : '0%'} da fila). “${b.senha}” é a nº ${n(b.alvo)}: ${falta === 1 ? 'faltou' : 'faltaram'} ${n(falta)}, ou ${duracao(falta / b.vel)} nessa velocidade.`,
  };
}
/** Quanto da fila as buscas precisaram, em média: com senhas sorteadas, tende à metade. */
export const media = (l) => l.reduce((s, b) => s + b.alvo / b.total, 0) / l.length;

/* ---------- link: só as opções, nunca a senha ---------- */
export function paraLink(e) {
  const i = novo(), q = new URLSearchParams();
  for (const [k, c] of [['c', 'conj'], ['n', 'tam'], ['v', 'vel'], ['t', 'limite']]) if (e[c] !== i[c]) q.set(k, e[c]);
  return q.toString();
}
/** O que vier errado no link fica como no início. */
export function doLink(texto) {
  const q = new URLSearchParams(texto), e = novo(), v = (k) => (/^\d{1,5}$/.test(q.get(k) ?? '') ? Number(q.get(k)) : NaN);
  if (Object.hasOwn(CONJUNTOS, String(v('c')))) e.conj = v('c');
  if (TAMANHOS.includes(v('n'))) e.tam = v('n');
  if (VELOCIDADES.includes(v('v'))) e.vel = v('v');
  if (v('t') >= LIMITE[0] && v('t') <= LIMITE[1]) e.limite = v('t');
  return e;
}
/** O limite digitado, dentro do que a simulação aceita. */
export const ajustaLimite = (v) => Math.min(LIMITE[1], Math.max(LIMITE[0], Math.round(Number(v)) || novo().limite));
