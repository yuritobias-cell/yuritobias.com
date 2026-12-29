/* Monty Hall: percorre todos os casos possíveis (carro, escolha, portas abertas, troca)
   a partir da regra de cada apresentador, escrita aqui de novo, e compara com as
   probabilidades exatas do módulo e com rodadas sorteadas. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';

const M = await import(U + 'monty.js');
const R = relato('Monty Hall');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};

// ---- frações
const mdc = (a, b) => (b ? mdc(b, a % b) : Math.abs(a));
const F = (n, d = 1) => {
  const g = mdc(n, d) || 1;
  return { n: n / g, d: d / g };
};
const mais = (a, b) => F(a.n * b.d + b.n * a.d, a.d * b.d);
const vezes = (a, b) => F(a.n * b.n, a.d * b.d);
const sobre = (a, b) => F(a.n * b.d, a.d * b.n);
const igual = (a, b) => !!a && !!b && a.n * b.d === b.n * a.d;
const soma = (l) => l.reduce(mais, F(0));

// ---- as regras, em português
const grupos = (l, k) => (k === 0 ? [[]] : l.flatMap((x, i) => grupos(l.slice(i + 1), k - 1).map((r) => [x, ...r])));
function abre(h, n, a, carro, escolha) {
  const outras = [...Array(n).keys()].filter((p) => p !== escolha);
  const cabras = outras.filter((p) => p !== carro);
  if (h === 'malandro' && carro !== escolha) return [[F(1), 'direto', [escolha]]]; // só oferece a quem acertou
  if (h === 'generoso' && carro === escolha) return [[F(1), 'direto', [escolha]]]; // só oferece a quem errou
  if (h === 'ordem') return [[F(1), 'decide', cabras.slice(0, a)]];
  const jeitos = grupos(h === 'acaso' ? outras : cabras, a);
  return jeitos.map((o) => [F(1, jeitos.length), o.includes(carro) ? 'anulada' : 'decide', o]);
}
/** Todas as rodadas possíveis de uma estratégia, cada uma com sua probabilidade. */
function rodadas(h, n, a, estrategia) {
  const l = [];
  for (let carro = 0; carro < n; carro++)
    for (let escolha = 0; escolha < n; escolha++)
      for (const [p, tipo, abertas] of abre(h, n, a, carro, escolha)) {
        const q = vezes(F(1, n * n), p);
        if (tipo === 'decide' && estrategia === 't') {
          const resta = [...Array(n).keys()].filter((x) => x !== escolha && !abertas.includes(x));
          for (const final of resta)
            l.push({ q: vezes(q, F(1, resta.length)), carro, escolha, tipo, abertas, final, ganhou: final === carro });
        } else l.push({ q, carro, escolha, tipo, abertas, final: escolha, ganhou: tipo !== 'anulada' && escolha === carro });
      }
  return l;
}
const prob = (l, evento) => soma(l.filter(evento).map((r) => r.q));

const H = Object.keys(M.APRESENTADORES);
confere(H.length === 5, 'apresentador sem regra no teste', H);

for (const h of H)
  for (let n = 3; n <= 6; n++)
    for (let a = 1; a <= n - 2; a++) {
      const cfg = { n, a, h };
      const onde = `${h}, ${n} portas, abre ${a}`;
      const [m, t] = [rodadas(h, n, a, 'm'), rodadas(h, n, a, 't')];

      const c = M.chances(cfg);
      for (const tipo of ['decide', 'anulada', 'direto'])
        confere(
          igual(
            prob(m, (r) => r.tipo === tipo),
            c[tipo],
          ),
          `chance de ${tipo}`,
          onde,
          c[tipo],
        );
      for (const [nome, l, total] of [
        ['manter', m, 'totalManter'],
        ['trocar', t, 'totalTrocar'],
      ]) {
        const seDecide = sobre(
          prob(l, (r) => r.tipo === 'decide' && r.ganhou),
          prob(l, (r) => r.tipo === 'decide'),
        );
        const seVale = sobre(
          prob(l, (r) => r.ganhou),
          prob(l, (r) => r.tipo !== 'anulada'),
        );
        confere(igual(seDecide, c[nome]), `ganhar ao ${nome}`, onde, c[nome]);
        confere(igual(seVale, c[total]), `ganhar ao ${nome}, no total`, onde, c[total]);
      }

      // onde o carro pode estar, depois de ver as portas abertas
      const decide = m.filter((r) => r.tipo === 'decide');
      const vistas = new Map();
      for (const r of decide) {
        const k = `${r.escolha}|${r.abertas}`;
        if (!vistas.has(k)) vistas.set(k, { ...r, pesos: Array(n).fill(F(0)) });
        const v = vistas.get(k);
        v.pesos[r.carro] = mais(v.pesos[r.carro], r.q);
      }
      for (const v of vistas.values()) {
        const total = soma(v.pesos);
        const d = M.depois(cfg, v.escolha, v.abertas);
        confere(
          d.length === n && v.pesos.every((p, i) => igual(sobre(p, total), d[i])),
          'chance de cada porta',
          onde,
          `escolha ${v.escolha}, abertas ${v.abertas}`,
        );
      }
      if (n <= 5) {
        const lista = M.aberturas(cfg);
        const daPorta1 = [...vistas.values()].filter((v) => v.escolha === 0);
        const total = soma(daPorta1.map((v) => soma(v.pesos)));
        confere(lista.length === daPorta1.length, 'quantas aberturas', onde, lista.length);
        for (const o of lista) {
          const v = daPorta1.find((x) => String(x.abertas) === String(o.abertas));
          confere(v && igual(sobre(soma(v.pesos), total), o.prob), 'chance da abertura', onde, o.abertas);
          confere(
            v && v.pesos.every((p, i) => igual(sobre(p, soma(v.pesos)), o.carro[i])),
            'carro em cada abertura',
            onde,
            o.abertas,
          );
        }
      }

      // a árvore: os casos somam 1 e levam às mesmas vitórias
      const folhas = [];
      for (const ramo of M.caminhos(cfg)) {
        confere(igual(ramo.p, ramo.nome === 'carro' ? F(1, n) : F(n - 1, n)), 'ramo da árvore', onde, ramo.nome);
        confere(igual(soma(ramo.filhos.map((f) => f.prob)), F(1)), 'filhos do ramo não somam 1', onde, ramo.nome);
        for (const f of ramo.filhos) {
          confere(igual(f.caso, vezes(ramo.p, f.prob)), 'produto do caminho', onde, f.faz);
          folhas.push(f);
        }
      }
      confere(igual(soma(folhas.map((f) => f.caso)), F(1)), 'árvore não soma 1', onde);
      for (const [nome, l] of [
        ['manter', m],
        ['trocar', t],
      ]) {
        const pelaArvore = soma(folhas.filter((f) => f[nome]).map((f) => vezes(f.caso, f[nome])));
        confere(
          igual(
            pelaArvore,
            prob(l, (r) => r.tipo === 'decide' && r.ganhou),
          ),
          `vitórias pela árvore ao ${nome}`,
          onde,
        );
      }
    }

