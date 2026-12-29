/* ==========================================================================
   TRANSFORMAÇÕES GEOMÉTRICAS — as contas, os textos, o desenho e o link da
   ferramenta /ferramentas/transformacoes-geometricas.

   Nada aqui toca na página: tudo recebe o estado `e` (ver novo()) e devolve
   número, texto ou SVG. É o que deixa o testes/transformacoes.test.mjs
   conferir o que o aluno lê.

   As coordenadas têm no máximo duas casas decimais (ver lim()), e por isso a
   imagem é exata: nenhuma regra passa por seno e cosseno — só as animações.
   ========================================================================== */

export const LIM = 30;                       // o objeto vive entre −30 e 30
export const MIN_V = 3, MAX_V = 12;          // quantos vértices a figura pode ter
export const LADO = 640, MARGEM = 26;        // o quadro do desenho, em unidades do viewBox

export const FIGURAS = {
  triangulo: [[1, 1], [5, 1], [2, 4]],
  quadrado: [[1, 1], [4, 1], [4, 4], [1, 4]],
  ele: [[1, 1], [4, 1], [4, 2], [2, 2], [2, 5], [1, 5]],
  seta: [[1, 2], [4, 2], [4, 1], [6, 3], [4, 5], [4, 4], [1, 4]],
};
export const MODOS = ['translacao', 'rotacao', 'axial', 'central'];

const pontos = (l) => l.map(([x, y]) => ({ x, y }));
export const novo = () => ({
  modo: 'translacao',
  obj: pontos(FIGURAS.triangulo),
  v: { x: 6, y: -3 },                        // o vetor da translação
  giros: 0,                                  // quantos giros de 90° já foram dados (0 a 3)
  eixo: 'ox', k: 3,                          // o espelho e o k de "x = k" e "y = k"
  m: { x: 0, y: 0 },                         // o centro da simetria central
  ver: { grade: true, coords: true, trajetos: true },
});

/* ---------- números ---------- */
const r2 = (v) => Math.round(v * 100) / 100 + 0;                     // o "+ 0" tira o −0
export const lim = (v) => Math.max(-LIM, Math.min(LIM, r2(v)));
export const fmt = (v) => String(r2(v)).replace('.', ',').replace('-', '−');
/* Com vírgula decimal, o par se separa por ponto e vírgula: (2,5; 4). */
const dupla = (a, b) => `(${a}${/\d,\d/.test(a + b) ? ';' : ','} ${b})`;
export const par = (p) => dupla(fmt(p.x), fmt(p.y));
export const rotulo = (i) => String.fromCharCode(65 + i);            // A a L: o centro é M, para não repetir letra

const mdc = (a, b) => (b ? mdc(b, a % b) : a);
/** " = 5", " = 3√5 ≈ 6,71" ou " ≈ 2,13": a medida cujo quadrado é N/D (inteiros). */
export function igualA(N, D) {
  if (!N) return ' = 0';
  const g = mdc(N, D), n = N / g, d = D / g, v = fmt(Math.sqrt(n / d));
  if (n * d < 1e8) {
    let dentro = n * d, fora = 1;
    for (let i = 2; i * i <= dentro; i++) while (dentro % (i * i) === 0) { dentro /= i * i; fora *= i; }
    const h = mdc(fora, d), a = fora / h, b = d / h;                 // a medida é a√dentro / b
    if (dentro === 1 && 100 % b === 0) return ` = ${v}`;
    if (dentro > 1 && b <= 20) return ` = ${a === 1 ? '' : a}√${dentro}${b === 1 ? '' : `/${b}`} ≈ ${v}`;
  }
  return ` ≈ ${v}`;
}
const cent = (v) => Math.round(v * 100);
/* Quadrado da distância entre dois pontos, como N/D inteiros. */
const dist2 = (p, q) => [(cent(p.x) - cent(q.x)) ** 2 + (cent(p.y) - cent(q.y)) ** 2, 1e4];

/* ---------- as quatro transformações ---------- */
export const girar90 = (p) => ({ x: -p.y, y: p.x });                 // a regra (x, y) ⟼ (−y, x)

