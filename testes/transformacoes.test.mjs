/* Transformações geométricas: a imagem é conferida pela definição (ponto médio, ângulo reto, giro com números
   complexos), a regra é lida do texto e calculada em cada vértice, as medidas da nota são refeitas com decimais
   e o desenho é lido do SVG, com a escala tirada dos números escritos nos eixos. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';

const T = await import(U + 'transformacoes.js');
const R = relato('Transformações');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const um = (l) => l[sorte(0, l.length - 1)];
const perto = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol;
const num = (t) => Number(t.replace(/−/g, '-').replace(',', '.'));
const limpo = (h) => h.replace(/<br>/g, '\n').replace(/<[^>]+>/g, '');
const lePar = (t) => {
  const m = t.match(/^\((−?[\d]+(?:,\d+)?)([,;]) (−?[\d]+(?:,\d+)?)\)$/);
  if (!m) return null;
  confere((m[2] === ';') === /\d,\d/.test(m[1] + m[3]), 'separador do par', t);
  return { x: num(m[1]), y: num(m[3]) };
};
/* "(6 − x, y)" vira conta; depois é só trocar x e y pelos números. */
function calcula(regra, p, letras = {}) {
  const m = regra.match(/^\((.+)[,;] (.+)\)$/);
  const conta = (t) => {
    const js = t
      .replace(/−/g, '-')
      .replace(/(\d),(\d)/g, '$1.$2')
      .replace(/(\d)([a-z])/g, '$1*$2');
    if (!/^[-+*.\d xyabk]+$/.test(js)) throw new Error(`regra estranha: ${regra}`);
    return Function(...'xyabk', `return ${js}`)(p.x, p.y, letras.a, letras.b, letras.k);
  };
  return { x: conta(m[1]), y: conta(m[2]) };
}
/* "3√5/2", "6" ou "5√2" em decimal */
const valor = (t) => {
  const m = t.match(/^(\d+(?:,\d+)?)?(?:√(\d+))?(?:\/(\d+))?$/);
  return ((m[1] ? num(m[1]) : 1) * Math.sqrt(m[2] ? Number(m[2]) : 1)) / Number(m[3] ?? 1);
};
/* " = 3√5 ≈ 6,71": o exato tem de bater com a medida, e o arredondado só pode vir com ≈ */
function medida(trecho, certo, onde) {
  const m = trecho.match(/^(?: = ([\d√/,]+))?(?: ≈ (\d+(?:,\d+)?))?$/);
  if (!m || (!m[1] && !m[2])) return confere(false, 'medida ilegível', trecho, onde);
  if (m[1]) {
    confere(perto(valor(m[1]), certo, 1e-9 * Math.max(1, certo)), 'medida exata', trecho, certo, onde);
    const raiz = m[1].match(/√(\d+)/);
    if (raiz) for (let i = 2; i * i <= raiz[1]; i++) confere(raiz[1] % (i * i), 'raiz por simplificar', trecho);
    confere(!!raiz === !!m[2], 'raiz sem o valor aproximado', trecho);
  }
  if (m[2]) confere(perto(num(m[2]), certo, 0.005000001), 'medida aproximada', trecho, certo, onde);
}
const dist = (p, q) => Math.hypot(p.x - q.x, p.y - q.y);

// ---- estados sorteados: inteiros quase sempre, às vezes com casas decimais
function sorteia(modo) {
  const c = () => (sorte(0, 5) ? sorte(-12, 12) : sorte(0, 1) ? sorte(-24, 24) / 2 : sorte(-3000, 3000) / 100);
  const e = T.novo();
  e.modo = modo;
  e.obj = Array.from({ length: sorte(3, 12) }, () => ({ x: c(), y: c() }));
  e.v = sorte(0, 9) ? { x: c(), y: c() } : { x: 0, y: sorte(0, 1) * 3 };
  e.giros = sorte(0, 3);
  e.eixo = um(Object.keys(T.EIXOS));
  e.k = sorte(0, 6) ? c() : 0;
  e.m = sorte(0, 5) ? { x: c(), y: c() } : { x: 0, y: 0 };
  for (const o in e.ver) e.ver[o] = !!sorte(0, 5);
  return e;
}
/* Os espelhos como ax + by = c, escritos aqui e não lidos do módulo. */
const RETA = (e) => ({ ox: [0, 1, 0], oy: [1, 0, 0], yx: [1, -1, 0], ymx: [1, 1, 0], xk: [1, 0, e.k], yk: [0, 1, e.k] })[e.eixo];

