/* ==========================================================================
   AS QUESTÕES DE reta-e-circunferencia: o desafio da tela e a folha para
   imprimir sorteiam daqui.

   Cada questão traz o enunciado, os itens que o aluno responde e o gabarito:
     itens  [{ id, rot, tipo, v }]  tipo 'num' (v: p + q√r) · 'par' (v: { x, y }) · 'esc' (op, v)
                                    'eq' (v: { r } ou { C, R2 }; vale qualquer forma da equação)
     fig    itens de analitica-figuras.js, quando o enunciado traz um desenho
     alvo   { r } ou { C, R2 } quando a resposta é desenhada no plano
     folga  true se a folha deve deixar espaço para a conta
   ========================================================================== */
import { inteiro as sorteia, naoZero, escolhe, embaralha, moeda, MENOS } from './matematica.js';
import {
  F, pt, fVal, fIgual, fSoma, fSub, fMul, fAbs, fCmp, mesmo, retaPor, valorEm, angular, linear, hGeral, hReduzida, hPar, hF, hS, hSPar, hCirc, hCircGeral, paralelaPor, perpendicularPor, distancia, dist2, medio, distPontoReta, det3,
  duasRetas, raizS, sVal, deF, lugar, tangenteEm, retaCirc, leEquacao,
  contaDistancia, contaMedio, contaReta, contaPontoReta, contaParalela, contaArea, contaDuas, contaSistema, contaCirc, contaCompleta, contaLugar, contaTangente, contaRetaCirc, contaPontos,
} from './analitica.js';
import { COR } from './analitica-figuras.js';

const p = (h) => `<p>${h}</p>`;
const nw = (h) => `<span class="nw">${h}</span>`;
const S = (f) => deF(typeof f === 'number' ? F(f) : f);
const num = (id, rot, v) => ({ id, rot, tipo: 'num', v });
const par = (id, rot, P) => ({ id, rot, tipo: 'par', v: { x: P.x.q ? P.x : deF(P.x), y: P.y.q ? P.y : deF(P.y) } });
const eq = (rot, v) => ({ id: 'eq', rot, tipo: 'eq', v });
const esc = (id, rot, op, v) => ({ id, rot, tipo: 'esc', op, v });
const ip = (m = 6) => pt(sorteia(-m, m), sorteia(-m, m));
const inteiroP = (P) => P.x.d === 1n && P.y.d === 1n;
const curta = (r, k = 12) => [r.a, r.b].every((n) => (n < 0n ? -n : n) <= k) && (r.c < 0n ? -r.c : r.c) <= 4 * k;
const dentro = (P, m) => Math.abs(fVal(P.x)) <= m && Math.abs(fVal(P.y)) <= m;
/** Reta de coeficientes pequenos por um ponto inteiro; `eixos` aceita horizontal e vertical. */
function umaReta(k = 4, eixos = false) {
  for (;;) {
    const a = sorteia(-k, k), b = sorteia(-k, k); if (!(a || b) || (!eixos && !(a && b))) continue;
    const r = paralelaPor({ a: BigInt(a), b: BigInt(b) }, ip(5)); if (curta(r)) return r;
  }
}
const retaCom = (a, b, P) => paralelaPor({ a: BigInt(a), b: BigInt(b) }, P);
const escrita = (r) => (r.b !== 0n && r.a !== 0n && angular(r).d <= 4n && linear(r).d === 1n && moeda() ? hReduzida(r) : hGeral(r));
/** Vetores inteiros sobre a circunferência de raio² R2. */
const vetores = (R2) => { const l = [], m = Math.floor(Math.sqrt(R2)); for (let x = -m; x <= m; x++) for (let y = -m; y <= m; y++) if (x * x + y * y === R2) l.push([x, y]); return l; };
const soma = (P, [x, y]) => ({ x: fSoma(P.x, F(x)), y: fSoma(P.y, F(y)) });