// ---- comparação de duas amostras, contada de novo
const binomial = (p, m) => {
  let l = [1];
  for (let i = 0; i < m; i++) l = Array.from({ length: l.length + 1 }, (_, k) => (l[k] ?? 0) * (1 - p) + (l[k - 1] ?? 0) * p);
  return l;
};
for (const [p, q, m] of [
  [2 / 3, 1 / 3, 10],
  [2 / 3, 1 / 3, 20],
  [3 / 4, 1 / 4, 15],
  [0.8, 0.2, 10],
]) {
  const [X, Y] = [binomial(p, m), binomial(q, m)];
  const r = { mais: 0, empate: 0, menos: 0 };
  X.forEach((x, i) => Y.forEach((y, j) => (r[i > j ? 'mais' : i < j ? 'menos' : 'empate'] += x * y)));
  const d = M.duelo(p, q, m);
  for (const k in r) confere(Math.abs(r[k] - d[k]) < 1e-9, 'duas amostras', k, p, q, m, d[k]);
}

// ---- rodadas sorteadas: só saem as possíveis, na proporção certa, e o placar conta direito
const N = casos(30000);
let sorteadas = 0;
for (const h of H)
  for (const [n, a] of [
    [3, 1],
    [4, 1],
    [4, 2],
    [5, 2],
  ])
    for (const estrategia of ['t', 'm']) {
      const onde = `${h}, ${n} portas, abre ${a}, ${estrategia}`;
      const nome = (r) => [r.carro, r.escolha, r.tipo, r.abertas.join('.'), r.final, +r.ganhou].join('|');
      const possiveis = new Map(rodadas(h, n, a, estrategia).map((r) => [nome(r), { p: r.q.n / r.q.d, vezes: 0 }]));
      const placar = M.zero();
      const esperado = { j: 0, d: 0, v: 0, x: 0, s: 0, sv: 0, q: 0, l: 0 };
      for (let i = 0; i < N; i++) {
        const r = M.rodada({ n, a, h }, estrategia);
        M.soma(placar, r);
        const caso = possiveis.get(nome(r));
        if (!caso) {
          confere(false, 'rodada impossível', onde, nome(r));
          continue;
        }
        caso.vezes++;
        esperado.j++;
        if (r.tipo === 'anulada') esperado.x++;
        else if (r.tipo === 'direto') {
          esperado.s++;
          esperado.sv += +r.ganhou;
        } else {
          esperado.d++;
          esperado.v += +r.ganhou;
          if (r.carro === r.escolha) {
            esperado.q++;
            const menores = [...Array(n).keys()].filter((p) => p !== r.escolha).slice(0, a);
            esperado.l += +(String(menores) === String(r.abertas));
          }
        }
      }
      sorteadas += N;
      const graus = possiveis.size - 1;
      const qui = [...possiveis.values()].reduce((s, c) => s + (c.vezes - N * c.p) ** 2 / (N * c.p), 0);
      confere((qui - graus) / Math.sqrt(2 * graus) < 5, 'proporção das rodadas', onde, qui, graus);
      for (const k in esperado) confere(placar[k] === esperado[k], 'placar', onde, k, placar[k], esperado[k]);
      const cresce = placar.pts.every(([d, v], i, l) => v <= d && (!i || (d > l[i - 1][0] && v >= l[i - 1][1])));
      confere(cresce && placar.pts.at(-1)[0] <= placar.d && placar.pts.at(-1)[0] >= placar.d / 1.02, 'pontos do gráfico', onde);
    }

// ---- folha do apresentador e configurações vindas do link
for (const n of [3, 4, 7])
  for (const s of M.sorteios(n, 300, Math.random))
    confere(s.carro >= 0 && s.carro < n && s.fechada >= 0 && s.fechada < n && s.carro !== s.fechada, 'sorteio da folha', n, s);
for (const x of [
  undefined,
  {},
  { n: 'x', a: null, h: 'toString' },
  { n: 1e9, a: -4, h: 'sabe' },
  { n: 3, a: 50, h: 'acaso' },
  { n: '10', a: '3', h: 'ordem' },
]) {
  const c = M.ajusta(x);
  confere(c.n >= 3 && c.n <= 100 && c.a >= 1 && c.a <= c.n - 2 && H.includes(c.h), 'configuração impossível', x ?? 'nada', c);
}
R.fim(`${mil(feitas)} conferências e ${mil(sorteadas)} rodadas`);
