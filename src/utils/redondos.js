/* Os corpos redondos de Planificações para Imprimir: cilindro, cone, tronco de cone e
   a esfera em gomos. Sem DOM: cada um devolve peças no plano, nas unidades do sólido.

   Uma peça é { faces: [{ pts, papel }], abas: [pts], dobras: [pts], cortes: [pts],
   rotulos: [{ p, tam, txt }] } — `dobras` e `cortes` são linhas abertas; `tam` em mm.
   Numa aba, o lado preso à face é o que liga o último ponto ao primeiro.
   `formas(u, abas)` recebe quanto vale 1 mm nas unidades do sólido (abas e dentes têm
   tamanho de papel, não de sólido) e devolve as arrumações possíveis: a folha fica com
   a que sair maior. */

const TAU = 2 * Math.PI;
const PASSOS = 120;                        // lados do polígono que desenha uma volta

const arco = (cx, cy, r, a0, a1) => {
  const n = Math.max(2, Math.ceil((PASSOS * Math.abs(a1 - a0)) / TAU));
  return Array.from({ length: n + 1 }, (_, i) => {
    const a = a0 + ((a1 - a0) * i) / n;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  });
};
const disco = (cx, cy, r) => arco(cx, cy, r, 0, TAU).slice(0, -1);
const fecha = (p) => [...p, p[0]];
const vazia = () => ({ faces: [], abas: [], dobras: [], cortes: [], rotulos: [] });

/** Dentes de colagem ao longo de uma curva, um polígono cada: `em(t, d)` dá o ponto na
    fração t da curva, afastado d dela. */
function dentes(em, comprimento, w) {
  const n = Math.max(8, Math.round(comprimento / (w * 1.15)));
  return Array.from({ length: n }, (_, i) =>
    [em(i / n, 0), em((i + 0.24) / n, w), em((i + 0.76) / n, w), em((i + 1) / n, 0)]);
}

/** A maior distância livre de um ponto até um polígono; negativa se estiver dentro. */
function distancia(c, p) {
  let d = Infinity, dentro = false;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) {
    const a = p[j], b = p[i], L = (b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2;
    const t = L ? Math.max(0, Math.min(1, ((c[0] - a[0]) * (b[0] - a[0]) + (c[1] - a[1]) * (b[1] - a[1])) / L)) : 0;
    d = Math.min(d, Math.hypot(c[0] - a[0] - t * (b[0] - a[0]), c[1] - a[1] - t * (b[1] - a[1])));
    if ((a[1] > c[1]) !== (b[1] > c[1]) && c[0] < ((b[0] - a[0]) * (c[1] - a[1])) / (b[1] - a[1]) + a[0]) dentro = !dentro;
  }
  return dentro ? -d : d;
}

/** Junta discos soltos a uma peça. Cada disco: { c, r, n } — n é o número de colagem. */
function comDiscos(peca, discos, rotula) {
  const q = { ...peca, faces: [...peca.faces], cortes: [...peca.cortes], rotulos: [...peca.rotulos] };
  for (const { c, r, n } of discos) {
    const p = disco(c[0], c[1], r);
    q.faces.push({ pts: p, papel: 'base' });
    q.cortes.push(fecha(p));
    if (rotula) q.rotulos.push({ p: c, tam: 3, txt: String(n) });
  }
  return q;
}

/* ---------------- cilindro ---------------- */
function formasCilindro({ r, h }, u, abas) {
  const L = TAU * r, w = abas ? Math.min(6 * u, 0.55 * r, 0.3 * h) : 0, la = Math.min(8 * u, 0.4 * L), v = 2 * u;
  const q = vazia();
  q.faces.push({ pts: [[0, 0], [L, 0], [L, h], [0, h]], papel: 'lateral' });
  if (!abas) {
    q.cortes.push([[0, 0], [L, 0], [L, h], [0, h], [0, 0]]);
    // sem abas é a planificação dos livros: as bases encostadas no retângulo
    return [comDiscos(q, [{ c: [L / 2, h + r], r, n: 2 }, { c: [L / 2, -r], r, n: 3 }], false)];
  }
  const rec = Math.min(la * 0.6, 0.25 * h);
  q.abas.push([[L, 0], [L + la, rec], [L + la, h - rec], [L, h]],
    ...dentes((t, d) => [L * t, -d], L, w), ...dentes((t, d) => [L * t, h + d], L, w));
  q.dobras.push([[L, 0], [L, h]], [[0, 0], [L, 0]], [[0, h], [L, h]]);
  q.cortes.push([[0, 0], [0, h]]);
  q.rotulos.push({ p: [L + la / 2, h / 2], tam: 3, txt: '1' }, { p: [3 * u, h / 2], tam: 3, txt: '1' },
    { p: [L / 2, h - 4 * u], tam: 3, txt: '2' }, { p: [L / 2, 4 * u], tam: 3, txt: '3' });
  const alto = h + w + v + r, baixo = -w - v - r;
  return [
    comDiscos(q, [{ c: [r, alto], r, n: 2 }, { c: [3 * r + v, alto], r, n: 3 }], true),
    comDiscos(q, [{ c: [L / 2, alto], r, n: 2 }, { c: [L / 2, baixo], r, n: 3 }], true),
  ];
}

