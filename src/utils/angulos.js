/* ==========================================================================
   ÂNGULOS NA CIRCUNFERÊNCIA — as contas, os textos, o desenho e o link da
   ferramenta /ferramentas/angulos-circunferencia.

   Nada aqui toca na página: tudo recebe o estado `e` (ver novo()) e devolve
   número, texto ou SVG. É o que deixa o testes/angulos.test.mjs conferir o
   que o aluno lê.

   Todo ponto da circunferência fica em grau inteiro. Assim os arcos são
   inteiros, a metade deles termina em ,0 ou ,5 e a conta escrita fecha
   exatamente — com medidas arredondadas, ½ · 53,1° sairia 26,5°.

   As coordenadas têm a origem no centro, o y para cima e o raio R.
   ========================================================================== */

export const LADO = 520, R = 170;            // o quadro (viewBox) e o raio
const CENTRO = LADO / 2;
const BORDA = 212, FOLGA = 14;               // até onde vai o vértice de fora, e o mínimo entre ele e a circunferência

export const MODOS = ['central', 'inscrito', 'segmento', 'interior', 'exterior'];
export const novo = () => ({
  modo: 'central',
  /* Os ângulos de cada ponto, em graus. No exterior, V é livre ([x, y]) e A e C
     são os pontos que se seguram; os outros dois saem das secantes. */
  p: {
    central: { A: 60, B: 160 },
    inscrito: { V: 120, A: 10, B: 230 },
    segmento: { V: 200, A: 35 },
    interior: { A: 70, B: 250, C: 150, D: 340 },
    exterior: { V: [206, 152], A: 51, C: 21 },
  },
  ver: { arcos: true, medidas: true, grade: false },
});
export const recomeca = (e) => { e.p[e.modo] = novo().p[e.modo]; };

/* ---------- ângulos e pontos ---------- */
const rad = (g) => (g * Math.PI) / 180, graus = (r) => (r * 180) / Math.PI;
export const norm = (a) => ((a % 360) + 360) % 360;
export const ponto = (a, r = R) => [r * Math.cos(rad(a)), r * Math.sin(rad(a))];
export const anguloDe = ([x, y]) => norm(graus(Math.atan2(y, x)));
const dist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
const volta = (de, ate) => norm(ate - de);                           // de um ponto a outro, no sentido anti-horário
const entre = (x, de, ate) => { const v = volta(de, x); return v > 0 && v < volta(de, ate); };
/* O arco de p a q que não passa pelos pontos de `fora`: { ini, vao }. */
const arco = (p, q, fora) => (fora.some((x) => entre(x, p, q)) ? { ini: q, vao: volta(q, p) } : { ini: p, vao: volta(p, q) });

/* A reta que passa pelos pontos a e b da circunferência, como x·cos m + y·sen m = d.
   Com a = b, a mesma conta dá a tangente. */
const reta = (a, b) => [...ponto((a + b) / 2, 1), R * Math.cos(rad((a - b) / 2))];
function cruza(r, s) {
  const d = r[0] * s[1] - r[1] * s[0];
  return Math.abs(d) < 1e-9 ? null : [(r[2] * s[1] - r[1] * s[2]) / d, (r[0] * s[2] - r[2] * s[0]) / d];
}
/* Onde a reta que passa por V e pelo ponto a encontra de novo a circunferência. */
function outro(V, a) {
  const p = ponto(a), dx = p[0] - V[0], dy = p[1] - V[1], k = (-2 * (p[0] * dx + p[1] * dy)) / (dx * dx + dy * dy);
  return anguloDe([p[0] + k * dx, p[1] + k * dy]);
}

/* O excêntrico exterior. V fica onde o aluno o põe, e o segundo ponto de cada secante
   vai ao grau inteiro que menos tira V do lugar (em geral, 1 ou 2 px). A até 3° da
   tangência, a reta vira a própria tangente. Devolve null onde não há ângulo. */
