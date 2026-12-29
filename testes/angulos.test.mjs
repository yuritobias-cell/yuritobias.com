/* Ângulos na circunferência: a figura é lida do SVG e das alças, e tudo é refeito por outro caminho. O ângulo sai
   do produto escalar entre os lados, os arcos saem do comprimento da curva desenhada (sem usar o grau de ponto
   nenhum), e a conta escrita é refeita com os números que aparecem nela. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';

const A = await import(U + 'angulos.js');
const R = relato('Ângulos na circunferência');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const um = (l) => l[sorte(0, l.length - 1)];
const perto = (a, b, tol) => Math.abs(a - b) <= tol;
const num = (t) => Number(t.replace(',', '.'));
const limpo = (h) =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
const C = A.LADO / 2;
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const angulo = (V, P, Q) => {
  const a = [P[0] - V[0], P[1] - V[1]];
  const b = [Q[0] - V[0], Q[1] - V[1]];
  return (
    (Math.acos(Math.max(-1, Math.min(1, (a[0] * b[0] + a[1] * b[1]) / Math.hypot(...a) / Math.hypot(...b)))) * 180) / Math.PI
  );
};
/* distância de P à reta QS */
const desvio = (P, Q, S) => Math.abs((S[0] - Q[0]) * (P[1] - Q[1]) - (S[1] - Q[1]) * (P[0] - Q[0])) / dist(Q, S);
const estado = (e) => A.paraLink(e);