function confereContas(e) {
  const r = T.regra(e),
    img = T.imagem(e),
    nota = limpo(r.nota);
  const onde = JSON.stringify({ ...e, ver: 0 });
  const letras = e.modo === 'translacao' ? { a: e.v.x, b: e.v.y } : { a: e.m.x, b: e.m.y, k: e.k };
  const [a, b, c] = RETA(e);
  e.obj.forEach((p, i) => {
    const q = lePar(T.par(img[i]));
    confere(q && !/−0(?!,)/.test(T.par(img[i])), 'par ilegível', T.par(img[i]), onde);
    if (e.modo === 'translacao') confere(perto(q.x - p.x, e.v.x) && perto(q.y - p.y, e.v.y), 'translação', p, q, onde);
    if (e.modo === 'rotacao') {
      // multiplicar por i, uma vez por giro
      let [re, im] = [p.x, p.y];
      for (let g = 0; g < e.giros; g++) [re, im] = [re * 0 - im * 1, re * 1 + im * 0];
      confere(perto(q.x, re) && perto(q.y, im), 'rotação', p, q, onde);
    }
    if (e.modo === 'axial') {
      confere(perto((a * (p.x + q.x)) / 2 + (b * (p.y + q.y)) / 2, c), 'ponto médio fora do eixo', p, q, onde);
      confere(perto((q.x - p.x) * b - (q.y - p.y) * a, 0), 'segmento sem ângulo reto com o eixo', p, q, onde);
    }
    if (e.modo === 'central')
      confere(perto((p.x + q.x) / 2, e.m.x) && perto((p.y + q.y) / 2, e.m.y), 'M não é o ponto médio', p, q, onde);
    // a regra escrita, com números e com letras
    let s = p;
    if (e.modo === 'rotacao') for (let g = 0; g < e.giros; g++) s = calcula(r.dst, s);
    else s = calcula(r.dst, p);
    confere(perto(s.x, q.x) && perto(s.y, q.y), 'regra com números', r.dst, p, q);
    const g = calcula(T.regraGeral(e), p, letras);
    confere(perto(g.x, q.x) && perto(g.y, q.y), 'regra com letras', T.regraGeral(e), p, q);
  });
  confere(!/[( ]0 [−+]|[−+] 0(?:[;)]|, )|NaN|undefined|--|- −/.test(r.dst), 'regra mal escrita', r.dst);
  // isometria: distâncias iguais; só o espelho troca a orientação
  const area2 = (l) => l.reduce((s, p, i) => s + p.x * l[(i + 1) % l.length].y - l[(i + 1) % l.length].x * p.y, 0);
  e.obj.forEach((p, i) => confere(perto(dist(p, e.obj[0]), dist(img[i], img[0])), 'não é isometria', onde));
  confere(perto(area2(img), area2(e.obj) * (e.modo === 'axial' ? -1 : 1), 1e-4), 'orientação', onde);

  // a nota
  const vertice = (l) => l.charCodeAt(0) - 65;
  let m;
  if (e.modo === 'translacao') {
    if (e.v.x || e.v.y) {
      m = nota.match(/\|v\| = √\((.+?)² \+ (.+?)²\)(.*) unidades?\.$/);
      confere(m && [m[1], m[2]].every((t, j) => num(t.replace(/[()]/g, '')) === [e.v.x, e.v.y][j]), 'parcelas do módulo', nota);
      medida(m[3], Math.hypot(e.v.x, e.v.y), nota);
    } else confere(/nulo/.test(nota), 'vetor nulo', nota);
  } else if (e.modo === 'rotacao') {
    if (e.giros) {
      m = nota.match(/O([A-L]) = O\1′(.*)\.$/);
      medida(m[2], Math.hypot(e.obj[vertice(m[1])].x, e.obj[vertice(m[1])].y), nota);
      const ds = e.obj.map((p) => Math.hypot(p.x, p.y));
      confere(perto(ds[vertice(m[1])], Math.max(...ds)), 'não é o vértice mais longe', nota);
      confere(nota.includes(`${90 * e.giros}°`), 'graus do giro', nota);
      const w = calcula(nota.match(/⟼ (\(.*?\))/)[1], e.obj[0]);
      confere(perto(w.x, img[0].x) && perto(w.y, img[0].y), 'regra acumulada', nota);
    } else confere(/em cima/.test(nota), 'nota sem giro', nota);
  } else if (e.modo === 'axial') {
    m = nota.match(/dist\(([A-L]), eixo\) = dist\(\1′, eixo\)(.*?)\.(?:\n|$)/);
    const ds = e.obj.map((p) => Math.abs(a * p.x + b * p.y - c) / Math.hypot(a, b));
    medida(m[2], ds[vertice(m[1])], nota);
    confere(perto(ds[vertice(m[1])], Math.max(...ds)), 'não é o vértice mais longe', nota);
    const nome =
      { ox: 'no eixo x', oy: 'no eixo y', yx: 'na reta y = x', ymx: 'na reta y = −x' }[e.eixo] ??
      `na reta ${e.eixo[0]} = ${T.fmt(e.k)}`;
    confere(r.extra === `reflexão ${nome}`, 'nome do eixo', r.extra, nome);
  } else {
    m = nota.match(/M([A-L]) = M\1′(.*?)\.(?:\n|$)/);
    const ds = e.obj.map((p) => dist(p, e.m));
    medida(m[2], ds[vertice(m[1])], nota);
    confere(perto(ds[vertice(m[1])], Math.max(...ds)), 'não é o vértice mais longe', nota);
    confere(r.extra === `centro ${T.par(e.m)}`, 'nome do centro', r.extra);
  }
}