/* Cada espelho: a regra em coordenadas, o quadrado da distância até ele, um
   ponto Q da reta e a direção u — estes dois só para desenhar e animar. */
const R = Math.SQRT1_2, O = { x: 0, y: 0 };
export const EIXOS = {
  ox: { nome: 'eixo x', regra: '(x, −y)', f: (p) => ({ x: p.x, y: -p.y }), d2: (p) => [cent(p.y) ** 2, 1e4], Q: () => O, u: { x: 1, y: 0 } },
  oy: { nome: 'eixo y', regra: '(−x, y)', f: (p) => ({ x: -p.x, y: p.y }), d2: (p) => [cent(p.x) ** 2, 1e4], Q: () => O, u: { x: 0, y: 1 } },
  yx: { nome: 'y = x', regra: '(y, x)', f: (p) => ({ x: p.y, y: p.x }), d2: (p) => [(cent(p.x) - cent(p.y)) ** 2, 2e4], Q: () => O, u: { x: R, y: R } },
  ymx: { nome: 'y = −x', regra: '(−y, −x)', f: (p) => ({ x: -p.y, y: -p.x }), d2: (p) => [(cent(p.x) + cent(p.y)) ** 2, 2e4], Q: () => O, u: { x: R, y: -R } },
  xk: { nome: 'x = k', regra: '(2k − x, y)', f: (p, k) => ({ x: 2 * k - p.x, y: p.y }), d2: (p, k) => [(cent(p.x) - cent(k)) ** 2, 1e4], Q: (k) => ({ x: k, y: 0 }), u: { x: 0, y: 1 } },
  yk: { nome: 'y = k', regra: '(x, 2k − y)', f: (p, k) => ({ x: p.x, y: 2 * k - p.y }), d2: (p, k) => [(cent(p.y) - cent(k)) ** 2, 1e4], Q: (k) => ({ x: 0, y: k }), u: { x: 1, y: 0 } },
};
export const temK = (e) => e.eixo === 'xk' || e.eixo === 'yk';
const junto = (t) => `<span class="junto">${t}</span>`;               // não quebra a linha no meio do par
const nomeEixo = (e) => EIXOS[e.eixo].nome.replace('k', fmt(e.k));

function transforma(e, p) {
  if (e.modo === 'translacao') return { x: p.x + e.v.x, y: p.y + e.v.y };
  if (e.modo === 'rotacao') { let q = p; for (let i = 0; i < e.giros; i++) q = girar90(q); return q; }
  if (e.modo === 'axial') return EIXOS[e.eixo].f(p, e.k);
  return { x: 2 * e.m.x - p.x, y: 2 * e.m.y - p.y };                 // M é o ponto médio de PP′
}
export const imagem = (e) => e.obj.map((p) => { const q = transforma(e, p); return { x: r2(q.x), y: r2(q.y) }; });

/* Só para animar: a posição na fração t do caminho (de/ate em graus, no giro). */
const gira = (p, th, C) => {
  const c = Math.cos(th), s = Math.sin(th), x = p.x - C.x, y = p.y - C.y;
  return { x: C.x + x * c - y * s, y: C.y + x * s + y * c };
};
export function noMeio(e, a) {
  if (e.modo === 'translacao') return e.obj.map((p) => ({ x: p.x + e.v.x * a.t, y: p.y + e.v.y * a.t }));
  if (e.modo === 'rotacao') return e.obj.map((p) => gira(p, ((a.de + (a.ate - a.de) * a.t) * Math.PI) / 180, O));
  if (e.modo === 'central') return e.obj.map((p) => gira(p, Math.PI * a.t, e.m));
  // a figura tomba sobre o eixo e levanta do outro lado, como num espelho
  const f = (1 - Math.cos(Math.PI * a.t)) / 2;
  return e.obj.map((p) => { const q = transforma(e, p); return { x: p.x + (q.x - p.x) * f, y: p.y + (q.y - p.y) * f }; });
}