/* ---------------- cone e tronco de cone ----------------
   Setor de raio G (o interno, gi, só no tronco), simétrico em torno do eixo −y. */
function formasSetor({ R, r = 0, G, gi = 0, ang }, u, abas) {
  const w = abas ? Math.min(6 * u, 0.55 * R) : 0, wi = abas && r ? Math.min(6 * u, 0.5 * r, 0.5 * gi) : 0, v = abas ? 2 * u : 0;
  const a0 = -Math.PI / 2 - ang / 2, a1 = -Math.PI / 2 + ang / 2;
  const em = (a, d) => [d * Math.cos(a), d * Math.sin(a)];
  const fora = arco(0, 0, G, a0, a1), dentro = gi ? arco(0, 0, gi, a1, a0) : [[0, 0]];
  const setor = [...fora, ...dentro], q = vazia();
  q.faces.push({ pts: setor, papel: 'lateral' });
  if (abas) {
    // aba reta no lado a1; a ponta junto do bico não passa do vão que sobra do círculo
    const livre = TAU - ang, la = Math.min(8 * u, 0.3 * (G - gi));
    const bico = gi ? 45 : Math.max(4, Math.min(45, (Math.min(livre, ang) * 180) / Math.PI - 5));
    const n = [-Math.sin(a1), Math.cos(a1)], p = (d, s) => [em(a1, d)[0] + n[0] * s, em(a1, d)[1] + n[1] * s];
    const recuo = Math.min(la / Math.tan((bico * Math.PI) / 180), 0.6 * (G - gi));
    q.abas.push([p(gi, 0), p(gi + recuo, la), p(G - 0.6 * la, la), p(G, 0)],
      ...dentes((t, d) => em(a0 + ang * t, G + d), G * ang, w));
    q.dobras.push([em(a1, gi), em(a1, G)], fora);
    q.cortes.push([em(a0, gi), em(a0, G)]);
    const meio = (gi + G) / 2 + 0.12 * (G - gi), passo = 3.2 * u;
    q.rotulos.push({ p: p(meio, la / 2), tam: 3, txt: '1' }, { p: em(a0 + passo / meio, meio), tam: 3, txt: '1' },
      { p: em(-Math.PI / 2, G - 4 * u), tam: 3, txt: '2' });
    if (gi) {
      q.abas.push(...dentes((t, d) => em(a0 + ang * t, gi - d), gi * ang, wi));
      q.dobras.push(dentro);
      q.rotulos.push({ p: em(-Math.PI / 2, gi + 4 * u), tam: 3, txt: '3' });
    }
  } else {
    q.cortes.push(fecha(setor));
  }

  // discos: encostados no arco (ou, com abas, onde a folha render mais)
  const grande = { c: [0, -(G + w + v + R)], r: R, n: 2 };
  const pequeno = gi ? { c: [0, -(gi - wi - v - r)], r, n: 3 } : null;
  if (!abas) return [comDiscos(q, pequeno ? [grande, pequeno] : [grande], false)];
  const obst = [setor, ...q.abas];
  const serve = (d, outros) => obst.every((p) => distancia(d.c, p) >= d.r + v * 0.5) &&
    outros.every((o) => Math.hypot(o.c[0] - d.c[0], o.c[1] - d.c[1]) >= o.r + d.r + v);
  const lugares = (raio, n) => {
    const out = [];
    for (let g = -180; g < 180; g += 12) {
      const a = (g * Math.PI) / 180;
      for (let d = 0; d <= G + w + v + raio + 1e-9; d += (G + w + v + raio) / 24) {
        const x = { c: em(a, d), r: raio, n };
        if (serve(x, [])) { out.push(x); break; }          // o mais perto do centro nessa direção
      }
    }
    return out;
  };
  const caixaDe = (ds) => {
    const pts = [...obst.flat(), ...ds.flatMap((d) => [[d.c[0] - d.r, d.c[1] - d.r], [d.c[0] + d.r, d.c[1] + d.r]])];
    const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
    return (Math.max(...xs) - Math.min(...xs)) * (Math.max(...ys) - Math.min(...ys));
  };
  const conjuntos = [];
  for (const g of [grande, ...lugares(R, 2)]) {
    if (!gi) conjuntos.push([g]);
    else for (const p of [pequeno, ...lugares(r, 3)]) if (serve(p, [g])) conjuntos.push([g, p]);
  }
  return conjuntos.map((d) => ({ d, a: caixaDe(d) })).sort((x, y) => x.a - y.a).slice(0, 10).map(({ d }) => comDiscos(q, d, true));
}