// ---- o desenho, lido do SVG
const LADO = 640;
function leSvg(s) {
  const l = [...s.matchAll(/<(\w+)((?: [\w-]+="[^"]*")*)(?:\/>|>([^<]*)<\/\1>)/g)].map(([, nome, at, txt]) => ({
    nome,
    txt,
    ...Object.fromEntries([...at.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]])),
  }));
  confere(l.map((x) => x.nome).join() === [...s.matchAll(/<(\w+)/g)].map((m) => m[1]).join(), 'SVG mal formado', s.slice(0, 200));
  return l;
}
function confereDesenho(e) {
  const v = T.vista(e),
    l = leSvg(T.desenho(e, v)),
    img = T.imagem(e),
    onde = JSON.stringify(e);
  const da = (c) => l.filter((x) => (x.class ?? '').split(' ').includes(c));
  // a escala: dois números de um mesmo eixo e o lugar dos eixos
  const [ex, ey] = da('axis'),
    oy = Number(ex.y1),
    ox = Number(ey.x1);
  const nums = da('ticklbl')
    .filter((t) => t.txt !== 'O')
    .map((t) => ({ n: num(t.txt), x: Number(t.x), y: Number(t.y), h: t['text-anchor'] === 'middle' }));
  const maior = nums.filter((t) => t.h).sort((p, q) => Math.abs(q.n) - Math.abs(p.n))[0];
  const u = (maior.x - ox) / maior.n;
  for (const t of nums)
    confere(t.h ? perto(t.x, ox + t.n * u, 0.4) : perto(t.y, oy - t.n * u + 4, 0.4), 'número fora do lugar no eixo', t, onde);
  const X = (p) => ox + p.x * u,
    Y = (p) => oy - p.y * u,
    tol = 0.6;
  const pts = (d) => [...d.matchAll(/[ML](-?[\d.]+) (-?[\d.]+)/g)].map((m) => [Number(m[1]), Number(m[2])]);
  const em = (p, [x, y], t = tol) => perto(X(p), x, t) && perto(Y(p), y, t);
  const figura = (c, alvo) => {
    const q = pts(da(c)[0].d);
    confere(q.length === alvo.length && alvo.every((p, i) => em(p, q[i])), `${c} fora do lugar`, onde);
  };
  figura('poly-obj', e.obj);
  figura('poly-img', img);
  for (const [c, alvo, sinal] of [
    ['lbl-obj', e.obj, ''],
    ['lbl-img', img, '′'],
  ]) {
    const nomes = da(c).filter((t) => !t.class.includes('coord')),
      pares = da(c).filter((t) => t.class.includes('coord'));
    confere(pares.length === (e.ver.coords ? alvo.length : 0), 'coordenadas ligadas ou não', onde);
    alvo.forEach((p, i) => {
      confere(
        nomes[i].txt === String.fromCharCode(65 + i) + sinal && perto(Number(nomes[i].x), X(p), 9.7),
        'nome do vértice',
        nomes[i],
        onde,
      );
      if (pares[i])
        confere(perto(lePar(pares[i].txt).x, p.x) && perto(lePar(pares[i].txt).y, p.y), 'par no desenho', pares[i], p);
      const fim = Number(nomes[i].x) + (nomes[i]['text-anchor'] === 'end' ? 0 : (e.ver.coords ? T.par(p).length : 2) * 6.4);
      confere(fim <= LADO + 1, 'texto cortado na borda', T.par(p), fim, onde);
    });
  }
  // tudo o que se vê cabe no quadro, e a origem também
  for (const p of [...e.obj, ...img, { x: 0, y: 0 }])
    confere(X(p) > 5 && X(p) < LADO - 5 && Y(p) > 5 && Y(p) < LADO - 5, 'ponto fora do quadro', p, onde);
  confere(!e.ver.grade === !da('g-line').length, 'grade ligada ou não', onde);
  // trajetos
  const tr = da('trace'),
    mexe = e.obj.map((p, i) => [p, img[i]]).filter(([p, q]) => dist(p, q) > 0);
  if (!e.ver.trajetos) confere(!tr.length, 'trajeto que não devia aparecer', onde);
  else if (e.modo === 'rotacao') {
    confere(tr.length === mexe.length, 'arcos', onde);
    mexe.forEach(([p, q], i) => {
      const a = pts(tr[i].d),
        raio = Math.hypot(p.x, p.y) * u;
      confere(
        em(p, a[0]) && em(q, a.at(-1)) && a.every(([x, y]) => perto(Math.hypot(x - ox, y - oy), raio, 1)),
        'arco fora da circunferência',
        p,
        onde,
      );
      confere(
        a.every(([x, y]) => x > 0 && x < LADO && y > 0 && y < LADO),
        'arco cortado pelo quadro',
        onde,
      );
      let volta = 0;
      for (let j = 1; j < a.length; j++)
        volta += Math.asin(
          Math.max(-1, Math.min(1, ((a[j - 1][0] - ox) * (oy - a[j][1]) - (oy - a[j - 1][1]) * (a[j][0] - ox)) / raio ** 2)),
        );
      if (raio > 40) confere(perto(volta, (Math.PI / 2) * e.giros, 0.1), 'sentido do giro', p, volta, onde);
    });
  } else if (e.modo !== 'translacao') {
    confere(
      tr.length === mexe.length &&
        mexe.every(([p, q], i) => em(p, [Number(tr[i].x1), Number(tr[i].y1)]) && em(q, [Number(tr[i].x2), Number(tr[i].y2)])),
      'segmento PP′',
      onde,
    );
  } else if (tr.length) {
    const [dx, dy] = [e.v.x, -e.v.y];
    for (const t of tr) {
      const [a, b] = [t.x2 - t.x1, t.y2 - t.y1],
        c = Math.hypot(a, b) * Math.hypot(dx, dy);
      if (Math.hypot(a, b) > 10) confere((a * dx + b * dy) / c > 0.99, 'seta em outra direção', t, onde);
    }
  }
  if (e.modo === 'axial') {
    const [a, b, c] = RETA(e),
      t = da('eixo')[0],
      no = (x, y) => (a * (x - ox)) / u + (b * (oy - y)) / u - c;
    confere(
      t && perto(no(+t.x1, +t.y1), 0, 0.05) && perto(no(+t.x2, +t.y2), 0, 0.05) && Math.hypot(t.x2 - t.x1, t.y2 - t.y1) > 200,
      'espelho fora do lugar',
      t,
      onde,
    );
  }
  if (e.modo === 'axial' && e.ver.trajetos)
    mexe.forEach(([p, q], i) => {
      const b = da('pt-ref')[i];
      confere(em({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 }, [Number(b.cx), Number(b.cy)]), 'ponto médio fora do lugar', onde);
    });
  if (e.modo === 'translacao' && Math.hypot(e.v.x, e.v.y) * u > 20) {
    const t = da('vecline')[0],
      ponta = da('vechead')
        .at(-1)
        .d.match(/M(-?[\d.]+) (-?[\d.]+)/);
    confere(
      em({ x: 0, y: 0 }, [Number(t.x1), Number(t.y1)]) && em(e.v, [Number(ponta[1]), Number(ponta[2])]),
      'vetor fora do lugar',
      onde,
    );
  }
  if (e.modo === 'central')
    confere(
      da('eixolbl')[0].txt === 'M' && da('pt-ref').some((b) => em(e.m, [Number(b.cx), Number(b.cy)])),
      'centro fora do lugar',
      onde,
    );
  if (e.modo === 'translacao' && (e.v.x || e.v.y)) confere(da('veclbl')[0].txt === `v = ${T.par(e.v)}`, 'nome do vetor', onde);

  // a animação sai do objeto e chega à imagem
  const giro = { de: 0, ate: 90 * e.giros };
  const ini = T.noMeio(e, { t: 0, ...giro }),
    fim = T.noMeio(e, { t: 1, ...giro });
  e.obj.forEach((p, i) => confere(perto(dist(ini[i], p), 0) && perto(dist(fim[i], img[i]), 0), 'animação', onde));
  confere(
    !leSvg(T.desenho(e, v, { t: 0.4, ...giro })).some((x) => x.class?.includes('lbl-img')),
    'nome no meio da animação',
    onde,
  );
}

