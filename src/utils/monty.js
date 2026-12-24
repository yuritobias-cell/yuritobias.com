/* ==========================================================================
   O JOGO DAS PORTAS — regras, rodadas e probabilidades exatas do monty-hall.

   Sem DOM, para rodar também no Node. A tela, a simulação e o desafio usam a
   mesma `rodada`: nada aqui é calculado pelo complemento ("trocar ganha quando
   manter perde"), porque é justamente isso que o aluno está investigando.

   cfg = { n, a, h }: n portas (3 a 100), a portas abertas (1 a n − 2) e o
   apresentador h. Portas são contadas de 0; só o texto na tela soma 1.
   ========================================================================== */
import { rac, rSoma, rMul, rDiv } from './matematica.js';

export const APRESENTADORES = {
  sabe:     { nome: 'Clássico',  regra: 'sabe onde está o carro e só abre porta com cabra' },
  acaso:    { nome: 'Distraído', regra: 'não sabe onde está o carro e abre ao acaso; se o carro aparece, a rodada é anulada' },
  malandro: { nome: 'Malandro',  regra: 'só oferece a troca a quem acertou de primeira' },
  generoso: { nome: 'Bonzinho',  regra: 'só oferece a troca a quem errou de primeira' },
  ordem:    { nome: 'Metódico',  regra: 'sabe onde está o carro e abre sempre a porta de menor número que tenha cabra' },
};

const inteiro = (v, min, max, padrao) => {
  const x = Number(v);
  return Number.isInteger(x) ? Math.min(max, Math.max(min, x)) : padrao;
};

/** Qualquer entrada (link, formulário) vira uma configuração possível. */
export function ajusta({ n, a, h } = {}) {
  const N = inteiro(n, 3, 100, 3);
  return { n: N, a: inteiro(a, 1, N - 2, N - 2), h: Object.hasOwn(APRESENTADORES, h) ? h : 'sabe' };
}

export const chave = (c) => `${c.n}-${c.a}-${c.h}`;

/* ---------- uma rodada ---------- */
const sorteia = (k, rnd) => Math.floor(rnd() * k);

/** `k` elementos de `lista`, ao acaso, em ordem crescente. Embaralha a própria lista. */
function amostra(lista, k, rnd) {
  for (let i = 0; i < k; i++) {
    const j = i + sorteia(lista.length - i, rnd);
    [lista[i], lista[j]] = [lista[j], lista[i]];
  }
  lista.length = k;
  return lista.sort((x, y) => x - y);
}

/** O que o apresentador faz depois da primeira escolha.
    tipo: 'decide' (ofereceu a troca), 'anulada' (o carro apareceu) ou 'direto' (abriu a porta do jogador). */
export function apresenta({ n, a, h }, carro, escolha, rnd = Math.random) {
  const acertou = carro === escolha;
  if ((h === 'malandro' && !acertou) || (h === 'generoso' && acertou)) return { tipo: 'direto', abertas: [escolha] };
  const pode = [];
  for (let i = 0; i < n; i++) if (i !== escolha && (h === 'acaso' || i !== carro)) pode.push(i);
  const abertas = h === 'ordem' ? pode.slice(0, a) : amostra(pode, a, rnd);
  return { tipo: abertas.includes(carro) ? 'anulada' : 'decide', abertas };
}

/** Porta para onde vai quem troca sem preferência: uma das fechadas, ao acaso. */
export function outraPorta(n, escolha, abertas, rnd = Math.random) {
  const fora = new Set(abertas).add(escolha);
  let k = sorteia(n - fora.size, rnd);
  for (let i = 0; i < n; i++) if (!fora.has(i) && k-- === 0) return i;
  return escolha;
}

/** Uma rodada inteira. estrategia: 't' (trocar) ou 'm' (manter). */
export function rodada(cfg, estrategia, rnd = Math.random) {
  const carro = sorteia(cfg.n, rnd), escolha = sorteia(cfg.n, rnd);
  const { tipo, abertas } = apresenta(cfg, carro, escolha, rnd);
  const final = tipo === 'decide' && estrategia === 't' ? outraPorta(cfg.n, escolha, abertas, rnd) : escolha;
  return { carro, escolha, tipo, abertas, final, ganhou: tipo !== 'anulada' && final === carro };
}

/* ---------- acumular muitas rodadas ----------
   j jogadas · d com decisão · v vitórias entre elas · x anuladas · s sem oferta · sv vitórias sem oferta
   q vezes em que a 1ª escolha acertou e ele abriu portas · l dessas, quantas abriu as de menor número  */
export const zero = () => ({ j: 0, d: 0, v: 0, x: 0, s: 0, sv: 0, q: 0, l: 0, pts: [] });

export function soma(ac, r) {
  ac.j++;
  if (r.tipo === 'anulada') { ac.x++; return; }
  if (r.tipo === 'direto') { ac.s++; if (r.ganhou) ac.sv++; return; }
  ac.d++;
  if (r.ganhou) ac.v++;
  if (r.escolha === r.carro) {
    ac.q++;
    if (r.abertas.every((p, i) => p === (i < r.escolha ? i : i + 1))) ac.l++;
  }
  // Pontos do gráfico: todos no começo, depois um a cada 1,5% de rodadas novas.
  const u = ac.pts[ac.pts.length - 1];
  if (ac.d <= 200 || !u || ac.d >= u[0] * 1.015) ac.pts.push([ac.d, ac.v]);
}

/* ---------- probabilidades exatas ---------- */
const UM = rac(1), ZERO = rac(0);

/** decide, anulada, direto: chance de a rodada acabar em cada caso.
    manter, trocar: chance de ganhar QUANDO há decisão.
    totalManter, totalTrocar: por rodada válida, contando as que terminam sem oferta. */