/* ---------------- esfera em gomos ---------------- */
const GOMOS = 12;
function formasEsfera({ r }, u, abas) {
  const L = (TAU * r) / GOMOS, q = vazia(), N = 28;
  /* Perto do equador dois gomos vizinhos quase se encostam: a 10°, falta 0,3 mm. Ali não
     há linha de corte, e a faixa sai inteira da tesoura. */
  const JUNTO = (10 * Math.PI) / 180, m = Math.min(0.28 * r, 6 * u);
  for (let i = 0; i < GOMOS; i++) {
    const cx = (i + 0.5) * L;
    const lado = (s) => Array.from({ length: N + 1 }, (_, k) => {
      const f = -Math.PI / 2 + (Math.PI * k) / N;
      return [cx + ((s * L) / 2) * Math.cos(f), r * f];
    });
    const p = [...lado(1), ...lado(-1).reverse()];
    q.faces.push({ pts: p, papel: i % 2 ? 'lateral' : 'base' });
    const ate = (s) => (s < 0 ? (i ? JUNTO : 0) : i < GOMOS - 1 ? JUNTO : abas ? m / r : 0);
    const meia = (s, sinal) => Array.from({ length: 16 }, (_, k) => {
      const f = sinal * (ate(s) + ((Math.PI / 2 - ate(s)) * k) / 15);
      return [cx + ((s * L) / 2) * Math.cos(f), r * f];
    });
    for (const sinal of [1, -1]) q.cortes.push([...meia(1, sinal), ...meia(-1, sinal).reverse()]);
  }
  if (abas) {
    const la = Math.min(7 * u, 0.8 * L);
    // a aba acompanha o último gomo perto do equador, onde ele é quase reto
    const x = (y) => GOMOS * L - (L / 2) * (1 - Math.cos(y / r));
    q.abas.push([[x(-m), -m], [GOMOS * L + la, -m * 0.6], [GOMOS * L + la, m * 0.6], [x(m), m]]);
    q.dobras.push([[x(-m), -m], [x(0), 0], [x(m), m]]);
  }
  return [q];
}

/* ---------------- os quatro ---------------- */
const cone = ({ r, h }) => { const g = Math.hypot(r, h); return { R: r, G: g, ang: (TAU * r) / g, g }; };
const troncoCone = ({ r: R, h }) => {
  const r = R / 2, g = Math.hypot(R - r, h), G = (g * R) / (R - r);
  return { R, r, G, gi: G - g, ang: (TAU * R) / G, g };
};

export const REDONDOS = [
  {
    id: 'cilindro', nome: 'Cilindro reto', curto: 'Cilindro', padrao: { r: 1, h: 2.4 },
    formas: formasCilindro,
    medidas: ({ r, h }) => [['raio', r], ['altura', h]], referencia: ({ h }) => h,
    lateral: ({ r, h }) => TAU * r * h, total: ({ r, h }) => TAU * r * (r + h), volume: ({ r, h }) => Math.PI * r * r * h,
  },
  {
    id: 'cone', nome: 'Cone reto', curto: 'Cone', padrao: { r: 1, h: 2.4 },
    formas: (p, u, abas) => formasSetor(cone(p), u, abas),
    medidas: (p) => [['raio', p.r], ['altura', p.h], ['geratriz', cone(p).g]], referencia: (p) => cone(p).g,
    lateral: (p) => Math.PI * p.r * cone(p).g, total: (p) => Math.PI * p.r * (p.r + cone(p).g), volume: ({ r, h }) => (Math.PI * r * r * h) / 3,
  },
  {
    id: 'tronco-cone', nome: 'Tronco de cone', curto: 'Tronco de cone', padrao: { r: 1.2, h: 1.6 },
    formas: (p, u, abas) => formasSetor(troncoCone(p), u, abas),
    medidas: (p) => [['raios', [p.r, p.r / 2]], ['altura', p.h], ['geratriz', troncoCone(p).g]], referencia: (p) => troncoCone(p).g,
    lateral: (p) => Math.PI * 1.5 * p.r * troncoCone(p).g,
    total: (p) => Math.PI * (1.5 * p.r * troncoCone(p).g + 1.25 * p.r * p.r), volume: ({ r, h }) => (Math.PI * h * 1.75 * r * r) / 3,
  },
  {
    id: 'esfera', nome: 'Esfera em 12 gomos', curto: 'Esfera', padrao: { r: 1 },
    aviso: 'A esfera não tem planificação exata: os gomos, curvados, só aproximam a superfície.',
    formas: formasEsfera,
    medidas: ({ r }) => [['raio', r]], referencia: ({ r }) => r,
    lateral: null, total: ({ r }) => 4 * Math.PI * r * r, volume: ({ r }) => (4 * Math.PI * r ** 3) / 3,
  },
];

/** O corpo redondo pronto para a folha, no mesmo papel do que monta() faz com os poliedros. */
export const montaRedondo = (e, medidas) => ({ redondo: e, params: { ...e.padrao, ...medidas }, nome: e.nome });