// ---- arrastar e andar com as setas
function confereArraste(e) {
  const a = um(T.alcas(e)),
    v0 = T.vista(e);
  let v = v0;
  const onde = JSON.stringify({ ...e, alca: a.id });
  const toca = (px, py) => {
    const x = Math.round((px - v.OX) / v.U),
      y = Math.round((v.OY - py) / v.U);
    const mudou = T.leva(e, a.id, x, y);
    if (mudou) v = T.afasta(v, e, px, py, v0.U / 2);
    return mudou;
  };
  let [px, py] = [T.PX(v, a.x), T.PY(v, a.y)];
  const [fx, fy] = [sorte(4, 636), sorte(4, 636)];
  for (let i = 1; i <= 8; i++) toca(px + ((fx - px) * i) / 8, py + ((fy - py) * i) / 8);
  // dedo parado: o ponto não anda mais, e está debaixo dele
  const antes = JSON.stringify(e);
  for (let i = 0; i < 5; i++) toca(fx, fy);
  confere(JSON.stringify(e) === antes, 'o ponto foge com o dedo parado', onde);
  const p = T.alcas(e).find((q) => q.id === a.id),
    no = (c, dedo) => Math.abs(p[c]) === T.LIM || perto(p[c], dedo, 0.51);
  const eixo = a.id === 'eixo' ? (e.eixo === 'xk' ? ['x'] : ['y']) : ['x', 'y'];
  for (const c of eixo)
    confere(no(c, c === 'x' ? (fx - v.OX) / v.U : (v.OY - fy) / v.U), 'o ponto não está debaixo do dedo', c, p, onde);
  confere(v.U >= v0.U / 2 - 1e-9 && v.U <= v0.U + 1e-9, 'escala durante o arraste', onde);

  const q = { ...p },
    [dx, dy] = um([
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      [5, 0],
      [0, -5],
    ]);
  T.anda(e, a.id, dx, dy);
  const d = T.alcas(e).find((w) => w.id === a.id),
    so = eixo.length === 1 ? eixo[0] : null;
  for (const [c, dc] of [
    ['x', dx],
    ['y', dy],
  ]) {
    if (so && c !== so) continue;
    const anda = Math.max(-T.LIM, Math.min(T.LIM, q[c] + dc));
    confere(
      dc ? Number.isInteger(d[c]) && Math.abs(d[c] - q[c]) <= Math.abs(dc) && Math.abs(d[c] - anda) < 1 : d[c] === q[c],
      'seta do teclado',
      c,
      q,
      d,
      [dx, dy],
    );
  }
  // um nome para cada ponto de pegar
  const nomes = T.alcas(e).map((w) => w.nome);
  confere(
    new Set(nomes.map((n) => n.split(/ ?[,=]/)[0])).size === nomes.length && nomes.every((n) => !/undefined|NaN/.test(n)),
    'pontos de pegar com o mesmo nome',
    nomes,
  );
}

