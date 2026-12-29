/* Painel do Simulador de Poliedros: as contas, as medidas, as frases do teste do segmento e o
   endereço da página. Nada aqui toca na tela nem no three.js: recebe o sólido montado pelo
   catálogo (monta()) e devolve texto pronto. */
import { arestas, dist, foraDe } from './poliedros.js';
import { LADOS, porId } from './poliedros-catalogo.js';

const fmt = (x, c = 2) => x.toFixed(c).replace('.', ',');

/* ---------- prismas e pirâmides: configuração inicial e limites dos controles ---------- */
export const novosParams = () => ({ prisma: { n: 5, h: 2.2, inclinacao: 0 }, piramide: { n: 4, h: 2.2, inclinacao: 0 } });
export const ALTURA = { min: 1, max: 3.2, passo: 0.05 };
export const INCLINACAO = { min: 1, max: 50, usual: 25 };

/* ---------- contagens ---------- */

/** V, A e F, a Relação de Euler e a conta das arestas pelos lados das faces. */
export function contas(M) {
  const s = M.solido, V = s.V.length, A = arestas(s).length, F = s.F.length, qtd = {};
  s.F.forEach((f) => { qtd[f.length] = (qtd[f.length] || 0) + 1; });
  const lados = Object.keys(qtd).map(Number).sort((a, b) => a - b), soma = lados.reduce((a, n) => a + n * qtd[n], 0);
  const parcelas = lados.map((n) => `${qtd[n]}·${n}`).join(' + ');
  return {
    V, A, F,
    euler: `V − A + F = ${V} − ${A} + ${F} = ${V - A + F}`,
    pelasFaces: `A = (${parcelas}) ÷ 2 = ${soma} ÷ 2 = ${soma / 2}`,
  };
}

/* ---------- reto ou oblíquo ---------- */

function noPoligono([x, y], poly) {
  let dentro = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > y) !== (yj > y) && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) dentro = !dentro;
  }
  return dentro;
}

/** As linhas [nome, valor] do cartão "Reto ou oblíquo?" e a explicação, tiradas do sólido desenhado. */
export function medidas(M) {
  const ex = M.extras, [T, P] = ex.altura, h = dist(T, P), obl = M.params.inclinacao > 0;
  if (M.entrada.parametrico === 'prisma') {
    return {
      linhas: [
        ['Altura (h)', fmt(h)],
        ['Aresta lateral', fmt(dist(...ex.aresta))],
        ['Ângulo da aresta lateral com a base', `${90 - M.params.inclinacao}°`],
        ['Faces laterais', obl ? 'paralelogramos' : 'retângulos'],
      ],
      explica: obl
        ? 'A aresta lateral é a <b>hipotenusa</b> de um triângulo retângulo que tem a altura como cateto — por isso é sempre maior que a altura.'
        : 'No prisma reto a aresta lateral <b>é</b> a altura: as duas medem o mesmo.',
    };
  }
  const base = M.solido.F[0].map((i) => M.solido.V[i]), laterais = base.map((q) => dist(q, T));
  const mn = Math.min(...laterais), mx = Math.max(...laterais), d = dist(P, ex.centro);
  const onde = d < 1e-6 ? 'no centro da base' : noPoligono([P[0], P[2]], base.map((q) => [q[0], q[2]])) ? 'dentro da base' : 'fora da base';
  return {
    linhas: [
      ['Altura (h)', fmt(h)],
      ['Distância do pé da altura (H) ao centro (O)', fmt(d)],
      ['Arestas laterais', mx - mn < 1e-6 ? `todas iguais a ${fmt(mx)}` : `de ${fmt(mn)} a ${fmt(mx)}`],
      ['O pé da altura cai', onde],
    ],
    explica: obl
      ? 'Na oblíqua o vértice não fica sobre o centro O da base: o pé H da altura se afasta de O e as arestas laterais deixam de ser iguais.'
      : 'Na reta o vértice fica exatamente sobre o centro O da base: o pé da altura é O.',
  };
}

