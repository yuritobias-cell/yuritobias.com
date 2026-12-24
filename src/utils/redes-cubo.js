/* As planificações do cubo: os 35 hexaminós (seis quadrados unidos por lados), quais
   deles fecham um cubo — são 11 — e a rede de cada um para a folha de montar.
   Nada aqui é lista decorada: as figuras são geradas e testadas rolando um cubo. */
import { redeDePais } from './poliedros.js';

const DIR = [[1, 0], [0, 1], [-1, 0], [0, -1]];            // leste, norte, oeste, sul (anti-horário)
const ch = ([x, y]) => `${x},${y}`;

/** Encosta a figura na origem, com os quadrados em ordem. */
function normal(c) {
  const x0 = Math.min(...c.map((p) => p[0])), y0 = Math.min(...c.map((p) => p[1]));
  return c.map(([x, y]) => [x - x0, y - y0]).sort((a, b) => b[1] - a[1] || a[0] - b[0]);
}
/** As oito posições da figura: quatro giros, cada um com o seu reflexo. */
export function posicoes(c) {
  const out = [];
  let p = c;
  for (let i = 0; i < 4; i++) {
    p = p.map(([x, y]) => [-y, x]);
    out.push(normal(p), normal(p.map(([x, y]) => [-x, y])));
  }
  return out;
}
export const tamanho = (c) => [1 + Math.max(...c.map((p) => p[0])), 1 + Math.max(...c.map((p) => p[1]))];
/* A posição que representa a figura: deitada e, entre as deitadas, sempre a mesma. */
const canonica = (c) => posicoes(c).filter((p) => { const [w, h] = tamanho(p); return w >= h; })
  .map((p) => [p.map(ch).join(' '), p]).sort((a, b) => (a[0] < b[0] ? -1 : 1))[0];

export const HEXAMINOS = (() => {
  let atual = new Map([['0,0', [[0, 0]]]]);
  for (let n = 1; n < 6; n++) {
    const prox = new Map();
    for (const c of atual.values()) {
      const tem = new Set(c.map(ch));
      for (const [x, y] of c) for (const [dx, dy] of DIR) {
        const q = [x + dx, y + dy];
        if (tem.has(ch(q))) continue;
        const [k, p] = canonica([...c, q]);
        prox.set(k, p);
      }
    }
    atual = prox;
  }
  return [...atual.values()];
})();

/** Os quatro quadrados em volta de um mesmo ponto, se houver: ali o papel não dobra. */
export function bloco(c) {
  const tem = new Set(c.map(ch));
  const q = c.find(([x, y]) => [[x + 1, y], [x, y + 1], [x + 1, y + 1]].every((p) => tem.has(ch(p))));
  return q ? [q, [q[0] + 1, q[1]], [q[0], q[1] + 1], [q[0] + 1, q[1] + 1]] : null;
}

/** Percorre a figura a partir do quadrado `i0`: [índice, índice do anterior, direção]. */
function caminho(c, i0 = 0) {
  const ind = new Map(c.map((p, i) => [ch(p), i])), ordem = [[i0, -1, -1]], visto = new Set([i0]);
  for (let k = 0; k < ordem.length; k++) {
    const [i] = ordem[k];
    DIR.forEach(([dx, dy], d) => {
      const j = ind.get(ch([c[i][0] + dx, c[i][1] + dy]));
      if (j !== undefined && !visto.has(j)) { visto.add(j); ordem.push([j, i, d]); }
    });
  }
  return ordem;
}

/** Em que face do cubo cai cada quadrado, rolando o cubo sobre a figura. As faces são
    0–5, e as opostas são 0/1, 2/3 e 4/5. */
export function facesDoCubo(c) {
  // estado: [baixo, cima, leste, oeste, norte, sul]
  const rola = ([b, u, l, o, n, s], d) => [[l, o, u, b, n, s], [n, s, l, o, u, b], [o, l, b, u, n, s], [s, n, l, o, b, u]][d];
  const est = [];
  for (const [i, de, d] of caminho(c)) est[i] = de < 0 ? [0, 1, 2, 3, 4, 5] : rola(est[de], d);
  return est.map((e) => e[0]);
}

export const montaCubo = (c) => !bloco(c) && new Set(facesDoCubo(c)).size === 6;

/** As 11, das que têm a faixa mais comprida às mais recortadas. */
export const REDES_CUBO = HEXAMINOS.filter(montaCubo).sort((a, b) => {
  const f = (c) => { const n = {}; c.forEach(([, y]) => { n[y] = (n[y] || 0) + 1; }); return Math.max(...Object.values(n)); };
  return f(b) - f(a) || tamanho(a)[0] - tamanho(b)[0];
});
export const QUASE_CUBO = HEXAMINOS.filter((c) => !montaCubo(c) && tamanho(c)[0] < 6);

/** O cubo montado (de monta()) com a planificação trocada pela figura `c`. */
export function cuboComRede(M, c, nome) {
  const s = M.solido, raiz = M.rede.raiz;
  const grau = (i) => c.filter((q) => Math.abs(q[0] - c[i][0]) + Math.abs(q[1] - c[i][1]) === 1).length;
  const i0 = c.map((_, i) => i).sort((a, b) => grau(b) - grau(a))[0];
  const face = [], giro = [], pai = s.F.map(() => -1);
  for (const [i, de, d] of caminho(c, i0)) {
    if (de < 0) { face[i] = raiz; giro[i] = 0; continue; }
    // a aresta do lado `d` do quadrado anterior, e a face que está do outro lado dela
    const f = s.F[face[de]], a = f[(giro[de] + d) % 4], b = f[(giro[de] + d + 1) % 4];
    const g = s.F.findIndex((x, k) => k !== face[de] && x.some((v, m) => v === b && x[(m + 1) % 4] === a));
    const m = s.F[g].findIndex((v, k) => v === b && s.F[g][(k + 1) % 4] === a);
    face[i] = g;
    giro[i] = (m - d - 2 + 8) % 4;       // aquela aresta é o lado oposto a `d` no quadrado novo
    pai[g] = face[de];
  }
  return { ...M, rede: redeDePais(s, pai, raiz), nome };
}