/* ---------- reta ---------- */
const PITAG = [[3, 4], [4, 3], [6, 8], [8, 6], [5, 12], [12, 5]];
function qDistancia() {
  for (;;) {
    const A = ip(6), v = moeda(.5) ? escolhe(PITAG) : [sorteia(1, 9), sorteia(1, 9)], B = soma(A, v.map((n) => n * (moeda() ? 1 : -1)));
    if (!dentro(B, 9)) continue;
    return { html: p(`Dados os pontos ${nw(`<i>A</i>${hPar(A)}`)} e ${nw(`<i>B</i>${hPar(B)}`)}, calcule a distância entre eles e as coordenadas do ponto médio de <i>AB</i>.`), folga: true,
      itens: [num('d', 'Distância', distancia(A, B)), par('m', 'Ponto médio', medio(A, B))], gab: contaDistancia(A, B) + contaMedio(A, B) };
  }
}
function qEquacao() {
  for (;;) {
    const A = ip(6), B = ip(6); if (mesmo(A, B)) continue;
    const r = retaPor(A, B); if (!curta(r) || ((r.a === 0n || r.b === 0n) && moeda(.6))) continue;
    return { html: p(`Escreva a equação geral da reta que passa por ${nw(`<i>A</i>${hPar(A)}`)} e ${nw(`<i>B</i>${hPar(B)}`)}.`), folga: true, itens: [eq('Equação', { r })], gab: contaReta(A, B) };
  }
}
function qParalela() {
  for (;;) {
    const r = umaReta(4), P = ip(6), perp = moeda(), s = perp ? perpendicularPor(r, P) : paralelaPor(r, P);
    if (valorEm(r, P).n === 0n || !curta(s)) continue;
    return { html: p(`Escreva a equação geral da reta <i>s</i> que passa por ${nw(`<i>P</i>${hPar(P)}`)} e é ${perp ? 'perpendicular' : 'paralela'} à reta <i>r</i>: ${nw(escrita(r))}.`), folga: true, itens: [eq('Equação de s', { r: s })], gab: contaParalela(P, r, perp) };
  }
}
function qPontoReta() {
  for (;;) {
    const v = escolhe([[3, 4], [4, 3], [3, -4], [4, -3], [5, 12], [12, -5], [6, 8], [1, 1], [1, -1], [1, 2], [2, -1]]), r = retaCom(...v, ip(6)), P = ip(7), k = fAbs(valorEm(r, P));
    const n = r.a * r.a + r.b * r.b, limpa = n === 25n ? k.n % 5n === 0n : n === 169n ? k.n % 13n === 0n : k.n <= 20n;
    if (!k.n || !limpa || !curta(r, 13)) continue;
    return { html: p(`Calcule a distância do ponto ${nw(`<i>P</i>${hPar(P)}`)} à reta <i>r</i>: ${nw(hGeral(r))}.`), folga: true, itens: [num('d', 'Distância', distPontoReta(P, r))], gab: contaPontoReta(P, r) };
  }
}
function qCruza() {
  for (;;) {
    const r = umaReta(4), s = umaReta(4), d = duasRetas(r, s); if (!d.ponto || !inteiroP(d.ponto) || !dentro(d.ponto, 8)) continue;
    return { html: p(`Encontre o ponto comum às retas <i>r</i>: ${nw(hGeral(r))} e <i>s</i>: ${nw(hGeral(s))}.`), folga: true, itens: [par('i', 'Ponto comum', d.ponto)], gab: contaSistema(r, s) };
  }
}
export const DUAS = ['paralelas', 'coincidentes', 'perpendiculares', 'concorrentes, sem formar 90°'];
function qDuas() {
  const caso = sorteia(0, 3);
  for (;;) {
    const r = umaReta(4), P = ip(6);
    const s = caso === 0 ? paralelaPor(r, P) : caso === 1 ? r : caso === 2 ? perpendicularPor(r, P) : umaReta(4), d = duasRetas(r, s);
    if (d.pos !== ['paralelas', 'coincidentes', 'perpendiculares', 'concorrentes'][caso] || !curta(s)) continue;
    // A segunda equação sai multiplicada, para a comparação não ser só de olhar.
    const k = caso === 1 ? escolhe([2, 3, -2]) : caso === 0 ? escolhe([1, 2, 3]) : 1, m = (n) => String(n * BigInt(k)), t = [m(s.a), m(s.b), m(s.c)].map(Number);
    const L = (n, x, i) => (n ? `${i ? (n < 0 ? ` ${MENOS} ` : ' + ') : n < 0 ? MENOS : ''}${Math.abs(n) === 1 && x ? '' : Math.abs(n)}${x}` : '');
    const hs = `${L(t[0], '<i>x</i>', 0)}${L(t[1], '<i>y</i>', 1)}${L(t[2], '', 1)} = 0`, hr = k === 1 ? hGeral(r) : escrita(r);
    return { html: p(`Qual é a posição relativa das retas <i>r</i>: ${nw(hr)} e <i>s</i>: ${nw(hs)}?`), itens: [esc('p', 'Posição', DUAS, DUAS[caso])], gab: caso > 1 ? contaDuas(r, s).split('<p class="mat conta sis">')[0] : contaDuas(r, s).split('<p>A distância entre elas')[0] };
  }
}
function qArea() {
  for (;;) {
    const A = ip(5), B = ip(5), P = ip(5), D = det3(A, B, P); if (!D.n) continue;
    const [a, b, c] = ['A', 'B', 'C'].map((n, i) => nw(`<i>${n}</i>${hPar([A, B, P][i])}`));
    if (moeda()) return { html: p(`Calcule a área do triângulo de vértices ${a}, ${b} e ${c}.`), folga: true, itens: [num('a', 'Área', deF(fAbs(fMul(D, F(1, 2)))))], gab: contaArea(A, B, P, 'C') };
    // Alinhados: o terceiro ponto sai da reta AB, com uma coordenada trocada por k.
    const r = retaPor(A, B); if (!r.a || !r.b) continue;
    const noX = moeda(), t = naoZero(-6, 6), Q = noX ? { x: F(-(r.b * BigInt(t) + r.c), r.a), y: F(t) } : { x: F(t), y: F(-(r.a * BigInt(t) + r.c), r.b) };
    if (!inteiroP(Q) || !dentro(Q, 9) || mesmo(Q, A) || mesmo(Q, B)) continue;
    const k = noX ? Q.x : Q.y, cC = nw(`<i>C</i>(${noX ? `<i>k</i>, ${hF(Q.y)}` : `${hF(Q.x)}, <i>k</i>`})`);
    return { html: p(`Para que valor de <i>k</i> os pontos ${a}, ${b} e ${cC} estão alinhados?`), folga: true, itens: [num('k', 'k', deF(k))],
      gab: p(`Alinhados quer dizer que C está na reta AB. Ache a equação dela.`) + contaReta(A, B) + p(`Troque ${noX ? '<i>y</i>' : '<i>x</i>'} por ${hF(noX ? Q.y : Q.x)}: o valor de ${noX ? '<i>x</i>' : '<i>y</i>'} é ${nw(`<i>k</i> = ${hF(k)}`)}.`) };
  }
}