function secantes({ V, A, C }) {
  const opcoes = (a) => { const b = outro(V, a), f = Math.floor(b); return Math.min(volta(a, b), volta(b, a)) <= 3 ? [a] : [norm(f), norm(f + 1)]; };
  let melhor = null;
  for (const B of opcoes(A)) for (const D of opcoes(C)) {
    const Q = cruza(reta(A, B), reta(C, D));
    if (!Q || Math.hypot(...Q) < R + 6 || Math.abs(Q[0]) > BORDA + 12 || Math.abs(Q[1]) > BORDA + 12) continue;
    const [a, b] = [A, B].sort((m, n) => dist(ponto(m), Q) - dist(ponto(n), Q));
    const [c, d] = [C, D].sort((m, n) => dist(ponto(m), Q) - dist(ponto(n), Q));
    if (a === c || b === d) continue;
    let perto = arco(a, c, [b, d]), longe = arco(b, d, [a, c]);
    if (a === b && c === d) { perto = volta(a, c) < 180 ? { ini: a, vao: volta(a, c) } : { ini: c, vao: volta(c, a) }; longe = { ini: norm(perto.ini + perto.vao), vao: 360 - perto.vao }; }
    const ang = (longe.vao - perto.vao) / 2, erro = dist(Q, V);
    if (ang >= 3 && erro <= 16 && (!melhor || erro < melhor.erro)) melhor = { V: Q, a, b, c, d, perto, longe, ang, erro };
  }
  return melhor;
}
/* Dois pontos nunca ficam no mesmo lugar: sem eles separados não há ângulo. */
function vale(modo, p) {
  if (modo === 'exterior') return p.A !== p.C && !!secantes(p);
  const l = Object.values(p);
  return new Set(l).size === l.length;
}

/* ---------- mexer nos pontos ---------- */
const prende = ([x, y]) => {
  const caixa = (n) => Math.max(-BORDA, Math.min(BORDA, n));
  let V = [caixa(x), caixa(y)], r = Math.hypot(...V);
  if (!r) { V = [1, 0]; r = 1; }
  if (r < R + FOLGA) V = V.map((n) => (n * (R + FOLGA)) / r);
  return V.map(Math.round);
};
/** Leva o ponto `id` para a direção (ou o lugar, no caso do V de fora) de [x, y]. Devolve se algo mudou. */
export function leva(e, id, xy) {
  if (e.modo === 'exterior' && id === 'V') return muda(e, id, prende(xy));
  return Math.hypot(...xy) > 1 && muda(e, id, norm(Math.round(anguloDe(xy))));      // bem no centro não há direção
}
function muda(e, id, valor) {
  const p = { ...e.p[e.modo], [id]: valor };
  if (String(valor) === String(e.p[e.modo][id]) || !vale(e.modo, p)) return false;
  e.p[e.modo] = p;
  return true;
}
/** As setas: 1° por vez na circunferência (→ e ↑ no sentido anti-horário) e 4 px no V de fora. */
export function anda(e, id, dx, dy, muito) {
  const v = e.p[e.modo][id];
  // onde outro ponto já está, passa por cima dele
  for (let i = 0; i < 24; i++) {
    const n = (muito ? 10 : 1) + i, k = (muito ? 20 : 4) + 2 * i;
    if (Array.isArray(v) ? muda(e, id, prende([v[0] + dx * k, v[1] + dy * k])) : muda(e, id, norm(v + (dx + dy) * n))) return true;
  }
  return false;
}

/* ---------- textos ---------- */
export const fmt = (g) => `${String(g).replace('.', ',')}°`;
const tok = (c, t) => `<span class="tok ${c}">${t}</span>`;
const op = (t) => tok('op', t);
const ALFA = tok('ang', 'α'), META = `${op('=')}${op('½ ·')}`;

