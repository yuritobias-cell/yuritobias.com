/* A planificação pronta para o papel, a partir de um sólido montado pelo catálogo
   (monta() em poliedros-catalogo.js): faces no plano, deitada na menor caixa,
   com as dobras (tracejado), os cortes (linha contínua) e as abas de colagem.

   Usada pelo Simulador de Poliedros (a rede embaixo do 3D) e por Planificações
   para Imprimir (a folha A4 e o PDF). Sem DOM: só coordenadas. */
import { rede2D, triangula2, arestas, dist } from './poliedros.js';

const chave = (i, j) => `${Math.min(i, j)}-${Math.max(i, j)}`;

/** Ângulo que deixa a rede na menor caixa — e deitada (mais larga que alta). */
function anguloDeitado(pts) {
  let melhor = { area: Infinity, ang: 0, larg: 1, alt: 1 };
  for (let g = 0; g < 180; g += 1) {
    const a = (g * Math.PI) / 180, c = Math.cos(a), sn = Math.sin(a);
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    for (const [x, y] of pts) {
      const u = x * c - y * sn, v = x * sn + y * c;
      x0 = Math.min(x0, u); x1 = Math.max(x1, u); y0 = Math.min(y0, v); y1 = Math.max(y1, v);
    }
    const area = (x1 - x0) * (y1 - y0);
    if (area < melhor.area - 1e-9) melhor = { area, ang: a, larg: x1 - x0, alt: y1 - y0 };
  }
  return melhor.alt > melhor.larg ? melhor.ang + Math.PI / 2 : melhor.ang;
}

/**
 * Rede organizada:
 * - `polys[k]`: os vértices da face k no plano (anti-horária, vista de fora);
 * - `vincos`, `cortes`: segmentos [[x,y],[x,y]] — cada dobra uma vez só; `cortes` são
 *   todas as arestas da borda, como na folha sem abas;
 * - `cortesLivres`, `vincosDeAba`: a mesma borda na folha com abas — a aresta que leva
 *   aba é dobra, e não corte (quem corta ali perde a aba);
 * - `pares`: as arestas que se colam, cada uma com os dois segmentos `{ k, seg }`
 *   e, quando há aba, `aba` (polígono) e `lado` (0 ou 1: qual dos dois a carrega);
 * - `abas`: os polígonos das abas, na ordem de `pares`;
 * - `maiorAresta`: a maior aresta do sólido, nas mesmas unidades.
 *
 * `larguraAba` limita a largura das abas, nas unidades do sólido.
 */
export function organizaRede(M, { larguraAba = Infinity } = {}) {
  const s = M.solido;
  let polys = rede2D(s, M.rede);
  const ang = anguloDeitado(polys.flat());
  const c = Math.cos(ang), sn = Math.sin(ang);
  polys = polys.map((p) => p.map(([x, y]) => [x * c - y * sn, x * sn + y * c]));

  // quais arestas da rede são dobra (ligam uma face à mãe) e quais são corte
  const dobraDe = s.F.map(() => new Set());
  M.rede.dobra.forEach((d, f) => { if (d) { dobraDe[f].add(chave(d.a, d.b)); dobraDe[d.pai].add(chave(d.a, d.b)); } });
  const vincos = [], cortes = [], porAresta = new Map();
  s.F.forEach((f, k) => f.forEach((i, j) => {
    const ch = chave(i, f[(j + 1) % f.length]);
    const seg = [polys[k][j], polys[k][(j + 1) % f.length]];
    if (dobraDe[k].has(ch)) {
      // a dobra aparece nas duas faces, no mesmo lugar: entra só pela filha
      const d = M.rede.dobra[k];
      if (d && chave(d.a, d.b) === ch) vincos.push(seg);
    } else {
      cortes.push(seg);
      if (!porAresta.has(ch)) porAresta.set(ch, []);
      porAresta.get(ch).push({ k, seg });
    }
  }));

  const pares = poeAbas(polys, [...porAresta.values()].filter((x) => x.length === 2), cortes, larguraAba);
  const comAba = new Set(pares.map((p) => p.segs[p.lado].seg));
  const maiorAresta = Math.max(...arestas(s).map((e) => dist(s.V[e.a], s.V[e.b])));
  return {
    polys, vincos, cortes, pares, abas: pares.map((p) => p.aba), maiorAresta,
    cortesLivres: cortes.filter((c) => !comAba.has(c)), vincosDeAba: [...comAba],
  };
}

/* ---------- abas ----------
   Uma por par de arestas que se colam. A aba é um trapézio; cada ponta dele tem o seu
   ângulo, e a aba obedece a duas regras:
   - dobrada, fica escondida atrás da face em que cola: a ponta não abre mais que o ângulo
     dessa face naquele vértice;
   - aberta, não invade outra face nem outra aba: nos vãos estreitos da rede (12° no
     icosaedro truncado) a ponta afina até caber.
   Entre as que servem, dos dois lados do par, fica a de maior área. */
const GRAU = Math.PI / 180;
const PONTAS = [52, 44, 36, 29, 23, 18, 14, 10.5, 8];
const LARGURAS = [1, 0.85, 0.7, 0.57, 0.45, 0.35, 0.26, 0.18];