/* ---------- circunferência ---------- */
const R2S = [1, 4, 9, 16, 25, 36, 2, 3, 5, 7, 10, 12, 13];
function qCirc() {
  const caso = escolhe(['raio', 'ponto', 'diametro']);
  if (caso === 'raio') {
    const C = ip(5), R2 = F(escolhe(R2S));
    return { html: p(`Escreva a equação reduzida da circunferência de centro ${nw(`<i>C</i>${hPar(C)}`)} e raio ${nw(hS(raizS(R2)))}.`), itens: [eq('Equação', { C, R2 })], gab: contaCirc(C, R2).split('<p>Desenvolva')[0].replace(new RegExp(`(<p class="mat conta">[^]*?</p>)[^]*$`), '$1') };
  }
  for (;;) {
    const A = ip(6), B = ip(6); if (mesmo(A, B)) continue;
    if (caso === 'ponto') {
      const R2 = dist2(A, B); if (fVal(R2) > 60) continue;
      return { html: p(`Uma circunferência tem centro ${nw(`<i>C</i>${hPar(A)}`)} e passa por ${nw(`<i>P</i>${hPar(B)}`)}. Escreva a equação reduzida dela.`), folga: true, itens: [eq('Equação', { C: A, R2 })], gab: p('O raio é a distância do centro até P.') + contaDistancia(A, B, 'C', 'P') + `<p class="mat conta">${hCirc(A, R2)}</p>` };
    }
    const C = medio(A, B); if (!inteiroP(C)) continue;
    const R2 = dist2(C, B);
    return { html: p(`Os pontos ${nw(`<i>A</i>${hPar(A)}`)} e ${nw(`<i>B</i>${hPar(B)}`)} são as pontas de um diâmetro. Escreva a equação reduzida da circunferência.`), folga: true, itens: [eq('Equação', { C, R2 })], gab: p('O centro é o ponto médio do diâmetro, e o raio é a distância do centro até B.') + contaMedio(A, B).replace('<i>M</i>', '<i>C</i>') + contaDistancia(C, B, 'C', 'B') + `<p class="mat conta">${hCirc(C, R2)}</p>` };
  }
}
function qCentro() {
  let C; do C = ip(6); while (!C.x.n && !C.y.n);
  const R2 = F(escolhe([1, 4, 9, 16, 25, 36, 49, 2, 5, 10]));
  return { html: p(`Encontre o centro e o raio da circunferência ${nw(hCircGeral(C, R2))}.`), folga: true, itens: [par('c', 'Centro', C), num('r', 'Raio', raizS(R2))], gab: contaCompleta(C, R2).replace(/^<p class="mat conta">.*?<\/p>/, '') };
}
export const LUG = ['interno', 'na circunferência', 'externo'];
function qLugar() {
  const k = sorteia(-1, 1);
  for (;;) {
    const C = ip(4), R2 = escolhe([4, 9, 16, 25, 5, 10, 13, 20]), P = k ? ip(8) : soma(C, escolhe(vetores(R2))); if (lugar(P, C, F(R2)) !== k || mesmo(P, C)) continue;
    // Longe demais não tem graça: a diferença entre d e r fica perto de um raio.
    if (k > 0 && fVal(dist2(P, C)) > 4 * R2) continue;
    const geral = moeda(.35), l = geral ? hCircGeral(C, F(R2)) : hCirc(C, F(R2));
    return { html: p(`O ponto ${nw(`<i>P</i>${hPar(P)}`)} é interno, externo ou está na circunferência ${nw(l)}?`), folga: true, itens: [esc('p', 'Posição de P', LUG, LUG[k + 1])], gab: (geral ? contaCompleta(C, F(R2)).replace(/^<p class="mat conta">.*?<\/p>/, '') : '') + contaLugar(P, C, F(R2)) };
  }
}
function qTangente() {
  for (;;) {
    const C = ip(4), R2 = escolhe([25, 5, 10, 13, 17, 20, 2, 8, 100]), T = soma(C, escolhe(vetores(R2))), r = tangenteEm(T, C); if (!curta(r) || !dentro(T, 9)) continue;
    return { html: p(`Escreva a equação geral da reta tangente à circunferência ${nw(hCirc(C, F(R2)))} no ponto ${nw(`<i>T</i>${hPar(T)}`)}.`), folga: true, itens: [eq('Equação', { r })], gab: contaTangente(T, C, 'T') };
  }
}