/* O que o SVG mostra, em coordenadas do quadro. */
function le(svg) {
  const at = (t, n) => Number(t.match(new RegExp(` ${n}="([^"]+)"`))[1]);
  const curva = (cls) =>
    [...svg.matchAll(new RegExp(`<path d="M([^"]+)" class="${cls}"`, 'g'))].map((m) =>
      m[1]
        .replace(/ Z$/, '')
        .split(' L')
        .map((p) => p.split(' ').map(Number)),
    );
  return {
    pegas: [...svg.matchAll(/<circle [^>]*class="pega[^>]*>/g)].map(([t]) => [at(t, 'cx'), at(t, 'cy')]),
    pontos: [...svg.matchAll(/<circle [^>]*class="center-dot[^>]*>/g)].map(([t]) => [at(t, 'cx'), at(t, 'cy')]),
    linhas: (cls) =>
      [...svg.matchAll(new RegExp(`<line [^>]*class="${cls}"/>`, 'g'))].map(([t]) => [
        [at(t, 'x1'), at(t, 'y1')],
        [at(t, 'x2'), at(t, 'y2')],
      ]),
    arcoA: curva('arcA'),
    arcoB: curva('arcB'),
    cunha: curva('wedge'),
    textos: [...svg.matchAll(/<text x="([^"]+)" y="([^"]+)" class="(\w+)([^"]*)"[^>]*>([^<]+)<\/text>/g)].map((m) => ({
      p: [Number(m[1]), Number(m[2])],
      cls: m[3],
      cor: m[4],
      t: m[5],
    })),
  };
}
/* A medida de um arco desenhado: cada trechinho reto vale 2·asen(corda / 2R). */
const medeArco = (l) =>
  l.slice(1).reduce((s, p, i) => s + (2 * Math.asin(Math.min(1, dist(p, l[i]) / 2 / A.R)) * 180) / Math.PI, 0);
const ponta = (l, P) => Math.min(dist(l[0], P), dist(l.at(-1), P)) < 0.2;
const passa = (l, P) => l.slice(2, -2).some((q) => dist(q, P) < 2.2);

function figura(e) {
  const onde = estado(e);
  const l = A.leitura(e);
  const svg = A.desenho(e);
  const d = le(svg);
  const alca = Object.fromEntries(A.alcas(e).map((a) => [a.id, { ...a, p: [a.x * A.LADO, a.y * A.LADO] }]));
  const P = Object.fromEntries(Object.entries(alca).map(([k, a]) => [k, a.p]));
  confere(!/NaN|undefined|Infinity|null/.test(svg + l.conta + JSON.stringify(l.legenda)), 'valor quebrado', onde);
  confere(
    d.pegas.length === Object.keys(P).length && Object.values(P).every((p) => d.pegas.some((q) => dist(p, q) < 0.1)),
    'alça fora do ponto desenhado',
    onde,
  );
  for (const [id, a] of Object.entries(alca)) {
    confere(a.x > 0.02 && a.x < 0.98 && a.y > 0.02 && a.y < 0.98, 'ponto fora do quadro', onde, id);
    if (id === 'V' && e.modo === 'exterior') confere(dist(a.p, [C, C]) > A.R + 5, 'V de fora está dentro', onde);
    else {
      confere(perto(dist(a.p, [C, C]), A.R, 1e-6), 'ponto fora da circunferência', onde, id);
      confere(
        Number.isInteger(a.grau) &&
          dist(a.p, [C + A.R * Math.cos((a.grau * Math.PI) / 180), C - A.R * Math.sin((a.grau * Math.PI) / 180)]) < 1e-6,
        'grau dito pela alça',
        onde,
        id,
      );
    }
  }
  const letra = (t) => d.textos.find((x) => x.cls === 'lbl' && x.t === t)?.p;
  const conta = limpo(l.conta);

  // cordas que não se cruzam: só o aviso e a regra geral
  if (e.modo === 'interior') {
    const [c1, c2] = d.linhas('chord');
    const lado = (a, b, p) => Math.sign((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]));
    const cruzam = lado(P.A, P.B, P.C) !== lado(P.A, P.B, P.D) && lado(P.C, P.D, P.A) !== lado(P.C, P.D, P.B);
    confere(dist(c1[0], P.A) + dist(c1[1], P.B) + dist(c2[0], P.C) + dist(c2[1], P.D) < 0.4, 'cordas do interior', onde);
    confere(!!l.dica === !cruzam, 'aviso das cordas', onde);
    if (!cruzam)
      return confere(!/\d°/.test(conta) && !d.cunha.length && !d.textos.some((t) => t.cls !== 'lbl'), 'medida sem ângulo', onde);
  } else confere(!l.dica, 'aviso fora de hora', onde);

  // ---- os números da conta, refeitos com o que está escrito
  const n = [...conta.matchAll(/(\d+(?:,\d+)?)°/g)].map((m) => num(m[1]));
  const res = n.at(-1);
  const molde = {
    central: /^α = arco AB = [\d,]+°$/,
    inscrito: /^α = ½ · arco AB = ½ · [\d,]+° = [\d,]+°$/,
    segmento: /^α = ½ · arco VA = ½ · [\d,]+° = [\d,]+°$/,
    interior: /^α = ½ · \( arco AC \+ arco BD \) = ½ · \([\d,]+° \+ [\d,]+°\) = [\d,]+°$/,
    exterior: /^α = ½ · \( arco BD − arco AC \) = ½ · \([\d,]+° − [\d,]+°\) = [\d,]+°$/,
  }[e.modo];
  confere(molde.test(conta), 'conta fora do molde', conta, onde);
  const [x, y] = n;
  const certo = { central: x, inscrito: x / 2, segmento: x / 2, interior: (x + y) / 2, exterior: (x - y) / 2 }[e.modo];
  confere(certo === res, 'a conta escrita não fecha', conta, onde);
  confere(n.slice(0, -1).every(Number.isInteger) && Number.isInteger(res * 2), 'arco que não é inteiro', conta, onde);

  // ---- o ângulo e os arcos, pelo desenho
  let V = P.V;
  let lados;
  let arcos; // [números da conta, curva, ponta 1, ponta 2, pontos por onde não passa]
  const ver = e.ver.arcos;
  if (e.modo === 'central') {
    V = [C, C];
    lados = [P.A, P.B];
    arcos = [[x, d.arcoA[0], P.A, P.B, []]];
    confere(res <= 180, 'central maior que 180°', onde);
  } else if (e.modo === 'inscrito') {
    lados = [P.A, P.B];
    arcos = [[x, d.arcoA[0], P.A, P.B, [P.V]]];
  } else if (e.modo === 'segmento') {
    const [[t1, t2]] = d.linhas('tangent');
    const t = letra('t');
    lados = [dist(t1, t) < dist(t2, t) ? t1 : t2, P.A];
    confere(perto(angulo(V, t1, [C, C]), 90, 0.1) && desvio(V, t1, t2) < 0.1, 'a tangente não é tangente', onde);
    arcos = [[x, d.arcoA[0], P.V, P.A, []]];
    // o arco fica do lado do ângulo: o meio dele e o lado t estão no mesmo lado da corda
    if (ver && x > 8 && x < 352) {
      const m = d.arcoA[0][d.arcoA[0].length >> 1];
      const lado = (p) => (P.A[0] - V[0]) * (p[1] - V[1]) - (P.A[1] - V[1]) * (p[0] - V[0]);
      confere(Math.sign(lado(m)) === Math.sign(lado(lados[0])), 'arco do outro lado da corda', onde);
    }
  } else if (e.modo === 'interior') {
    V = d.pontos[0];
    confere(d.pontos.length === 1 && desvio(V, P.A, P.B) < 0.15 && desvio(V, P.C, P.D) < 0.15, 'V fora do cruzamento', onde);
    // o ângulo entre as cordas: as direções não dependem do V arredondado
    const o = [P.B[0] + (P.C[0] - P.D[0]), P.B[1] + (P.C[1] - P.D[1])];
    confere(perto(angulo(P.B, P.A, o), res, 1e-4), 'ângulo entre as cordas', conta, onde);
    lados = [P.A, P.C];
    arcos = [
      [x, d.arcoA[0], P.A, P.C, [P.B, P.D]],
      [y, d.arcoB[0], P.B, P.D, [P.A, P.C]],
    ];
  } else {
    // as secantes, com as letras do desenho: A e C perto de V, B e D longe
    const raios = d.linhas('ray').map((r) => r[1]);
    const alvo = { A: null, B: raios[0], C: null, D: raios[1] };
    for (const [n1, n2, id] of [
      ['A', 'B', 'A'],
      ['C', 'D', 'C'],
    ]) {
      const naReta = [...d.pegas, ...d.pontos, ...raios].filter(
        (q) => desvio(q, V, alvo[n2]) < 0.2 && perto(dist(q, [C, C]), A.R, 0.2),
      );
      alvo[n1] = naReta.reduce((m, q) => (dist(q, V) < dist(m, V) ? q : m));
      confere(dist(alvo[n1], V) <= dist(alvo[n2], V) + 0.2, 'o ponto próximo está longe', onde);
      const tangente = dist(alvo[n1], alvo[n2]) < 0.2;
      confere(tangente === perto(angulo(alvo[n2], V, [C, C]), 90, 0.4), 'tangente ou secante', onde);
      confere(tangente ? !!letra(`${n1} = ${n2}`) : !!letra(n1) && !!letra(n2), 'faltou a letra do ponto', onde, n1);
      if (!tangente) for (const k of [n1, n2]) confere(dist(letra(k), alvo[k]) < 52, 'letra longe do ponto', onde, k);
      confere(tangente === l.legenda.some(([, t]) => /tangente/.test(t) && t.includes(`V${n1}`)), 'aviso da tangente', onde);
      const dita = alca[id].nome.match(/Ponto (\w)/)[1];
      confere(tangente || dist(alvo[dita], P[id]) < 0.2, 'nome da alça não é o do desenho', onde, dita);
      confere(desvio(P[id], V, alvo[n2]) < 0.2, 'a alça saiu da secante', onde, id);
    }
    lados = [alvo.B, alvo.D];
    const outros = (k) => (dist(alvo.A, alvo.B) < 0.2 || dist(alvo.C, alvo.D) < 0.2 ? [] : k);
    arcos = [
      [x, d.arcoB[0], alvo.B, alvo.D, outros([alvo.A, alvo.C])],
      [y, d.arcoA[0], alvo.A, alvo.C, outros([alvo.B, alvo.D])],
    ];
    if (dist(alvo.A, alvo.B) < 0.2 && dist(alvo.C, alvo.D) < 0.2)
      confere(x + y === 360, 'duas tangentes: os arcos completam a volta', conta, onde);
  }
  confere(
    perto(angulo(V, ...lados), res, e.modo === 'interior' ? 0.2 + 12 / Math.min(dist(V, P.A), dist(V, P.C)) : 0.2),
    'ângulo do desenho',
    angulo(V, ...lados),
    conta,
    onde,
  );
  confere(d.arcoA.length + d.arcoB.length === (ver ? arcos.length : 0), 'arcos a mais ou a menos', onde);
  if (ver)
    for (const [v, c, p, q, fora] of arcos) {
      confere(perto(medeArco(c), v, 0.35 + v / 90), 'comprimento do arco', medeArco(c), v, onde);
      confere(
        ponta(c, p) && ponta(c, q) && c.every((z) => perto(dist(z, [C, C]), A.R, 0.1)),
        'arco entre os pontos errados',
        onde,
      );
      confere(
        !fora.some((f) => dist(f, p) > 6 && dist(f, q) > 6 && passa(c, f)),
        'o arco passa pelo ponto que devia evitar',
        onde,
      );
    }
  // ---- a cunha abre o ângulo certo, no vértice certo
  const cu = d.cunha[0];
  const r = dist(cu[0], cu[1]);
  confere(
    d.cunha.length === 1 && dist(cu[0], V) < 0.15 && perto(angulo(cu[0], cu[1], cu.at(-1)), res, 0.8),
    'cunha do ângulo',
    onde,
  );
  confere(
    cu.slice(1).every((z) => perto(dist(z, cu[0]), r, 0.3)),
    'cunha torta',
    onde,
  );

  // ---- as medidas escritas no desenho
  const de = (cls) => d.textos.filter((t) => t.cls === cls);
  if (!e.ver.medidas) confere(!de('anglbl').length && !de('arclbl').length, 'medida com as medidas desligadas', onde);
  else {
    confere(de('anglbl').length === 1 && num(de('anglbl')[0].t.slice(0, -1)) === res, 'ângulo escrito no desenho', onde);
    confere(de('arclbl').length === arcos.length, 'medidas de arco no desenho', onde);
    const cores = e.modo === 'exterior' ? ['arcB', 'arcA'] : ['arcA', 'arcB'];
    arcos.forEach(([v], i) => {
      const t = de('arclbl').find((z) => z.cor.includes(`${cores[i]}-t`));
      confere(t?.t === `${v}°`, 'medida do arco no desenho', t?.t, v, onde);
      if (ver && t) {
        const longe = (c) => Math.min(...c.map((z) => dist(z, t.p)));
        confere(longe(arcos[i][1]) < 100, 'medida longe do arco dela', onde, t.t);
      }
    });
  }
  // ---- letras: cada ponto com a sua, tudo dentro do quadro e sem atropelo
  if (e.modo !== 'exterior')
    for (const id in P) confere(letra(id) && dist(letra(id), P[id]) < 60, 'letra longe do ponto', onde, id);
  if (e.modo === 'interior') confere(letra('V') && dist(letra('V'), V) < 40, 'letra de V', onde);
  if (e.modo === 'central') confere(letra('O') && dist(letra('O'), V) < 24, 'letra de O', onde);
  confere(
    d.textos.every((t) => t.p[0] > 6 && t.p[0] < A.LADO - 6 && t.p[1] > 6 && t.p[1] < A.LADO - 6),
    'texto fora do quadro',
    onde,
  );
  atropelos.total++;
  if (
    d.textos.some((t, i) =>
      d.textos
        .slice(i + 1)
        .some((u) => Math.abs(t.p[0] - u.p[0]) < (t.t.length + u.t.length) * 3.6 && Math.abs(t.p[1] - u.p[1]) < 11),
    )
  )
    atropelos.n++;
  confere(
    l.legenda.every(([c]) => ['', 'angle', 'arcA', 'arcB'].includes(c)),
    'cor da legenda',
    onde,
  );
}
const atropelos = { n: 0, total: 0 };