/* ---------- mexer na figura ---------- */
export const figuraDe = (obj) =>
  Object.keys(FIGURAS).find((f) => FIGURAS[f].length === obj.length && FIGURAS[f].every(([x, y], i) => obj[i].x === x && obj[i].y === y)) ?? null;
export const trocaFigura = (e, f) => { e.obj = pontos(FIGURAS[f]); e.giros = 0; };

/** Vértice novo no meio do lado mais comprido. */
export function insere(e) {
  if (e.obj.length >= MAX_V) return;
  let i = 0, maior = -1;
  e.obj.forEach((p, j) => { const [d] = dist2(p, e.obj[(j + 1) % e.obj.length]); if (d > maior) { maior = d; i = j; } });
  const a = e.obj[i], b = e.obj[(i + 1) % e.obj.length];
  e.obj.splice(i + 1, 0, { x: lim((a.x + b.x) / 2), y: lim((a.y + b.y) / 2) });
}
export const tira = (e) => { if (e.obj.length > MIN_V) e.obj.pop(); };

/* Repetida, a transformação levaria a figura para longe do plano. */
export const podeFixar = (e) => imagem(e).every((p) => Math.abs(p.x) <= LIM && Math.abs(p.y) <= LIM);
export const fixa = (e) => { if (!podeFixar(e)) return; e.obj = imagem(e); if (e.modo === 'rotacao') e.giros = 0; };

/* Os pontos de pegar: os vértices e, conforme a aba, a ponta do vetor, a reta ou o centro. */
export function alcas(e) {
  const l = e.obj.map((p, i) => ({ id: `v${i}`, ...p, nome: `Vértice ${rotulo(i)}, ${par(p)}` }));
  if (e.modo === 'translacao') l.push({ id: 'vetor', ...e.v, verde: true, nome: `Ponta do vetor, ${par(e.v)}` });
  if (e.modo === 'axial' && temK(e)) l.push({ id: 'eixo', ...EIXOS[e.eixo].Q(e.k), verde: true, nome: `Reta ${nomeEixo(e)}` });
  if (e.modo === 'central') l.push({ id: 'centro', ...e.m, verde: true, nome: `Centro M, ${par(e.m)}` });
  return l;
}
/** Leva um ponto de pegar a (x, y). Devolve se algo mudou. */
export function leva(e, id, x, y) {
  x = lim(x); y = lim(y);
  if (id === 'eixo') { const k = e.eixo === 'xk' ? x : y; if (k === e.k) return false; e.k = k; return true; }
  const p = id === 'vetor' ? e.v : id === 'centro' ? e.m : e.obj[id.slice(1)];
  if (!p || (p.x === x && p.y === y)) return false;
  p.x = x; p.y = y;
  return true;
}
/** As setas do teclado: do 2,5 vai ao 3 ou ao 2, e a outra coordenada não se mexe. */
export function anda(e, id, dx, dy) {
  const a = alcas(e).find((q) => q.id === id), passo = (v, d) => (d > 0 ? Math.floor(v) + d : d < 0 ? Math.ceil(v) + d : v);
  return a ? leva(e, id, passo(a.x, dx), passo(a.y, dy)) : false;
}

/* ---------- textos ---------- */
const soma = (l, a) => (a ? `${l} ${a < 0 ? '−' : '+'} ${fmt(Math.abs(a))}` : l);
const menos = (c, l) => (c ? `${fmt(c)} − ${l}` : `−${l}`);
const GIRO = ['(x, y)', '(−y, x)', '(−x, −y)', '(y, −x)'];
const NOME_GIRO = ['0°', '90° no sentido anti-horário', '180° (meia-volta)', '270° no sentido anti-horário'];

/** A regra em letras, como o cabeçalho da tabela mostra. */
export const regraGeral = (e) =>
  e.modo === 'translacao' ? '(x + a, y + b)'
    : e.modo === 'rotacao' ? GIRO[e.giros]
      : e.modo === 'axial' ? EIXOS[e.eixo].regra
        : e.m.x || e.m.y ? '(2a − x, 2b − y)' : GIRO[2];