/* ---------- as duas juntas ---------- */
export const RC = ['secante', 'tangente', 'externa'];
function qRetaCirc() {
  const alvo = escolhe(RC);
  for (;;) {
    const r = retaCom(...escolhe([[3, 4], [4, 3], [3, -4], [4, -3], [1, 1], [1, -1]]), ip(6)), C = ip(5), R = sorteia(1, 6), q = retaCirc(r, C, F(R * R)); if (q.pos !== alvo || !curta(r)) continue;
    if (r.a * r.a + r.b * r.b === 25n && q.d.p.d !== 1n) continue;
    if (fVal(q.d2) > 100 || (alvo === 'externa' && sVal(q.d) - R < 0.4) || (alvo === 'secante' && R - sVal(q.d) < 0.4)) continue;
    return { html: p(`Calcule a distância do centro da circunferência λ: ${nw(hCirc(C, F(R * R)))} até a reta <i>r</i>: ${nw(hGeral(r))}. A reta é secante, tangente ou externa?`), folga: true, itens: [num('d', 'Distância', q.d), esc('p', 'A reta é', RC, alvo)], gab: contaRetaCirc(r, C, F(R * R)) };
  }
}
function qPontos() {
  for (;;) {
    const C = moeda(.3) ? pt(0, 0) : ip(3), R2 = escolhe([5, 10, 13, 17, 25, 25, 50]), l = vetores(R2), A = soma(C, escolhe(l)), B = soma(C, escolhe(l)); if (mesmo(A, B) || !fSub(A.x, B.x).n) continue;
    const r = retaPor(A, B), m = angular(r); if (m.d !== 1n || (!m.n && moeda(.8)) || Math.abs(fVal(m)) > 3 || !dentro(A, 9) || !dentro(B, 9)) continue;
    const [E, G] = fCmp(A.x, B.x) < 0 ? [A, B] : [B, A];
    return { html: p(`Encontre os pontos em que a reta ${nw(hReduzida(r))} corta a circunferência ${nw(hCirc(C, F(R2)))}.`), folga: true, itens: [par('e', 'O de menor x', E), par('f', 'O de maior x', G)], gab: contaPontos(r, C, F(R2)) };
  }
}
function qGrafico() {
  if (moeda()) {
    for (;;) {
      const A = ip(4), B = ip(4); if (mesmo(A, B)) continue;
      const r = retaPor(A, B); if (!curta(r, 6) || ((!r.a || !r.b) && moeda(.6)) || fVal(dist2(A, B)) < 8) continue;
      return { html: p('Escreva a equação geral da reta desenhada no plano.'), fig: [{ t: 'reta', r, cor: COR.r }, { t: 'pt', P: A, cor: COR.r, nome: 'A' }, { t: 'pt', P: B, cor: COR.r, nome: 'B' }], itens: [eq('Equação', { r })], gab: p(`No gráfico, ${nw(`<i>A</i>${hPar(A)}`)} e ${nw(`<i>B</i>${hPar(B)}`)}.`) + contaReta(A, B) };
    }
  }
  for (;;) {
    const C = ip(3), R = sorteia(1, 5); if (Math.max(Math.abs(fVal(C.x)), Math.abs(fVal(C.y))) + R > 5.6) continue;
    return { html: p('Escreva a equação reduzida da circunferência desenhada no plano.'), fig: [{ t: 'circ', C, R2: F(R * R), cor: COR.c }, { t: 'pt', P: C, cor: COR.c, nome: 'C' }], itens: [eq('Equação', { C, R2: F(R * R) })], gab: p(`No gráfico, o centro é ${hPar(C)} e o raio é ${R}.`) + `<p class="mat conta">${hCirc(C, F(R * R))}</p>` };
  }
}
function qDesenhar() {
  if (moeda()) {
    for (;;) {
      const A = ip(4), B = ip(4); if (mesmo(A, B)) continue;
      const r = retaPor(A, B); if (!curta(r, 5) || !r.a || !r.b || fVal(dist2(A, B)) < 5) continue;
      return { html: p(`Desenhe a reta ${nw(escrita(r))} no plano cartesiano.`), itens: [], alvo: { r }, gab: p(`Bastam dois pontos. Por exemplo, ${hPar(A)} e ${hPar(B)} satisfazem a equação.`), fig: null, resposta: [{ t: 'reta', r, cor: COR.r }, { t: 'pt', P: A, cor: COR.r, nome: '' }, { t: 'pt', P: B, cor: COR.r, nome: '' }] };
    }
  }
  for (;;) {
    const C = ip(3), R = sorteia(1, 5); if (Math.max(Math.abs(fVal(C.x)), Math.abs(fVal(C.y))) + R > 5.6) continue;
    const R2 = F(R * R); if (!C.x.n && !C.y.n && R === 2) continue;
    return { html: p(`Desenhe a circunferência ${nw(moeda(.3) ? hCircGeral(C, R2) : hCirc(C, R2))} no plano cartesiano.`), itens: [], alvo: { C, R2 }, gab: p(`O centro é ${hPar(C)} e o raio é ${R}.`), fig: null, resposta: [{ t: 'circ', C, R2, cor: COR.c }, { t: 'pt', P: C, cor: COR.c, nome: 'C' }] };
  }
}

