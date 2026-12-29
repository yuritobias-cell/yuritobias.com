/* ================================================================
   Princípio de Cavalieri: os pares de sólidos do simulador.

   Cada sólido é descrito pelas suas seções horizontais: secao(z, d)
   devolve o contorno externo e o interno (o furo) na altura z, como
   pontos [x, y] do plano horizontal — o mesmo número de pontos em
   todas as alturas, para a malha ligar uma seção à seguinte. Sem furo,
   o "interno" é o centro repetido. area(z, d) é a conta exata (a do
   polígono de 96 lados que aproxima o círculo é um pouco menor).

   d é a deformação do cenário (inclinação, torção, empurrão…); a área
   das seções nunca depende dela — é isso que o simulador mostra.

   No fim do arquivo ficam o que a página escreve e desenha a partir
   daí: a vista de cima, a curva do gráfico, as frases e o endereço.

   Sem three.js e sem DOM: dá para testar no Node.
   ================================================================ */

export const fmt = (x, c = 2) => x.toFixed(c).replace('.', ',');

export const H = 2;          // altura de todos os sólidos
export const R = 1;          // raio dos cilindros, cones e da esfera
export const AB = Math.PI;   // área da base comum (π·R²)
const K = 96;                // lados do polígono que faz o papel do círculo