/** Ângulo interno, em graus, do vértice i de um polígono anti-horário. */
export function anguloInterno(p, i) {
  const a = p[(i + p.length - 1) % p.length], v = p[i], b = p[(i + 1) % p.length];
  const g = (Math.atan2(a[1] - v[1], a[0] - v[0]) - Math.atan2(b[1] - v[1], b[0] - v[0])) / GRAU;
  return ((g % 360) + 360) % 360;
}

/** Dois convexos se cruzam? Eixo separador, com folga: encostar não conta. */
function cruza(A, B, folga) {
  for (const T of [A, B]) {
    for (let i = 0; i < T.length; i++) {
      const a = T[i], b = T[(i + 1) % T.length], nx = a[1] - b[1], ny = b[0] - a[0], l = Math.hypot(nx, ny);
      if (l < 1e-12) continue;
      let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
      for (const q of A) { const d = (q[0] * nx + q[1] * ny) / l; a0 = Math.min(a0, d); a1 = Math.max(a1, d); }
      for (const q of B) { const d = (q[0] * nx + q[1] * ny) / l; b0 = Math.min(b0, d); b1 = Math.max(b1, d); }
      if (a1 <= b0 + folga || b1 <= a0 + folga) return false;
    }
  }
  return true;
}

function dentroDe([x, y], p) {
  let c = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    if ((p[i][1] > y) !== (p[j][1] > y) && x < ((p[j][0] - p[i][0]) * (y - p[i][1])) / (p[j][1] - p[i][1]) + p[i][0]) c = !c;
  }
  return c;
}

function poeAbas(polys, grupos, cortes, larguraAba) {
  const comp = ([a, b]) => Math.hypot(b[0] - a[0], b[1] - a[1]);
  const lado = Math.max(...cortes.map(comp)), folga = 1e-4 * lado;
  const ocupados = polys.flatMap((p) => triangula2(p).map((k) => k.map((v) => p[v]))).map((p) => ({ p, c: caixa(p) }));
  const livre = (aba) => {
    const c = caixa(aba);
    return !ocupados.some((o) => c[2] > o.c[0] && o.c[2] > c[0] && c[3] > o.c[1] && o.c[3] > c[1] && cruza(aba, o.p, folga));
  };
  // trapézio sobre a→b, para fora (à direita) ou, com `s` = −1, para dentro
  const faz = ([a, b], { w, alfa, beta }, s = 1) => {
    const L = comp([a, b]), d = [(b[0] - a[0]) / L, (b[1] - a[1]) / L], f = [d[1] * s, -d[0] * s];
    const ra = w / Math.tan(alfa * GRAU), rb = w / Math.tan(beta * GRAU);
    return [a, b,
      [b[0] + f[0] * w - d[0] * rb, b[1] + f[1] * w - d[1] * rb],
      [a[0] + f[0] * w + d[0] * ra, a[1] + f[1] * w + d[1] * ra]];
  };
  const candidatos = (segs) => segs.flatMap(({ seg }, i) => {
    // a aresta em que ela cola: percorrida ao contrário, na face do outro lado
    const { k, seg: alvo } = segs[1 - i], face = polys[k], v = face.indexOf(alvo[0]);
    const L = comp(seg), W = Math.min(0.22 * lado, 0.38 * L, larguraAba);
    const [as, bs] = [(v + 1) % face.length, v].map((q) => {
      const max = anguloInterno(face, q) - 3;
      const x = PONTAS.filter((g) => g <= max);
      return x.length ? x : [Math.max(4, max)];
    });
    const saida = [];
    for (const f of LARGURAS) for (const alfa of as) for (const beta of bs) {
      const w = W * f, topo = L - w / Math.tan(alfa * GRAU) - w / Math.tan(beta * GRAU);
      if (topo < 0.06 * L) continue;
      const dobrada = faz([alvo[0], alvo[1]], { w, alfa: beta, beta: alfa }, -1);
      if (dentroDe(dobrada[2], face) && dentroDe(dobrada[3], face)) saida.push({ i, w, alfa, beta, area: w * (L + topo) });
    }
    return saida;
  }).sort((x, y) => y.area - x.area);

  /* Quem tem menos espaço escolhe primeiro: a aba de um vão estreito não tem alternativa;
     a da borda livre tem. */
  const lista = grupos.map((segs, ordem) => {
    const c = candidatos(segs), melhor = c.find((x) => livre(faz(segs[x.i].seg, x)));
    return { segs, ordem, c, area: melhor ? melhor.area : 0 };
  });
  const pares = [];
  for (const { segs, ordem, c } of [...lista].sort((x, y) => x.area - y.area || x.ordem - y.ordem)) {
    const e = c.find((x) => livre(faz(segs[x.i].seg, x))) || c.at(-1) || { i: 0, w: 0.02 * lado, alfa: 8, beta: 8 };
    const aba = faz(segs[e.i].seg, e);
    ocupados.push({ p: aba, c: caixa(aba) });
    pares[ordem] = { segs, aba, lado: e.i };
  }
  return pares;
}

/** Caixa dos pontos: [xmin, ymin, xmax, ymax]. */
export function caixa(pts) {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return [x0, y0, x1, y1];
}