// ---- mexer na figura
function confereFigura(e) {
  const onde = JSON.stringify(e.obj),
    n = e.obj.length,
    antes = structuredClone(e.obj);
  confere(T.podeFixar(e) === T.imagem(e).every((p) => Math.max(Math.abs(p.x), Math.abs(p.y)) <= 30), 'pode fixar', onde);
  const f = structuredClone(e),
    alvo = T.imagem(e);
  T.fixa(f);
  confere(JSON.stringify(f.obj) === JSON.stringify(T.podeFixar(e) ? alvo : e.obj), 'fixar a imagem', onde);
  T.insere(e);
  confere(e.obj.length === Math.min(12, n + 1), 'inserir vértice', onde);
  if (n < 12) {
    const i = e.obj.findIndex((p, j) => JSON.stringify(p) !== JSON.stringify(antes[j])),
      p = e.obj[i],
      [a, b] = [antes[i - 1], antes[i % n]];
    confere(
      perto(dist(a, p), dist(p, b), 0.03) && perto(dist(a, p) + dist(p, b), dist(a, b), 0.03),
      'vértice novo fora do meio do lado',
      a,
      p,
      b,
    );
    confere(
      antes.every((q, j) => dist(a, b) >= dist(q, antes[(j + 1) % n]) - 1e-9),
      'não é o lado mais comprido',
      onde,
    );
  }
  while (e.obj.length > 3) T.tira(e);
  T.tira(e);
  confere(e.obj.length === 3, 'menos de três vértices', onde);
}