/** Tudo o que a figura do momento tem: o vértice, os lados, os arcos, o ângulo, a conta e a legenda. */
export function leitura(e) {
  const p = e.p[e.modo];
  if (e.modo === 'central') {
    const v = volta(p.A, p.B), A = v <= 180 ? { ini: p.A, vao: v } : { ini: p.B, vao: 360 - v };
    return {
      V: [0, 0], lados: [ponto(p.A), ponto(p.B)], ang: A.vao, arcos: [{ ...A, cor: 'arcA' }],
      conta: `${ALFA}${op('=')}${tok('arcA', 'arco AB')}${op('=')}${tok('res', fmt(A.vao))}`,
      legenda: [['angle', 'α — ângulo central'], ['arcA', 'arco AB']],
    };
  }
  if (e.modo === 'inscrito' || e.modo === 'segmento') {
    const insc = e.modo === 'inscrito', A = insc ? arco(p.A, p.B, [p.V]) : { ini: p.V, vao: volta(p.V, p.A) }, nome = insc ? 'arco AB' : 'arco VA';
    const V = ponto(p.V), t = ponto(p.V + 90, 150);                  // a tangente, para o lado do arco
    return {
      V, lados: [insc ? ponto(p.A) : [V[0] + t[0], V[1] + t[1]], ponto(insc ? p.B : p.A)], ang: A.vao / 2, arcos: [{ ...A, cor: 'arcA' }],
      conta: `${ALFA}${META}${tok('arcA', nome)}${op('=')}${op(`½ · ${fmt(A.vao)}`)}${op('=')}${tok('res', fmt(A.vao / 2))}`,
      legenda: insc
        ? [['angle', 'α — ângulo inscrito (vértice V)'], ['arcA', 'arco AB que V enxerga']]
        : [['angle', 'α — ângulo entre a tangente t e a corda VA'], ['arcA', 'arco VA entre as duas']],
    };
  }
  const dois = (x, y, s, X, Y, ang) =>
    `${ALFA}${META}${op('(')}${tok(X, x[0])}${op(s)}${tok(Y, y[0])}${op(')')}${op('=')}${op(`½ · (${fmt(x[1])} ${s} ${fmt(y[1])})`)}${op('=')}${tok('res', fmt(ang))}`;
  if (e.modo === 'interior') {
    if (entre(p.C, p.A, p.B) === entre(p.D, p.A, p.B))
      return {
        dica: 'Arraste os pontos para que as cordas AB e CD se cruzem dentro do círculo.', arcos: [],
        conta: op('α = ½ · (arco AC + arco BD)'), legenda: [['arcA', 'arco AC'], ['arcB', 'arco BD']],
      };
    const x = arco(p.A, p.C, [p.B, p.D]), y = arco(p.B, p.D, [p.A, p.C]), ang = (x.vao + y.vao) / 2;
    return {
      V: cruza(reta(p.A, p.B), reta(p.C, p.D)), lados: [ponto(p.A), ponto(p.C)], ang, arcos: [{ ...x, cor: 'arcA' }, { ...y, cor: 'arcB' }],
      conta: dois(['arco AC', x.vao], ['arco BD', y.vao], '+', 'arcA', 'arcB', ang),
      legenda: [['angle', 'α — ângulo em V'], ['arcA', 'arco AC (que o ângulo enxerga)'], ['arcB', 'arco BD (oposto pelo vértice)']],
    };
  }
  const s = secantes(p), tan = [s.a === s.b && 'VA', s.c === s.d && 'VC'].filter(Boolean);
  return {
    ...s, lados: [ponto(s.b), ponto(s.d)], arcos: [{ ...s.longe, cor: 'arcB' }, { ...s.perto, cor: 'arcA' }],
    conta: dois(['arco BD', s.longe.vao], ['arco AC', s.perto.vao], '−', 'arcB', 'arcA', s.ang),
    legenda: [['angle', 'α — ângulo no vértice externo V'], ['arcB', 'arco BD (distante)'], ['arcA', 'arco AC (próximo)'],
      ...(tan.length ? [['', `${tan.join(' e ')} ${tan.length > 1 ? 'são tangentes: em cada uma, os dois pontos viram um só' : `é tangente: ${tan[0] === 'VA' ? 'A e B' : 'C e D'} são o mesmo ponto`}`]] : [])],
  };
}

/** Os pontos de pegar, com o lugar em fração do quadro. No exterior, o nome segue a letra do desenho. */
export function alcas(e) {
  const p = e.p[e.modo], s = e.modo === 'exterior' ? secantes(p) : null, no = ([x, y]) => ({ x: (CENTRO + x) / LADO, y: (CENTRO - y) / LADO });
  return Object.keys(p).map((id) => {
    if (s && id === 'V') return { id, ...no(s.V), livre: true, nome: 'Vértice V, fora do círculo' };
    const letra = !s ? id : id === 'A' ? (p.A === s.a ? 'A' : 'B') : p.C === s.c ? 'C' : 'D';
    return { id, ...no(ponto(p[id])), grau: p[id], nome: `${letra === 'V' ? 'Vértice' : 'Ponto'} ${letra} na circunferência` };
  });
}

/* ---------- desenho ---------- */
const n1 = (v) => +v.toFixed(1) + 0;
const X = (p) => n1(CENTRO + p[0]), Y = (p) => n1(CENTRO - p[1]);
const soma = (p, q, k = 1) => [p[0] + q[0] * k, p[1] + q[1] * k];
const rumo = (p, q) => { const d = dist(p, q) || 1; return [(q[0] - p[0]) / d, (q[1] - p[1]) / d]; };
const curva = (centro, r, ini, vao) => {
  const n = Math.max(2, Math.ceil(Math.abs(vao) / 2));
  return Array.from({ length: n + 1 }, (_, i) => soma(centro, ponto(ini + (vao * i) / n, r))).map((q) => `${X(q)} ${Y(q)}`);
};