/** A regra com os números da figura: { dst, extra, nota } — a nota é HTML. */
export function regra(e) {
  const longe = (d2) => { let i = 0; e.obj.forEach((p, j) => { if (d2(p)[0] > d2(e.obj[i])[0]) i = j; }); return i; };
  const quad = (v) => (v < 0 ? `(${fmt(v)})²` : `${fmt(v)}²`);
  if (e.modo === 'translacao') {
    const d = dist2(e.v, O), igual = igualA(...d);
    return {
      dst: dupla(soma('x', e.v.x), soma('y', e.v.y)),
      nota: d[0]
        ? `Cada seta é uma cópia do vetor: mesmo comprimento, direção e sentido.<br>|v| = √(${quad(e.v.x)} + ${quad(e.v.y)})${igual} ${igual === ' = 1' ? 'unidade' : 'unidades'}.`
        : 'Com o vetor nulo nada se move — a imagem coincide com o objeto.',
    };
  }
  if (e.modo === 'rotacao') {
    const d2 = (p) => dist2(p, O), i = longe(d2), A = rotulo(i);
    return {
      dst: GIRO[1],
      extra: e.giros > 1 ? `aplicada ${e.giros}×` : '',
      nota: e.giros
        ? `Giro acumulado: ${NOME_GIRO[e.giros]} — (x, y) ⟼ ${junto(GIRO[e.giros])}.<br>A distância à origem não muda: O${A} = O${A}′${igualA(...d2(e.obj[i]))}.`
        : 'A imagem está em cima do objeto: nenhum giro ou uma volta completa. Clique em <b>Girar 90°</b>.',
    };
  }
  if (e.modo === 'axial') {
    const E = EIXOS[e.eixo], d2 = (p) => E.d2(p, e.k), i = longe(d2), A = rotulo(i), dk = 2 * e.k;
    const dst = e.eixo === 'xk' ? dupla(menos(dk, 'x'), 'y') : e.eixo === 'yk' ? dupla('x', menos(dk, 'y')) : E.regra;
    return {
      dst,
      extra: `reflexão ${e.eixo === 'ox' || e.eixo === 'oy' ? 'no' : 'na reta'} ${nomeEixo(e)}`,
      nota: `O espelho é a <b>mediatriz</b> de cada segmento PP′: corta ao meio e forma ângulo reto.<br>dist(${A}, eixo) = dist(${A}′, eixo)${igualA(...d2(e.obj[i]))}.${temK(e) ? `<br>Com k = ${fmt(e.k)}, a regra ${junto(E.regra)} fica ${junto(dst)}.` : ''}`,
    };
  }
  const d2 = (p) => dist2(p, e.m), i = longe(d2), A = rotulo(i);
  return {
    dst: dupla(menos(2 * e.m.x, 'x'), menos(2 * e.m.y, 'y')),
    extra: `centro ${par(e.m)}`,
    nota: `M é o <b>ponto médio</b> de cada segmento PP′ — o mesmo que girar 180° em torno de M.<br>M${A} = M${A}′${igualA(...d2(e.obj[i]))}.${e.m.x || e.m.y ? `<br>Regra geral: (x, y) ⟼ ${junto('(2a − x, 2b − y)')}, com M = (a, b).` : ''}`,
  };
}

/* ---------- a vista ----------
   { U, OX, OY }: quantos pixels vale uma unidade e onde fica a origem. */
export const PX = (v, x) => v.OX + x * v.U;
export const PY = (v, y) => v.OY - y * v.U;
export const noPlano = (v, px, py) => ({ x: (px - v.OX) / v.U, y: (v.OY - py) / v.U });

/* O que tem de aparecer: a figura, a imagem, o que se arrasta, a origem e, no
   giro, onde cada arco cruza os eixos — são os pontos em que ele mais se afasta. */
const cruza = (e, p) => {
  const r = Math.hypot(p.x, p.y), i = Math.ceil(Math.atan2(p.y, p.x) / (Math.PI / 2));
  return [[1, 0], [0, 1], [-1, 0], [0, -1]].map((_, j, l) => l[(i + j + 4) % 4]).slice(0, e.giros).map(([x, y]) => ({ x: r * x, y: r * y }));
};
const aMostrar = (e) => [...alcas(e), ...imagem(e), O, ...(e.modo === 'rotacao' && e.ver.trajetos ? e.obj.flatMap((p) => cruza(e, p)) : [])];