// ---- figuras sorteadas, montadas pelo link (com pontos vizinhos e quase tangentes de propósito)
const LETRA = { central: 'c', inscrito: 'i', segmento: 's', interior: 'n', exterior: 'x' };
const QUANTOS = { central: 2, inscrito: 3, segmento: 2, interior: 4, exterior: 2 };
const deFora = () => {
  for (;;) {
    const v = [sorte(-212, 212), sorte(-212, 212)];
    if (Math.hypot(...v) >= 186) return v;
  }
};
function sorteia(modo) {
  const g = [];
  while (g.length < QUANTOS[modo]) {
    const novo = g.length && !sorte(0, 3) ? (um(g) + um([-2, -1, 1, 2, 180, 90]) + 360) % 360 : sorte(0, 359);
    if (!g.includes(novo)) g.push(novo);
  }
  let v = [];
  if (modo === 'exterior') {
    v = deFora();
    if (!sorte(0, 2)) {
      // perto da tangência
      const t = Math.round(((Math.atan2(v[1], v[0]) + um([1, -1]) * Math.acos(A.R / Math.hypot(...v))) * 180) / Math.PI);
      g[0] = (t + sorte(-2, 2) + 720) % 360;
    }
  }
  const o = um(['', '', '&o=am', '&o=g', '&o=0', '&o=m', '&o=a']);
  return `t=${modo}&${LETRA[modo]}=${[...v, ...g].join('_')}${o}`;
}
let recusadas = 0;
for (const modo of A.MODOS)
  for (let i = 0; i < casos(modo === 'exterior' ? 2600 : 1300); i++) {
    const texto = sorteia(modo);
    const e = A.doLink(texto);
    const lido = Object.values(e.p[modo]).flat().join('_');
    const pedido = new URLSearchParams(texto).get(LETRA[modo]);
    if (lido !== pedido) {
      // só o exterior pode recusar uma figura: quando as retas não formam ângulo
      if (modo === 'exterior') recusadas++;
      else confere(false, 'link bom recusado', texto);
      continue;
    }
    figura(e);
    const volta = A.doLink(A.paraLink(e));
    confere(JSON.stringify(volta) === JSON.stringify(e), 'o link não devolve a figura', texto, A.paraLink(e));
  }