/* ---------- verdadeiro ou falso ---------- */
export const FRASES = [
  { id: 'paralelas', v: true, f: 'Duas retas diferentes com o mesmo coeficiente angular são paralelas.', por: 'Elas têm a mesma inclinação e nunca se encontram.' },
  { id: 'perp', v: false, f: 'Duas retas são perpendiculares quando os coeficientes angulares são opostos, como 2 e −2.', por: 'O produto precisa ser −1: a perpendicular de uma reta com coeficiente 2 tem coeficiente −1/2.' },
  { id: 'vertical', v: false, f: 'Toda reta do plano tem equação da forma y = mx + n.', por: 'A reta vertical não tem coeficiente angular: a equação dela é x = k.' },
  { id: 'geral', v: true, f: 'As equações x − 2y + 3 = 0 e 2x − 4y + 6 = 0 representam a mesma reta.', por: 'A segunda é a primeira multiplicada por 2.' },
  { id: 'origem', v: true, f: 'A reta ax + by + c = 0 passa pela origem quando c = 0.', por: 'Com x = 0 e y = 0 sobra c = 0.' },
  { id: 'raio', v: false, f: 'A circunferência (x − 1)² + (y − 2)² = 9 tem raio 9.', por: 'O número à direita é o quadrado do raio: o raio é 3.' },
  { id: 'centro', v: false, f: 'O centro da circunferência (x + 3)² + (y − 1)² = 4 é (3, −1).', por: 'A forma é (x − a)² + (y − b)²: o centro é (−3, 1).' },
  { id: 'vazia', v: false, f: 'A equação x² + y² + 4 = 0 representa uma circunferência.', por: 'x² + y² seria −4, e uma soma de quadrados não é negativa: nenhum ponto serve.' },
  { id: 'tangente', v: true, f: 'A reta tangente é perpendicular ao raio que chega ao ponto de tangência.', por: 'O raio é o caminho mais curto do centro até a tangente, e ele forma 90° com ela.' },
  { id: 'distcentro', v: true, f: 'Se a distância do centro até a reta é menor que o raio, a reta corta a circunferência em dois pontos.', por: 'A reta passa por dentro: é secante.' },
  { id: 'medio', v: true, f: 'O centro da circunferência é o ponto médio de qualquer diâmetro.', por: 'As duas pontas do diâmetro estão à mesma distância do centro, uma de cada lado.' },
  { id: 'dist', v: false, f: 'A distância entre (0, 0) e (3, 4) é 7.', por: 'É √(3² + 4²) = 5. O 7 é a soma dos catetos.' },
  { id: 'coef', v: false, f: 'Na equação 2x + y − 5 = 0, o coeficiente angular é 2.', por: 'Isole o y: y = −2x + 5. O coeficiente angular é −2.' },
];
function qVf() {
  let l; do l = embaralha(FRASES).slice(0, 4); while (new Set(l.map((x) => x.v)).size < 2);
  return { html: p('Diga se cada frase é verdadeira ou falsa.'), itens: l.map((x) => esc(x.id, x.f, ['verdadeira', 'falsa'], x.v ? 'verdadeira' : 'falsa')), gab: `<ul>${l.map((x) => `<li><b>${x.v ? 'Verdadeira' : 'Falsa'}.</b> ${x.por}</li>`).join('')}</ul>` };
}