export function vista(e) {
  const l = aMostrar(e), xs = l.map((p) => p.x), ys = l.map((p) => p.y), F = 1.6;
  const x0 = Math.min(...xs) - F, x1 = Math.max(...xs) + F, y0 = Math.min(...ys) - F, y1 = Math.max(...ys) + F;
  const U = Math.min(46, (LADO - 2 * MARGEM) / Math.max(5, x1 - x0, y1 - y0));
  return { U, OX: LADO / 2 - ((x0 + x1) / 2) * U, OY: LADO / 2 + ((y0 + y1) / 2) * U };
}
/* Durante o arraste a vista não se refaz: se refizesse, o plano andaria debaixo
   do dedo parado e o ponto fugiria sozinho até o limite. Ela só se afasta, para a
   imagem caber, e sempre em torno do dedo (px, py) — que segue no mesmo lugar do
   plano. Passando da metade da escala, o resto espera soltar. */
export function afasta(v, e, px, py, minimo) {
  const p = noPlano(v, px, py);
  let U = v.U;
  for (const q of aMostrar(e)) {
    const dx = q.x - p.x, dy = q.y - p.y;
    if (dx) U = Math.min(U, (dx > 0 ? LADO - MARGEM - px : px - MARGEM) / Math.abs(dx));
    if (dy) U = Math.min(U, (dy > 0 ? py - MARGEM : LADO - MARGEM - py) / Math.abs(dy));
  }
  U = Math.max(U, minimo);
  return U < v.U ? { U, OX: px - p.x * U, OY: py + p.y * U } : v;
}

/* ---------- desenho ---------- */
const n1 = (v) => +v.toFixed(1);
const tag = (nome, at, txt) =>
  `<${nome}${Object.entries(at).map(([k, v]) => ` ${k}="${typeof v === 'number' ? n1(v) : v}"`).join('')}${txt === undefined ? '/>' : `>${txt}</${nome}>`}`;