/** O miolo do <svg>. */
export function desenho(e) {
  const l = leitura(e), p = e.p[e.modo], s = [];
  const linha = (a, b, cls) => s.push(`<line x1="${X(a)}" y1="${Y(a)}" x2="${X(b)}" y2="${Y(b)}" class="${cls}"/>`);
  const texto = (q, t, cls) => s.push(`<text x="${X(q)}" y="${Y(q)}" class="${cls} halo" text-anchor="middle" dominant-baseline="central">${t}</text>`);
  if (e.ver.grade) for (let i = 40 - CENTRO; i < CENTRO; i += 40) { linha([i, CENTRO], [i, -CENTRO], 'grid-line'); linha([-CENTRO, i], [CENTRO, i], 'grid-line'); }
  s.push(`<circle cx="${CENTRO}" cy="${CENTRO}" r="${R}" class="c-stroke"/>`);
  if (e.ver.arcos) for (const a of l.arcos) s.push(`<path d="M${curva([0, 0], R, a.ini, a.vao).join(' L')}" class="${a.cor}"/>`);

  if (e.modo === 'interior') { linha(ponto(p.A), ponto(p.B), 'chord'); linha(ponto(p.C), ponto(p.D), 'chord'); }
  else if (e.modo === 'segmento') { linha(l.lados[0], soma(l.V, soma(l.V, l.lados[0], -1)), 'tangent'); linha(l.V, l.lados[1], 'chord'); }
  else for (const q of l.lados) linha(l.V, q, 'ray');

  // cada texto tem os lugares onde pode ficar, do melhor para o pior; quem vem antes escolhe primeiro
  const nomes = [], medidas = [], pontos = alcas(e).map((a) => [a.x * LADO - CENTRO, CENTRO - a.y * LADO, 11]);
  const bolinha = (q) => { pontos.push([...q, 4]); s.push(`<circle cx="${X(q)}" cy="${Y(q)}" r="4" class="center-dot"/>`); };
  const nome = (t, ...opcoes) => nomes.push([t, 'lbl', opcoes]);
  const naBorda = (g, t) => nome(t, ...[24, 40, 56].map((d) => ponto(g, R + d)), ponto(g + 6, R + 26), ponto(g - 6, R + 26));

  let meio = [0, 1];                                                 // a direção da bissetriz
  if (l.V) {
    const a1 = anguloDe(rumo(l.V, l.lados[0])), a2 = anguloDe(rumo(l.V, l.lados[1])), v = volta(a1, a2), ini = v <= 180 ? a1 : a2, vao = v <= 180 ? v : 360 - v;
    s.push(`<path d="M${X(l.V)} ${Y(l.V)} L${curva(l.V, e.modo === 'interior' ? 26 : 32, ini, vao).join(' L')} Z" class="wedge"/>`);
    meio = ponto(ini + vao / 2, 1);
    // quanto menor o ângulo, mais longe do vértice cabe a medida
    const longe = Math.min(120, Math.max(l.ang % 1 ? 56 : 50, 24 / Math.tan(rad(l.ang / 2))));
    if (e.ver.medidas) medidas.push([fmt(l.ang), 'anglbl', [longe, longe + 16, longe + 34, longe + 54, -42, -58, longe + 80].map((k) => soma(l.V, meio, k))]);
  }
  if (e.ver.medidas) l.arcos.forEach((a, i) => {
    // o arco próximo fica entre as secantes, onde está o ângulo: a medida dele vai para dentro
    const raios = e.modo === 'exterior' && i === 1 ? [R - 26, R - 42, R - 58, R - 78, R - 98] : [R + 32, R + 50, R + 66, R - 26];
    medidas.push([fmt(a.vao), `arclbl ${a.cor}-t`, raios.flatMap((r) => [0.5, 0.35, 0.65].map((f) => ponto(a.ini + a.vao * f, r)))]);
  });

  if (e.modo === 'exterior') {
    // os nomes ficam do lado de fora do ângulo
    const lado = (q, r) => { const u = rumo(l.V, q), w = rumo(l.V, r), t = [-u[1], u[0]]; return t[0] * w[0] + t[1] * w[1] > 0 ? [-t[0], -t[1]] : t; };
    const aoLado = (q, d, t) => nome(t, ...[21, 34, -21, -34, 48, -48].map((k) => soma(q, d, k)), soma(q, rumo([0, 0], q), 24));
    for (const [n1_, n2_, a, b, outra] of [['A', 'B', l.a, l.b, l.d], ['C', 'D', l.c, l.d, l.b]]) {
      const d = lado(ponto(b), ponto(outra));
      for (const g of new Set([a, b])) if (g !== p.A && g !== p.C) bolinha(ponto(g));
      aoLado(ponto(a), d, a === b ? `${n1_} = ${n2_}` : n1_);
      if (a !== b) aoLado(ponto(b), d, n2_);
    }
    const d = lado(ponto(l.b), ponto(l.d));
    nome('V', soma(l.V, d, 22), soma(l.V, d, -22), soma(l.V, meio, -22));
  } else {
    for (const id in p) naBorda(p[id], id);
    if (e.modo === 'segmento') nome('t', soma(l.lados[0], rumo(l.V, l.lados[0]), 14));
    if (e.modo === 'central') { bolinha([0, 0]); nome('O', soma([0, 0], meio, -20)); }
    if (e.modo === 'interior' && l.V) {
      const d = [-meio[1], meio[0]]; bolinha(l.V);
      nome('V', soma(l.V, meio, -20), soma(l.V, d, 20), soma(l.V, d, -20), soma(l.V, meio, -34), soma(l.V, d, 34), soma(l.V, d, -34));
    }
  }

  const postos = [];
  for (const [t, cls, opcoes] of [...nomes, ...medidas]) {
    const w = (cls === 'lbl' ? 12 : 11.5) * t.length * 0.5;             // com o corpo maior, o do celular
    const livre = ([x, y]) => Math.abs(x) + w < CENTRO && Math.abs(y) + 10 < CENTRO
      && postos.every((q) => Math.abs(q[0] - x) > w + q[2] || Math.abs(q[1] - y) > 18)
      && pontos.every((q) => Math.hypot(Math.max(0, Math.abs(q[0] - x) - w), Math.max(0, Math.abs(q[1] - y) - 6)) > q[2]);
    const solto = (q) => cls === 'lbl' || Math.abs(Math.hypot(...q) - R) > 5 + (w * Math.abs(q[0]) + 9 * Math.abs(q[1])) / Math.hypot(...q);      // a medida não cobre a circunferência
    const q = opcoes.find((o) => livre(o) && solto(o)) ?? opcoes.find(livre) ?? opcoes[0];
    postos.push([...q, w]); texto(q, t, cls);
  }
  for (const a of alcas(e)) s.push(`<circle cx="${n1(a.x * LADO)}" cy="${n1(a.y * LADO)}" r="11" class="pega ${a.livre ? 'h-free' : 'h-circle'}"/>`);
  return s.join('');
}