confere(recusadas < casos(2600) * 0.3, 'figuras demais recusadas no exterior', recusadas);
confere(atropelos.n < atropelos.total * 0.01, 'textos atropelados', atropelos);

// ---- a figura de abertura de cada aba, com todas as opções
for (const modo of A.MODOS)
  for (let i = 0; i < 8; i++) {
    const e = A.novo();
    e.modo = modo;
    e.ver = { arcos: !(i & 1), medidas: !(i & 2), grade: !!(i & 4) };
    figura(e);
    confere(!A.leitura(e).dica, 'abre sem ângulo', modo);
    confere(/grid-line/.test(A.desenho(e)) === e.ver.grade, 'grade', modo);
    confere(JSON.stringify(A.doLink(A.paraLink(e))) === JSON.stringify(e), 'link da abertura', modo);
  }
confere(A.paraLink(A.novo()) === 't=central', 'link da abertura limpo', A.paraLink(A.novo()));

// ---- arrastar e teclado
for (let i = 0; i < casos(1500); i++) {
  const e = A.doLink(sorteia(um(A.MODOS)));
  const modo = e.modo;
  const antes = structuredClone(e);
  const id = um(Object.keys(e.p[modo]));
  const livre = modo === 'exterior' && id === 'V';
  const xy = sorte(0, 9) ? [Math.random() * 640 - 320, Math.random() * 640 - 320] : [0, 0];
  const mudou = A.leva(e, id, xy);
  confere(mudou === (JSON.stringify(e) !== JSON.stringify(antes)), 'leva diz que mudou', estado(antes), id, xy);
  for (const m of A.MODOS)
    for (const k in e.p[m])
      if (m !== modo || k !== id) confere(String(e.p[m][k]) === String(antes.p[m][k]), 'mexeu noutro ponto', estado(antes), id);
  if (Math.hypot(...xy) < 1 && !livre) confere(!mudou, 'no centro não há direção', estado(antes), id);
  if (mudou && !livre) {
    // o grau novo é o mais perto da direção do dedo
    const alvo = angulo([0, 0], xy, [Math.cos((e.p[modo][id] * Math.PI) / 180), Math.sin((e.p[modo][id] * Math.PI) / 180)]);
    confere(alvo <= 0.5 + 1e-6, 'o ponto não seguiu o dedo', estado(antes), id, xy, alvo);
  }
  if (mudou && livre) {
    const v = A.alcas(e)[0];
    const lugar = [v.x * A.LADO - C, C - v.y * A.LADO];
    if (Math.hypot(...xy) > 186 && Math.max(...xy.map(Math.abs)) < 212)
      confere(dist(lugar, xy) < 18, 'V longe do dedo', estado(antes), xy, lugar);
  }
  confere(
    new Set(Object.values(e.p[modo]).map(String)).size === Object.keys(e.p[modo]).length,
    'dois pontos no mesmo lugar',
    estado(e),
  );
  figura(e);

  const [dx, dy] = um([
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]);
  const muito = !sorte(0, 2);
  const f = structuredClone(e);
  const andou = A.anda(f, id, dx, dy, muito);
  if (!livre) {
    const passo = (dx + dy) * (muito ? 10 : 1);
    const quer = (e.p[modo][id] + passo + 360) % 360;
    const ocupado = Object.entries(e.p[modo]).some(([k, v]) => k !== id && v === quer);
    if (modo !== 'exterior')
      confere(
        andou &&
          (ocupado
            ? f.p[modo][id] === (quer + dx + dy + 360) % 360 || modo === 'interior' || modo === 'inscrito'
            : f.p[modo][id] === quer),
        'a seta andou errado',
        estado(e),
        id,
        passo,
      );
    else if (andou)
      confere(
        Math.sign(((f.p[modo][id] - e.p[modo][id] + 540) % 360) - 180) === dx + dy,
        'a seta foi para o outro lado',
        estado(e),
        id,
      );
  }
  if (andou) figura(f);
}
// segurando a seta, o ponto dá a volta toda e nunca trava num vizinho
for (const modo of A.MODOS.slice(0, 4))
  for (const id of Object.keys(A.novo().p[modo])) {
    const e = A.novo();
    e.modo = modo;
    const vistos = new Set();
    for (let i = 0; i < 360; i++) if (A.anda(e, id, 1, 0)) vistos.add(e.p[modo][id]);
    confere(vistos.size === 361 - Object.keys(e.p[modo]).length, 'a seta travou no caminho', modo, id, vistos.size);
  }