export const TIPOS = {
  distancia: { nome: 'Distância e ponto médio', g: 'Reta', faz: qDistancia },
  equacao: { nome: 'Equação por dois pontos', g: 'Reta', faz: qEquacao },
  paralela: { nome: 'Paralela ou perpendicular', g: 'Reta', faz: qParalela },
  pontoreta: { nome: 'Distância de ponto a reta', g: 'Reta', faz: qPontoReta },
  duas: { nome: 'Posição de duas retas', g: 'Reta', faz: qDuas },
  cruza: { nome: 'Ponto comum de duas retas', g: 'Reta', faz: qCruza },
  area: { nome: 'Área e alinhamento', g: 'Reta', faz: qArea },
  circ: { nome: 'Escrever a equação', g: 'Circunferência', faz: qCirc },
  centro: { nome: 'Achar o centro e o raio', g: 'Circunferência', faz: qCentro },
  lugar: { nome: 'Posição de um ponto', g: 'Circunferência', faz: qLugar },
  tangente: { nome: 'Reta tangente em um ponto', g: 'Circunferência', faz: qTangente },
  retacirc: { nome: 'Secante, tangente ou externa', g: 'Reta e circunferência', faz: qRetaCirc },
  pontos: { nome: 'Pontos comuns', g: 'Reta e circunferência', faz: qPontos },
  grafico: { nome: 'Do gráfico para a equação', g: 'Reta e circunferência', faz: qGrafico },
  desenhar: { nome: 'Da equação para o gráfico', g: 'Reta e circunferência', faz: qDesenhar },
  vf: { nome: 'Verdadeiro ou falso', g: 'Reta e circunferência', faz: qVf },
};
export const questao = (tipo) => ({ tipo, ...TIPOS[tipo].faz() });
/** Lista com os tipos marcados, revezados para nenhum sumir e sem repetir questão. */
export function listaDe(tipos, qtd) {
  const saida = [], vistos = new Set(), chave = (q) => q.html + JSON.stringify([q.itens, q.fig], (_, v) => (typeof v === 'bigint' ? String(v) : v));
  for (let i = 0; i < qtd; i++) {
    let q; for (let k = 0; k < 40; k++) { q = questao(tipos[i % tipos.length]); if (!vistos.has(chave(q))) break; }
    vistos.add(chave(q)); saida.push(q);
  }
  return saida;
}