/* ---------- contornos ---------- */
export function circulo(r, cx = 0, cy = 0, k = K) {
  const p = [];
  for (let i = 0; i < k; i++) {
    const a = (2 * Math.PI * i) / k;
    p.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return p;
}
/* polígono regular de n lados com área a, girado de rot */
export function regular(n, a, rot = 0, cx = 0, cy = 0) {
  const r = Math.sqrt((2 * a) / (n * Math.sin((2 * Math.PI) / n)));
  const p = [];
  for (let i = 0; i < n; i++) {
    const t = rot + Math.PI / 2 + (2 * Math.PI * i) / n;
    p.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
  }
  return p;
}
const centro = (k, cx, cy) => Array.from({ length: k }, () => [cx, cy]);
const macico = (ext, cx, cy) => ({ ext, int: centro(ext.length, cx, cy), cx, cy });

/* área de um polígono (fórmula do laço) */
export function areaPoligono(p) {
  let s = 0;
  for (let i = 0, j = p.length - 1; i < p.length; j = i++) s += p[j][0] * p[i][1] - p[i][0] * p[j][1];
  return Math.abs(s) / 2;
}

/* ---------- os sólidos ---------- */
const SOLIDOS = {
  cilindro: {
    nome: 'Cilindro reto', liso: true,
    secao: () => macico(circulo(R), 0, 0),
    area: () => AB,
    volume: 'π·R²·h = 2π',
    V: AB * H,
  },
  moedas: {
    nome: 'Pilha empurrada', liso: true,
    /* o centro da moeda passeia numa curva suave; o pé da pilha fica parado */
    secao: (z, d) => {
      const u = z / H;
      const cx = d * (Math.sin(1.5 * Math.PI * u) * 0.9 + u * 0.4);
      const cy = d * 0.45 * Math.sin(Math.PI * u);
      return macico(circulo(R, cx, cy), cx, cy);
    },
    area: () => AB,
    volume: 'igual ao do cilindro: 2π',
    V: AB * H,
  },
  prismaReto: {
    nome: 'Prisma reto', liso: false,
    secao: () => macico(regular(5, AB), 0, 0),
    area: () => AB,
    volume: 'A<sub>b</sub>·h = 2π',
    V: AB * H,
  },
  prismaObliquo: {
    nome: 'Prisma oblíquo', liso: false,
    secao: (z, d) => {
      const cx = Math.tan((d * Math.PI) / 180) * z;
      return macico(regular(5, AB, 0, cx, 0), cx, 0);
    },
    area: () => AB,
    volume: 'A<sub>b</sub>·h = 2π',
    V: AB * H,
  },
  prismaTorcido: {
    nome: 'Prisma de base quadrada', liso: false, torcido: true,
    secao: (z, d) => macico(regular(4, AB, ((d * Math.PI) / 180) * (z / H)), 0, 0),
    area: () => AB,
    volume: 'igual ao do cilindro: 2π',
    V: AB * H,
  },
  cone: {
    nome: 'Cone reto', liso: true,
    secao: (z) => macico(circulo(R * (1 - z / H)), 0, 0),
    area: (z) => AB * (1 - z / H) ** 2,
    volume: '⅓·π·R²·h = 2π/3',
    V: (AB * H) / 3,
  },
  piramide: {
    nome: 'Pirâmide de base quadrada', liso: false,
    /* o vértice vai para (d, 0); cada seção é a base encolhida em direção a ele */
    secao: (z, d) => {
      const u = z / H, cx = d * u;
      return macico(regular(4, AB * (1 - u) ** 2, Math.PI / 4, cx, 0), cx, 0);
    },
    area: (z) => AB * (1 - z / H) ** 2,
    volume: '⅓·A<sub>b</sub>·h = 2π/3',
    V: (AB * H) / 3,
  },
  esfera: {
    nome: 'Esfera', liso: true,
    secao: (z) => macico(circulo(Math.sqrt(Math.max(0, R * R - (z - R) ** 2))), 0, 0),
    area: (z) => Math.PI * Math.max(0, R * R - (z - R) ** 2),
    volume: '4πR³/3 = 4π/3',
    V: (4 * Math.PI) / 3,
  },
  anticlepsidra: {
    nome: 'Anticlepsidra', liso: true, oco: true,
    /* cilindro de raio R e altura 2R, sem os dois cones de vértice no centro */
    secao: (z) => ({ ext: circulo(R), int: circulo(Math.abs(z - R)), cx: 0, cy: 0 }),
    area: (z) => Math.PI * (R * R - (z - R) ** 2),
    volume: 'π·R²·2R − 2·⅓·π·R²·R = 4π/3',
    V: (4 * Math.PI) / 3,
  },
};

/* ---------- os cenários (pares) ---------- */
export const CENARIOS = [
  {
    id: 'moedas', curto: 'Pilha de moedas', A: 'cilindro', B: 'moedas',
    deforma: { rotulo: 'Empurrar a pilha', min: 0, max: 1, passo: 0.01, padrao: 0.7, fmt: (d) => `${Math.round(d * 100)}%` },
    fatias: 18,
    resumo: 'Empurre a pilha de moedas para o lado: ela entorta, mas cada moeda continua sendo a mesma moeda. A altura é a mesma, toda seção é um círculo de mesma área — e o volume não muda.',
    porque: 'Os dois sólidos são feitos das mesmas moedas, só que arrumadas de outro jeito. Volume do cilindro: <b>V = π·R²·h = π·1²·2 = 2π</b>. A pilha empurrada tem o mesmo.',
    iguais: true,
  },
  {
    id: 'prismas', curto: 'Prisma reto × oblíquo', A: 'prismaReto', B: 'prismaObliquo',
    deforma: { rotulo: 'Inclinação', min: 0, max: 50, passo: 1, padrao: 30, fmt: (d) => `${d}°` },
    fatias: 12,
    resumo: 'O mesmo pentágono como base, a mesma altura. Inclinar o prisma é como deslizar um maço de cartas: cada seção é uma cópia da base, apenas deslocada.',
    porque: 'É daqui que vem <b>V = A<sub>b</sub>·h</b> para <b>qualquer</b> prisma, reto ou oblíquo — a aresta lateral inclinada não entra na conta, só a altura.',
    iguais: true,
  },
  {
    id: 'torcido', curto: 'Cilindro × prisma torcido', A: 'cilindro', B: 'prismaTorcido',
    deforma: { rotulo: 'Torção', min: 0, max: 180, passo: 1, padrao: 90, fmt: (d) => `${d}°` },
    fatias: 12,
    resumo: 'Formas diferentes, áreas iguais: o círculo de raio 1 e o quadrado de lado √π têm a mesma área. Torça o prisma — cada seção gira, mas a área não muda.',
    porque: 'As seções nem precisam ter a mesma forma: basta terem a mesma <b>área</b> em cada altura. O prisma torcido tem o volume do cilindro: <b>A<sub>b</sub>·h = π·2 = 2π</b>.',
    iguais: true,
  },
  {
    id: 'cone', curto: 'Cone × pirâmide', A: 'cone', B: 'piramide',
    deforma: { rotulo: 'Deslocar o vértice', min: 0, max: 1.2, passo: 0.01, padrao: 0.6, fmt: (d) => fmt(d) },
    fatias: 12,
    resumo: 'Bases de mesma área, mesma altura. Subindo o plano, as duas seções encolhem na mesma proporção — à altura z, o raio e o lado valem (1 − z/h) dos da base, e a área, (1 − z/h)² da área da base.',
    porque: 'Por isso cone e pirâmide têm a mesma fórmula, <b>V = ⅓·A<sub>b</sub>·h</b>, e ela não muda quando o vértice sai do centro: pirâmide oblíqua também é ⅓·A<sub>b</sub>·h.',
    iguais: true,
  },
  {
    id: 'esfera', curto: 'Esfera × anticlepsidra', A: 'esfera', B: 'anticlepsidra',
    deforma: null,
    fatias: 14,
    resumo: 'Tire de um cilindro equilátero dois cones com o vértice no centro: sobra a anticlepsidra. A seção vira um anel, e a área do anel é exatamente a do círculo da esfera na mesma altura.',
    porque: 'À distância t do centro, o círculo da esfera tem raio √(R² − t²): área <b>π(R² − t²)</b>. O anel tem raio de fora R e de dentro t: área <b>πR² − πt²</b> — a mesma. ' +
      'Logo <b>V<sub>esfera</sub> = π·R²·2R − 2·⅓·π·R²·R = 4πR³/3</b>.',
    iguais: true,
  },
  {
    id: 'contra', curto: 'Quando não vale', A: 'cilindro', B: 'cone',
    deforma: null,
    fatias: 10,
    resumo: 'Mesma base e mesma altura não bastam. Subindo o plano, a seção do cone encolhe e a do cilindro não: as áreas só coincidem no chão.',
    porque: 'O princípio exige seções de mesma área em <b>todas</b> as alturas. Aqui isso falha, e os volumes são diferentes: o cone tem <b>um terço</b> do volume do cilindro (2π/3 contra 2π).',
    iguais: false,
  },
];

export const porId = (id) => CENARIOS.find((c) => c.id === id);
export const solido = (chave) => SOLIDOS[chave];

/* soma das fatias: cada uma é um cilindro de base = seção do meio e altura h/n */
export function somaFatias(chave, n) {
  const s = SOLIDOS[chave], dz = H / n;
  let v = 0;
  for (let i = 0; i < n; i++) v += s.area((i + 0.5) * dz) * dz;
  return v;
}

/* ---------- a altura do corte ----------
   O plano anda de 1% em 1% da altura. Assim a área de qualquer seção é um número de até quatro
   casas vezes π, e a conta que aparece na tela fecha: antes saía "0,99π ≈ 3,09" (0,99π é 3,11). */
export const altura = (pct) => (pct * H) / 100;
export const porcento = (z) => Math.max(0, Math.min(100, Math.round((z / H) * 100)));

/** Em qual das n fatias (contadas de baixo, a partir de 0) o plano está. */
export const fatiaDe = (pct, n) => Math.min(n - 1, Math.floor((pct * n) / 100));
/** A altura da seção que vale: a do plano ou, fatiado (n > 0), a do meio da fatia. */
export const alturaDaSecao = (pct, n) => (n ? ((fatiaDe(pct, n) + 0.5) * H) / n : altura(pct));

/** "0,36π ≈ 1,13"; com "≈" na frente quando a área não cabe em quatro casas (só acontece fatiado). */
export function textoArea(a) {
  const k = Math.round((a / Math.PI) * 1e4) / 1e4;
  const exato = Math.abs(a / Math.PI - k) < 1e-9;
  if (exato && k === 0) return '0';
  const num = exato ? String(k).replace('.', ',') : fmt(k, 4);
  return `${exato ? '' : '≈ '}${k === 1 ? '' : num}π ≈ ${fmt(k * Math.PI)}`;
}
export const textoAltura = (pct, n) =>
  `z = ${fmt(altura(pct))} · ${n ? `fatia ${fatiaDe(pct, n) + 1} de ${n}` : `${pct}% da altura`}`;

export function veredito(C, d, pct, n) {
  const z = alturaDaSecao(pct, n), a = SOLIDOS[C.A].area(z, d), b = SOLIDOS[C.B].area(z, d);
  const varia = Math.abs(SOLIDOS[C.B].area(H / 2, d) - SOLIDOS[C.B].area(H, d)) > 1e-9;
  const meio = n && varia ? ' Fatiado, vale a seção do meio da fatia.' : '';
  if (C.iguais) {
    return '<span class="ok">Áreas iguais nesta altura</span> — e em qualquer outra: suba e desça o plano.' +
      (C.deforma && d ? ' A deformação muda a forma do sólido, nunca a área das seções.' : '') + meio;
  }
  if (Math.abs(a - b) < 1e-9) return 'No chão as duas seções são iguais (é a base). Suba o plano um pouco…';
  const p = (b / a) * 100;
  const quanto = b < 1e-9 ? 'a seção do cone virou um ponto, de área zero'
    : `a seção do cone tem ${p < 1 ? 'menos de 1' : fmt(p, 0)}% da área da do cilindro`;
  return `<span class="nao">Áreas diferentes</span>: ${quanto}. Basta uma altura assim para o princípio não se aplicar.${meio}`;
}

/* ---------- desenho ---------- */
/** Alturas dos anéis da malha. Na esfera eles se juntam nos polos: igualmente espaçados, o topo saía achatado. */
export function aneis(chave) {
  if (chave === 'esfera') return Array.from({ length: 49 }, (_, j) => (H / 2) * (1 - Math.cos((Math.PI * j) / 48)));
  const s = SOLIDOS[chave], m = s.torcido || chave === 'moedas' ? 72 : s.liso ? 48 : 1;
  return Array.from({ length: m + 1 }, (_, j) => (j / m) * H);
}

/** Meia largura da moldura das vistas de cima: cabe o quadrado de área π em qualquer giro. */
export const MOLDURA = 1.3;
/** A seção vista de cima, como o "d" de um path. No 3D o y vem para quem olha; no SVG, para
    baixo — é o mesmo lado. Trocar o sinal do y espelha a figura. */
export function vistaDeCima(chave, z, d) {
  const s = SOLIDOS[chave].secao(z, d);
  const volta = (p) => `M${p.map(([x, y]) => `${(x - s.cx).toFixed(3)},${(y - s.cy).toFixed(3)}`).join(' ')}Z`;
  return volta(s.ext) + (SOLIDOS[chave].oco ? volta(s.int) : '');
}

/** Os pontos [área, z] da curva do gráfico; fatiado, os degraus. */
export function curvaDaArea(chave, d, n) {
  const area = SOLIDOS[chave].area;
  if (!n) return Array.from({ length: 81 }, (_, i) => [area((i / 80) * H, d), (i / 80) * H]);
  return Array.from({ length: n }, (_, i) => { const a = area(((i + 0.5) * H) / n, d); return [[a, (i * H) / n], [a, ((i + 1) * H) / n]]; }).flat();
}

/** Quanto o plano sobe quando o ponteiro anda dy px (para baixo é positivo). A distância é a da
    câmera ao ponto agarrado; phi, o ângulo dela com a vertical. Vista bem de cima, a altura quase
    some na tela: sem o limite, 6 px levavam o plano do meio ao topo. */
export function subida(dy, { px, distancia, fov, phi }) {
  const porPixel = (2 * distancia * Math.tan((fov * Math.PI) / 360)) / px;
  return (-dy * porPixel) / Math.max(0.5, Math.sin(phi));
}

/* ---------- o endereço: par, deformação, fatias e altura do corte ---------- */
export const FATIAS = { min: 2, max: 40 };
export const CORTE = 40; // % da altura em que o plano começa

export function novoEstado(id = 'moedas') {
  const d = {};
  for (const c of CENARIOS) if (c.deforma) d[c.id] = c.deforma.padrao;
  return { id, d, corte: CORTE, fatias: true, n: porId(id).fatias };
}
export function paraBusca(e) {
  const c = porId(e.id), q = new URLSearchParams({ par: e.id });
  if (c.deforma && e.d[e.id] !== c.deforma.padrao) q.set('d', e.d[e.id]);
  q.set('fatias', e.fatias ? e.n : 0);
  if (e.corte !== CORTE) q.set('corte', e.corte);
  return `?${q}`;
}
/* número entre min e max, arredondado ao passo; qualquer outra coisa é null */
function numero(q, nome, min, max, passo = 1) {
  const t = q.get(nome), v = Number(t);
  if (!t || !t.trim() || !(v >= min && v <= max)) return null;
  return Number((Math.round(v / passo) * passo).toFixed(2));
}
export function daBusca(texto) {
  const q = new URLSearchParams(texto), c = porId(q.get('par'));
  if (!c) return novoEstado();
  const e = novoEstado(c.id), df = c.deforma;
  if (df) e.d[c.id] = numero(q, 'd', df.min, df.max, df.passo) ?? df.padrao;
  e.fatias = numero(q, 'fatias', 0, 0) === null;
  e.n = numero(q, 'fatias', FATIAS.min, FATIAS.max) ?? c.fatias;
  e.corte = numero(q, 'corte', 0, 100) ?? CORTE;
  return e;
}