/* ---------- convexo ou côncavo ---------- */

/** Abaixo disto (fração do segmento) é erro de arredondamento, e não um trecho por fora. */
export const NADA = 1e-6;
export const escapa = (trechos) => foraDe(trechos) > NADA;

const ok = (t) => `<span class="ok">${t}</span>`, nao = (t) => `<span class="nao">${t}</span>`;

/** Resultado de um segmento só. Ficar dentro não prova nada: a definição fala de todos. */
export function fraseSegmento(trechos) {
  if (!escapa(trechos)) return `${ok('✓ O segmento ficou inteiro dentro do sólido.')} Um só não prova que ele é convexo: teria de ser assim com todos.`;
  const f = foraDe(trechos), p = Math.round(f * 100);
  const parte = f > 1 - NADA ? 'O segmento inteiro' : `${p === 0 ? 'Menos de 1%' : p === 100 ? 'Mais de 99%' : p + '%'} do segmento`;
  return `${nao(`✗ ${parte} passa por fora do sólido`)} — o poliedro é côncavo.`;
}

/** Resultado de N segmentos sorteados. */
export function fraseTeste(fora, N) {
  if (fora) return `${nao(`${fora} de ${N}`)} segmentos sorteados ${fora === 1 ? 'passou' : 'passaram'} por fora. Um só já bastaria: o poliedro é <b>côncavo</b>.`;
  return `${ok(`Nenhum dos ${N}`)} segmentos sorteados saiu do sólido. É o que se espera de um poliedro <b>convexo</b>: nele, nenhum segmento sai — sorteie quantos quiser.`;
}

/* Testar só os pares de vértices não bastaria: um tetraedro com uma face afundada tem todos eles
   por dentro e é côncavo. O argumento que vale para todo segmento é o do plano das faces. */
export const FRASE_CONVEXO = `${ok('Não existe.')} Este poliedro é <b>convexo</b>: o plano de cada face deixa o sólido todo de um lado só, e um segmento não tem por onde sair.`;

/* ---------- endereço ---------- */

/** Só o que difere do inicial entra, fora o sólido e o número de lados. */
export function paraBusca(id, params) {
  const q = new URLSearchParams({ p: id }), tipo = porId(id).parametrico;
  if (tipo) {
    const p = params[tipo];
    q.set('n', p.n);
    if (p.inclinacao) q.set('inc', p.inclinacao);
    if (p.h !== novosParams()[tipo].h) q.set('h', p.h);
  }
  return `?${q}`;
}

/** Lê o endereço: { id, tipo, params }, ou null se o sólido não existe. Valor ruim volta ao inicial. */
export function daBusca(texto) {
  const q = new URLSearchParams(texto), e = porId(q.get('p'));
  if (!e) return null;
  const tipo = e.parametrico;
  if (!tipo) return { id: e.id };
  const p = novosParams()[tipo], n = Number(q.get('n')), inc = Math.round(Number(q.get('inc'))), h = Number(q.get('h'));
  if (LADOS.includes(n)) p.n = n;
  if (inc >= INCLINACAO.min && inc <= INCLINACAO.max) p.inclinacao = inc;
  if (h >= ALTURA.min && h <= ALTURA.max) p.h = Number((Math.round(h / ALTURA.passo) * ALTURA.passo).toFixed(2));
  return { id: e.id, tipo, params: p };
}

/** O mesmo sólido em Planificações para Imprimir. */
export function paraImprimir(id, params) {
  const tipo = porId(id).parametrico, q = new URLSearchParams({ s: tipo ? `${id}-${params[tipo].n}` : id });
  if (tipo && params[tipo].inclinacao) q.set('obliquo', '1');
  return `/ferramentas/planificacoes-para-imprimir?${q}`;
}