/** O miolo do <svg>. `a` é a animação em curso ({ t, de, ate }), se houver. */
export function desenho(e, v, a) {
  const s = [], el = (...x) => s.push(tag(...x)), X = (x) => PX(v, x), Y = (y) => PY(v, y);
  const linha = (p, q, cls) => el('line', { x1: X(p.x), y1: Y(p.y), x2: X(q.x), y2: Y(q.y), class: cls });
  const bola = (p, r, cls) => el('circle', { cx: X(p.x), cy: Y(p.y), r, class: cls });
  // o nome do ponto e, embaixo, o par; perto da borda direita, os dois passam para a esquerda
  const nome = (p, txt, cls) => {
    const letras = e.ver.coords ? par(p).length : txt.length, dir = X(p.x) + 12 + letras * 6.4 < LADO, x = X(p.x) + (dir ? 9 : -9), ponta = dir ? 'start' : 'end';
    el('text', { x, y: Y(p.y) - 8, class: `${cls} halo`, 'text-anchor': ponta }, txt);
    if (e.ver.coords) el('text', { x, y: Y(p.y) + 6, class: `${cls} coord halo`, 'text-anchor': ponta }, par(p));
  };
  const seta = (p, q, cls, h) => {
    const x1 = X(p.x), y1 = Y(p.y), x2 = X(q.x), y2 = Y(q.y), c = Math.hypot(x2 - x1, y2 - y1);
    if (c < 3) return;
    const ux = (x2 - x1) / c, uy = (y2 - y1) / c, bx = x2 - h * ux, by = y2 - h * uy, w = h * 0.42;
    el('line', { x1, y1, x2: bx, y2: by, class: cls });
    el('path', { class: 'vechead', d: `M${n1(x2)} ${n1(y2)} L${n1(bx - w * uy)} ${n1(by + w * ux)} L${n1(bx + w * uy)} ${n1(by - w * ux)} Z` });
  };
  const contorno = (l) => `${l.map((p, i) => `${i ? 'L' : 'M'}${n1(X(p.x))} ${n1(Y(p.y))}`).join(' ')} Z`;

  // o plano
  const de = noPlano(v, 0, LADO), ate = noPlano(v, LADO, 0), vao = Math.max(ate.x - de.x, ate.y - de.y);
  const passo = vao <= 26 ? 1 : vao <= 55 ? 2 : vao <= 130 ? 5 : 10, salto = v.U >= 20 ? passo : passo * 2;
  const cada = (d, a0, a1, f) => { for (let i = Math.ceil(a0 / d); i * d <= a1; i++) if (i) f(i * d); };
  if (e.ver.grade) {
    cada(passo, de.x, ate.x, (i) => el('line', { x1: X(i), y1: 0, x2: X(i), y2: LADO, class: 'g-line' }));
    cada(passo, de.y, ate.y, (j) => el('line', { x1: 0, y1: Y(j), x2: LADO, y2: Y(j), class: 'g-line' }));
  }
  el('line', { x1: 0, y1: Y(0), x2: LADO, y2: Y(0), class: 'axis' });
  el('line', { x1: X(0), y1: 0, x2: X(0), y2: LADO, class: 'axis' });
  el('text', { x: LADO - 6, y: Y(0) + 18, class: 'axislbl', 'text-anchor': 'end' }, 'x');
  el('text', { x: X(0) + 8, y: 14, class: 'axislbl' }, 'y');
  cada(salto, de.x, ate.x, (i) => {
    el('line', { x1: X(i), y1: Y(0) - 3, x2: X(i), y2: Y(0) + 3, class: 'tick' });
    if (X(i) < LADO - 24) el('text', { x: X(i), y: Y(0) + 16, class: 'ticklbl', 'text-anchor': 'middle' }, fmt(i));
  });
  cada(salto, de.y, ate.y, (j) => {
    el('line', { x1: X(0) - 3, y1: Y(j), x2: X(0) + 3, y2: Y(j), class: 'tick' });
    el('text', { x: X(0) - 7, y: Y(j) + 4, class: 'ticklbl', 'text-anchor': 'end' }, fmt(j));
  });
  el('text', { x: X(0) - 7, y: Y(0) + 16, class: 'ticklbl', 'text-anchor': 'end' }, 'O');

  // o espelho, por baixo da figura
  if (e.modo === 'axial') {
    const { Q, u } = EIXOS[e.eixo], q = Q(e.k), t = [];
    for (const [d, a0, a1] of [[u.x, de.x - q.x, ate.x - q.x], [u.y, de.y - q.y, ate.y - q.y]]) if (d) t.push([a0 / d, a1 / d].sort((m, n) => m - n));
    const t0 = Math.max(...t.map((f) => f[0])), t1 = Math.min(...t.map((f) => f[1])), em = (k) => ({ x: q.x + k * u.x, y: q.y + k * u.y });
    if (t0 < t1) {
      linha(em(t0), em(t1), 'eixo');
      const r = em(t0 + (t1 - t0) * 0.9);
      el('text', { x: Math.min(LADO - 34, Math.max(34, X(r.x) - u.y * 18 * (u.x ? 1 : 1.9))), y: Y(r.y) - u.x * 18 + 4, class: 'eixolbl halo', 'text-anchor': 'middle' }, nomeEixo(e));
    }
  }

  const img = a ? noMeio(e, a) : imagem(e);
  if (e.ver.trajetos && !a) {
    e.obj.forEach((p, i) => {
      const q = img[i];
      if (p.x === q.x && p.y === q.y) return;                        // ponto fixo não tem trajeto
      if (e.modo === 'translacao') seta(p, q, 'trace', 9);
      else if (e.modo === 'rotacao') {
        // o arco de circunferência que o ponto percorre em torno da origem
        const N = 24 * e.giros, th = (Math.PI / 2) * e.giros;
        el('path', { class: 'trace', d: Array.from({ length: N + 1 }, (_, j) => gira(p, (th * j) / N, O)).map((w, j) => `${j ? 'L' : 'M'}${n1(X(w.x))} ${n1(Y(w.y))}`).join(' ') });
      } else {
        linha(p, q, 'trace');
        if (e.modo === 'axial') bola({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, 2.6, 'pt-ref');   // o eixo corta PP′ ao meio
      }
    });
  }
  el('path', { d: contorno(e.obj), class: 'poly-obj' });
  el('path', { d: contorno(img), class: 'poly-img' });

  if (e.modo === 'translacao' && (e.v.x || e.v.y)) {
    seta(O, e.v, 'vecline', 13);
    el('text', { x: X(e.v.x / 2) + 12, y: Y(e.v.y / 2) - 8, class: 'veclbl halo' }, `v = ${par(e.v)}`);
  }
  img.forEach((p) => bola(p, 4.5, 'pt-img'));
  if (!a) img.forEach((p, i) => nome(p, `${rotulo(i)}′`, 'lbl-img'));
  e.obj.forEach((p) => bola(p, 4.5, 'pt-obj'));
  e.obj.forEach((p, i) => nome(p, rotulo(i), 'lbl-obj'));
  if (e.modo === 'axial' && temK(e)) bola(EIXOS[e.eixo].Q(e.k), 5, 'pt-ref');
  if (e.modo === 'central') { bola(e.m, 5, 'pt-ref'); nome(e.m, 'M', 'eixolbl'); }
  return s.join('');
}

/* ---------- link ----------
   Só o que difere do início entra: #t=axial&e=xk&k=4&p=1_1_5_1_2.5_4 */
const OPCOES = { g: 'grade', c: 'coords', j: 'trajetos' };
export function paraLink(e) {
  const p = new URLSearchParams({ t: e.modo }), i = novo(), f = figuraDe(e.obj), xy = (q) => `${q.x}_${q.y}`;
  if (!f) p.set('p', e.obj.map(xy).join('_')); else if (f !== 'triangulo') p.set('f', f);
  if (xy(e.v) !== xy(i.v)) p.set('v', xy(e.v));
  if (e.giros) p.set('g', e.giros);
  if (e.eixo !== i.eixo) p.set('e', e.eixo);
  if (e.k !== i.k) p.set('k', e.k);
  if (e.m.x || e.m.y) p.set('m', xy(e.m));
  const o = Object.keys(OPCOES).filter((l) => e.ver[OPCOES[l]]).join('');
  if (o !== 'gcj') p.set('o', o || '0');
  return p.toString();
}
/** O que vier errado no link fica como no início. */
export function doLink(texto) {
  const p = new URLSearchParams(texto), e = novo();
  const nums = (c) => (p.get(c) ?? '').split('_').map((t) => (/^-?\d{1,2}(\.\d{1,2})?$/.test(t) && Math.abs(t) <= LIM ? Number(t) + 0 : NaN));
  const bons = (l, a, b = a) => l.length >= a && l.length <= b && l.length % 2 === a % 2 && l.every(Number.isFinite);
  const tem = (o, k) => Object.hasOwn(o, k ?? '');
  if (MODOS.includes(p.get('t'))) e.modo = p.get('t');
  if (tem(FIGURAS, p.get('f'))) e.obj = pontos(FIGURAS[p.get('f')]);
  const l = nums('p'), v = nums('v'), k = nums('k'), m = nums('m');
  if (bons(l, 2 * MIN_V, 2 * MAX_V)) e.obj = Array.from({ length: l.length / 2 }, (_, i) => ({ x: l[2 * i], y: l[2 * i + 1] }));
  if (bons(v, 2)) e.v = { x: v[0], y: v[1] };
  if (/^[1-3]$/.test(p.get('g') ?? '')) e.giros = Number(p.get('g'));
  if (tem(EIXOS, p.get('e'))) e.eixo = p.get('e');
  if (bons(k, 1)) e.k = k[0];
  if (bons(m, 2)) e.m = { x: m[0], y: m[1] };
  if (p.has('o')) for (const c in OPCOES) e.ver[OPCOES[c]] = p.get('o').includes(c);
  return e;
}