const N = casos(900);
for (let i = 0; i < N; i++)
  for (const modo of T.MODOS) {
    const e = sorteia(modo);
    confereContas(e);
    if (i % 3 === 0) confereDesenho(e);
    // o link devolve o mesmo estado e não tem nada que precise de código (%)
    const l = T.paraLink(e);
    confere(JSON.stringify(T.doLink(l)) === JSON.stringify(e) && !l.includes('%'), 'link', l, e);
    confereArraste(sorteia(modo));
    confereFigura(sorteia(modo));
  }

// ---- figuras prontas e links estragados
const inicio = JSON.stringify(T.novo());
confere(T.paraLink(T.novo()) === 't=translacao' && JSON.stringify(T.doLink('')) === inicio, 'link do início');
for (const f of Object.keys(T.FIGURAS)) {
  const e = T.novo();
  T.trocaFigura(e, f);
  confere(T.figuraDe(e.obj) === f && T.figuraDe(T.doLink(T.paraLink(e)).obj) === f, 'figura pronta', f);
  T.leva(e, 'v0', 9, 9);
  confere(T.figuraDe(e.obj) === null, 'figura mexida ainda marcada', f);
}
for (const l of [
  't=x',
  'f=toString',
  'e=constructor',
  'e=__proto__',
  'p=1_1_2',
  'p=1_1_2_2',
  'p=1_1_5_1_99_4',
  'p=1_1_5_1_<b>_4',
  'v=3',
  'v=31_0',
  'v=1e1_2',
  'g=7',
  'g=-1',
  'k=NaN',
  'k=',
  'm=1_',
  'm=Infinity_0',
  `p=${'1_'.repeat(25)}1`,
  '%E0%A4%A',
])
  confere(JSON.stringify(T.doLink(l)) === inicio, 'link estragado', l, T.doLink(l));
confere(
  Object.values(T.doLink('t=axial&o=0').ver).every((x) => !x),
  'opções desligadas no link',
);
confere(T.lim(99) === 30 && T.lim(-99) === -30 && T.lim(1.239) === 1.24 && Object.is(T.lim(-0.001), 0), 'limite dos campos');

R.fim(`${mil(feitas)} conferências`);