/* ---------- conferir ----------
   Número: 7,5 · 15/2 · √8 · 2√2 · 3√5/5 · 6/√5. Irracional ou dízima vale arredondado, com uma casa ou mais. */
export function leNumero(txt) {
  const s = String(txt ?? '').replace(/\s/g, '').replace(/[−–]/g, '-').replace(/\./g, ','), n = (t) => Number(t.replace(',', '.'));
  let m;
  if ((m = s.match(/^-?\d+(?:,\d+)?$/))) return { v: n(s), casas: (s.split(',')[1] ?? '').length };
  if ((m = s.match(/^(-?\d+)\/(-?\d+)$/)) && Number(m[2])) return { v: m[1] / m[2], casas: 9 };
  if ((m = s.match(/^(-?)(\d*)√\(?(\d+(?:,\d+)?)\)?(?:\/(\d+))?$/)) && m[4] !== '0') return { v: ((m[1] ? -1 : 1) * (m[2] === '' ? 1 : Number(m[2])) * Math.sqrt(n(m[3]))) / Number(m[4] ?? 1), casas: 9 };
  if ((m = s.match(/^(-?\d+)\/(\d*)√\(?(\d+)\)?$/)) && Number(m[3]) && m[2] !== '0') return { v: m[1] / (Number(m[2] || 1) * Math.sqrt(m[3])), casas: 9 };
  return null;
}
function bateNumero(s, txt) {
  const x = leNumero(txt); if (!x) return false;
  const v = sVal(s); if (Math.abs(x.v - v) < 1e-7) return true;
  const redonda = s.q.n === 0n && 1000n % s.p.d === 0n;               // resposta que se escreve inteira em decimal
  return !redonda && x.casas >= 1 && Math.abs(x.v - v) <= 0.5 * 10 ** -x.casas + 1e-9;
}
const igualR = (a, b) => a.a === b.a && a.b === b.b && a.c === b.c;
/** Confere um item. `r` é texto, { x, y } no tipo 'par' ou a opção. Devolve { certo, erro }. */
export function confereItem(it, r) {
  if (it.tipo === 'esc') return { certo: r === it.v };
  if (it.tipo === 'num') return leNumero(r) ? { certo: bateNumero(it.v, r) } : { certo: false, erro: `Não entendi "${r}". Escreva um número, uma fração ou uma raiz, como 2√5.` };
  if (it.tipo === 'par') { const ruim = [r.x, r.y].find((t) => !leNumero(t)); return ruim !== undefined ? { certo: false, erro: `Não entendi "${ruim}". Escreva um número em cada espaço.` } : { certo: bateNumero(it.v.x, r.x) && bateNumero(it.v.y, r.y) }; }
  const l = leEquacao(r); if (l.erro) return { certo: false, erro: l.erro };
  if (it.v.r) return l.tipo === 'reta' ? { certo: igualR(l.r, it.v.r) } : { certo: false, erro: 'Essa equação é de uma circunferência, e a pergunta é sobre uma reta.' };
  return l.tipo === 'circ' ? { certo: mesmo(l.C, it.v.C) && fIgual(l.R2, it.v.R2) } : { certo: false, erro: 'Essa equação é de uma reta, e a pergunta é sobre uma circunferência.' };
}
/** Confere o desenho: { r } ou { C, R2 } do que está no plano. */
export const confereAlvo = (alvo, d) => (alvo.r ? !!d.r && igualR(alvo.r, d.r) : mesmo(alvo.C, d.C) && fIgual(alvo.R2, d.R2));
export function respostaDe(it) {
  if (it.tipo === 'esc') return it.v.replace(/ /g, '&nbsp;');
  if (it.tipo === 'num') return nw(hS(it.v));
  if (it.tipo === 'par') return hSPar(it.v);
  return nw(it.v.r ? hGeral(it.v.r) : hCirc(it.v.C, it.v.R2));
}