// o V de fora anda para o lado da seta
for (const [dx, dy] of [
  [1, 0],
  [-1, 0],
  [0, 1],
  [0, -1],
]) {
  const e = A.doLink('t=exterior&x=190_60_35_350');
  const de = A.alcas(e)[0];
  for (let i = 0; i < 4; i++) A.anda(e, 'V', dx, dy);
  const ate = A.alcas(e)[0];
  confere(
    dx ? Math.sign(ate.x - de.x) === dx : Math.sign(de.y - ate.y) === dy,
    'V andou para o lado errado',
    dx,
    dy,
    e.p.exterior,
  );
}
{
  const e = A.doLink('t=inscrito&i=100_10_230&c=5_9');
  A.recomeca(e);
  confere(A.paraLink(e) === 't=inscrito&c=5_9', 'reiniciar mexe só na aba aberta', A.paraLink(e));
}

// ---- com os pontos na tangência, os lados viram tangentes e os dois arcos completam a volta
let tangentes = 0;
for (let i = 0; i < casos(300); i++) {
  const v = deFora();
  const meio = (Math.atan2(v[1], v[0]) * 180) / Math.PI;
  const abre = (Math.acos(A.R / Math.hypot(...v)) * 180) / Math.PI;
  if (abre < 25) continue;
  const g = [1, -1].map((s) => (Math.round(meio + s * abre) + 360) % 360);
  const e = A.doLink(`t=exterior&x=${v.join('_')}_${g.join('_')}`);
  if (e.p.exterior.A !== g[0]) continue;
  tangentes++;
  confere(
    /VA e VC são tangentes/.test(
      A.leitura(e)
        .legenda.map((x) => x[1])
        .join(),
    ),
    'não chegou às duas tangentes',
    estado(e),
  );
  figura(e);
}
confere(tangentes > casos(300) * 0.7, 'duas tangentes quase nunca aparecem', tangentes);

// ---- links estragados abrem a figura de início
const inicio = JSON.stringify(A.novo());
for (const t of [
  '',
  't=',
  't=nada',
  't=__proto__',
  'c=1',
  'c=1_1',
  'c=1_2_3',
  'c=360_2',
  'c=-1_2',
  'c=1,5_2',
  'c=a_b',
  'i=1_2',
  'i=1_2_2',
  'n=1_2_3',
  'x=0_0_10_20',
  'x=999_0_10_20',
  'x=206_124_44',
  'x=206_124_44_44',
  'x=206_124_44_400',
  'x=100_100_44_18',
  'x=216_60_40_350',
  'constructor=1',
])
  confere(JSON.stringify(A.doLink(t)) === inicio, 'link estragado', t);

R.fim(`${mil(feitas)} conferências em ${mil(atropelos.total)} figuras`);