export function chances({ n, a, h }) {
  const f = n - 1 - a;                                       // outras portas que ficam fechadas
  const caso = (decide, anulada, direto, manter, trocar, totalManter, totalTrocar) =>
    ({ decide, anulada, direto, manter, trocar, totalManter, totalTrocar });
  const p = rac(1, n), q = rac(n - 1, n), s = rac(n - 1, n * f);
  if (h === 'acaso') { const u = rac(1, n - a); return caso(rac(n - a, n), rac(a, n), ZERO, u, u, u, u); }
  if (h === 'malandro') return caso(p, ZERO, q, UM, ZERO, p, ZERO);
  if (h === 'generoso') return caso(q, ZERO, p, ZERO, rac(1, f), p, rSoma(p, s));
  return caso(UM, ZERO, ZERO, p, s, p, s);
}

/** Chance de o carro estar em cada porta, depois de ver quais ele abriu (Bayes).
    Os pesos são P(abrir essas portas | carro em j), a menos de um fator comum. */
export function depois({ n, a, h }, escolha, abertas) {
  const fora = new Set(abertas), f = n - 1 - a;
  const primeiras = (j) => {
    const v = [];
    for (let i = 0; v.length < a; i++) if (i !== escolha && i !== j) v.push(i);
    return v.every((p) => fora.has(p));
  };
  const peso = (j) => {
    if (fora.has(j)) return 0;
    if (h === 'acaso') return 1;
    if (h === 'malandro') return j === escolha ? 1 : 0;
    if (h === 'generoso') return j === escolha ? 0 : 1;
    if (h === 'ordem') return primeiras(j) ? 1 : 0;
    return j === escolha ? f : n - 1;
  };
  const w = Array.from({ length: n }, (_, j) => peso(j)), t = w.reduce((x, y) => x + y, 0);
  return w.map((x) => rac(x, t || 1));
}

/** Os caminhos da árvore: 1ª escolha → o que ele faz → quem ganha. */
export function caminhos({ n, a, h }) {
  const f = n - 1 - a, p = rac(1, n), q = rac(n - 1, n);
  const fim = (faz, prob, manter, trocar, extra = {}) => ({ faz, prob, manter, trocar, ...extra });
  const cabras = a === 1 ? 'abre 1 cabra' : `abre ${a} cabras`;
  let carro = [fim(cabras, UM, UM, ZERO)], cabra = [fim(cabras, UM, ZERO, rac(1, f))];
  if (h === 'acaso') cabra = [fim(cabras, rac(f, n - 1), ZERO, rac(1, f)), fim('mostra o carro', rac(a, n - 1), null, null, { nota: 'anulada' })];
  if (h === 'malandro') { carro[0].faz = 'oferece a troca'; cabra = [fim('não oferece', UM, null, null, { nota: 'fica com a cabra' })]; }
  if (h === 'generoso') { cabra[0].faz = 'oferece a troca'; carro = [fim('não oferece', UM, null, null, { nota: 'fica com o carro' })]; }
  return [{ nome: 'carro', p, filhos: carro }, { nome: 'cabra', p: q, filhos: cabra }]
    .map((r) => ({ ...r, filhos: r.filhos.map((x) => ({ ...x, caso: rMul(r.p, x.prob) })) }));
}

const comb = (n, k) => { let c = 1; for (let i = 1; i <= k; i++) c = c * (n - k + i) / i; return Math.round(c); };

/** Você na porta 1: cada conjunto de portas que ele pode abrir, com que chance
    (entre as rodadas com decisão) e onde o carro pode estar. Só para n até 5. */
export function aberturas(cfg) {
  const { n, a, h } = cfg, lista = [];
  const p = (carro, O) => {
    if (O.includes(carro) || (h === 'malandro' && carro !== 0) || (h === 'generoso' && carro === 0)) return ZERO;
    const pode = []; for (let i = 1; i < n; i++) if (h === 'acaso' || i !== carro) pode.push(i);
    if (h === 'ordem') return O.every((x, i) => x === pode[i]) ? UM : ZERO;
    return rac(1, comb(pode.length, a));
  };
  const junta = (O, de) => {
    if (O.length === a) {
      let s = ZERO; for (let c = 0; c < n; c++) s = rSoma(s, rMul(rac(1, n), p(c, O)));
      if (s.n) lista.push({ abertas: O, prob: rDiv(s, chances(cfg).decide), carro: depois(cfg, 0, O) });
      return;
    }
    for (let i = de; i < n; i++) junta([...O, i], i + 1);
  };
  junta([], 1);
  return lista;
}

/** Duas amostras de `m` rodadas: com que chance trocar ganha mais, empata ou ganha menos vezes que manter. */
export function duelo(pTrocar, pManter, m) {
  const bin = (p) => Array.from({ length: m + 1 }, (_, k) => comb(m, k) * p ** k * (1 - p) ** (m - k));
  const T = bin(pTrocar), M = bin(pManter), r = { mais: 0, empate: 0, menos: 0 };
  T.forEach((x, i) => M.forEach((y, j) => { r[i > j ? 'mais' : i === j ? 'empate' : 'menos'] += x * y; }));
  return r;
}

/** Sorteio pronto para a folha do apresentador: onde está o carro e, para quem
    acertar de primeira, que outra porta deixar fechada. */
export function sorteios(n, qtd, rnd) {
  return Array.from({ length: qtd }, () => {
    const carro = sorteia(n, rnd), k = sorteia(n - 1, rnd);
    return { carro, fechada: k < carro ? k : k + 1 };
  });
}