/* ---------- link ----------
   Só o que difere do início entra: #t=inscrito&i=100_10_230. Cada aba tem a sua letra. */
const LETRA = { central: 'c', inscrito: 'i', segmento: 's', interior: 'n', exterior: 'x' }, OPCOES = { a: 'arcos', m: 'medidas', g: 'grade' };
const junta = (p) => Object.values(p).flat().join('_');
export function paraLink(e) {
  const q = new URLSearchParams({ t: e.modo }), i = novo();
  for (const m of MODOS) if (junta(e.p[m]) !== junta(i.p[m])) q.set(LETRA[m], junta(e.p[m]));
  const o = Object.keys(OPCOES).filter((k) => e.ver[OPCOES[k]]).join('');
  if (o !== 'am') q.set('o', o || '0');
  return q.toString();
}
/** O que vier errado no link fica como no início. */
export function doLink(texto) {
  const q = new URLSearchParams(texto), e = novo();
  if (MODOS.includes(q.get('t'))) e.modo = q.get('t');
  for (const m of MODOS) {
    const l = (q.get(LETRA[m]) ?? '').split('_'), ids = Object.keys(e.p[m]), livre = m === 'exterior';
    if (l.length !== ids.length + (livre ? 1 : 0) || !l.every((t) => /^-?\d{1,3}$/.test(t))) continue;
    const n = l.map((t) => Number(t) + 0), V = livre ? n.splice(0, 2) : null, p = Object.fromEntries(ids.map((id, i) => [id, livre ? (i ? n[i - 1] : V) : n[i]]));
    if (n.every((g) => g >= 0 && g < 360) && (!V || String(prende(V)) === String(V)) && vale(m, p)) e.p[m] = p;
  }
  if (q.has('o')) for (const k in OPCOES) e.ver[OPCOES[k]] = q.get('o').includes(k);
  return e;
}
