/* ==========================================================================
   AS CENAS DE reta-e-circunferencia: o que cada aba mostra no plano, na
   leitura ao lado e nas contas passo a passo. Sem DOM.

   Cena nova é uma entrada em CENAS:
     pts      pontos que se arrastam (O é o centro, escrito como C)
     eqs      equações que se digitam: r, s ou c (a circunferência)
     ver      [id, rótulo, começa ligado]
     exemplos [{ nome, …pontos e R2 }]
     faz(e)   { itens, fatos: [[rótulo, html, cor]], frase, contas: [[título, html]] }
   ========================================================================== */
import {
  pt, F, mesmo, retaPor, hGeral, hReduzida, hSegmentaria, hParam, hPar, hF, hSdec, hSParAp, hGraus, angular, inclinacao, distancia, medio, perpendicularPor, paralelaPor,
  distPontoReta, pe, det3, duasRetas, hCirc, hCircGeral, raizS, lugar, LUGAR, tangenteEm, retaCirc, sVal, fAbs, fMul, fVal, valorEm,
  contaDistancia, contaMedio, contaReta, contaEixos, contaPontoReta, contaParalela, contaArea, contaDuas, contaCirc, contaCompleta, contaLugar, contaTangente, contaRetaCirc, contaPontos,
} from './analitica.js';
import { COR } from './analitica-figuras.js';

const ponto = (nome, P, cor) => ({ t: 'pt', P, cor, nome, par: true });
const semPar = (nome, P, cor, raio) => ({ t: 'pt', P, cor, nome, raio });
const juntos = (a, b) => ({ vazio: `${a} e ${b} estão no mesmo lugar. Separe os dois para formar uma reta.` });
const nums = (P) => ({ x: sVal(P.x), y: sVal(P.y) });
const formas = (r, nome) => [[`Equação geral de ${nome}`, hGeral(r), COR.r], ['Equação reduzida', r.b === 0n ? 'não existe: a reta é vertical' : hReduzida(r)]];

function reta({ A, B, ver }) {
  const pts = [ponto('A', A, COR.r), ponto('B', B, COR.r)], r = retaPor(A, B);
  if (!r) return { itens: pts, ...juntos('A', 'B') };
  const M = medio(A, B), m = angular(r), seg = hSegmentaria(r), t = perpendicularPor(r, M), itens = [{ t: 'reta', r, cor: COR.r, nome: 'r' }];
  if (ver.has('mediatriz')) itens.push({ t: 'reta', r: t, cor: COR.s, nome: 't', traco: '7 5' }, { t: 'reto', em: M, r });
  if (ver.has('segmento')) itens.push({ t: 'seg', de: A, ate: B, cor: COR.r, larg: 5 });
  itens.push(...pts);
  if (ver.has('segmento') || ver.has('mediatriz')) itens.push(semPar('M', M, COR.p, 4));
  return {
    itens,
    fatos: [...formas(r, 'r'), ...(seg ? [['Equação segmentária', seg]] : []), ['Equações paramétricas', hParam(A, B)], ['Coeficiente angular', m ? `<i>m</i> = ${hF(m)}` : 'não existe'], ['Inclinação', hGraus(inclinacao(r))], ['Distância de A até B', hSdec(distancia(A, B))], ['Ponto médio de AB', `<i>M</i> = ${hPar(M)}`], ...(ver.has('mediatriz') ? [['Mediatriz de AB', hGeral(t), COR.s]] : [])],
    frase: !m ? 'A reta é vertical: todos os pontos têm o mesmo x.' : m.n === 0n ? 'A reta é horizontal: o y não muda, e o coeficiente angular é zero.' : m.n > 0n ? 'A reta sobe da esquerda para a direita: o coeficiente angular é positivo.' : 'A reta desce da esquerda para a direita: o coeficiente angular é negativo.',
    contas: [['Equação da reta', contaReta(A, B)], ['Distância de A até B', contaDistancia(A, B)], ['Ponto médio', contaMedio(A, B)], ['Onde a reta corta os eixos', contaEixos(r)], ...(ver.has('mediatriz') ? [['Mediatriz de AB', `<p>A mediatriz passa pelo ponto médio ${hPar(M)} e é perpendicular a AB.</p>${contaParalela(M, r, true, 'M')}`]] : [])],
  };
}
function pontoReta({ A, B, P, ver }) {
  const pts = [ponto('A', A, COR.r), ponto('B', B, COR.r), ponto('P', P, COR.p)], r = retaPor(A, B);
  if (!r) return { itens: pts, ...juntos('A', 'B') };
  const na = valorEm(r, P).n === 0n, H = pe(P, r), s = paralelaPor(r, P), t = perpendicularPor(r, P), D = det3(A, B, P), itens = [], fatos = [[`Equação geral de r`, hGeral(r), COR.r]], contas = [];
  if (ver.has('triangulo') && !na) itens.push({ t: 'tri', pts: [A, B, P], cor: COR.r });
  itens.push({ t: 'reta', r, cor: COR.r, nome: 'r' });
  if (ver.has('paralela') && !na) itens.push({ t: 'reta', r: s, cor: COR.s, nome: 's' });
  if (ver.has('perpendicular')) itens.push({ t: 'reta', r: t, cor: COR.s, nome: 't', traco: '7 5' });
  if ((ver.has('distancia') || ver.has('perpendicular')) && !na) itens.push({ t: 'reto', em: H, r, lado: valorEm(r, P).n > 0n ? 1 : -1 });
  if (ver.has('distancia') && !na) itens.push({ t: 'seg', de: P, ate: H, cor: COR.p, traco: '3 3' }, semPar('H', H, COR.p, 4));
  itens.push(...pts);
  if (ver.has('distancia')) { fatos.push(['Distância de P até r', hSdec(distPontoReta(P, r))], ['Ponto de r mais perto de P', `<i>H</i> = ${hPar(H)}`]); contas.push(['Distância de P até r', contaPontoReta(P, r)]); }
  if (ver.has('paralela')) { fatos.push(['Paralela a r por P', na ? 'é a própria r' : hGeral(s), COR.s]); contas.push(['Paralela por P', contaParalela(P, r)]); }
  if (ver.has('perpendicular')) { fatos.push(['Perpendicular a r por P', hGeral(t), COR.s]); contas.push(['Perpendicular por P', contaParalela(P, r, true)]); }
  if (ver.has('triangulo')) { fatos.push(['Área do triângulo ABP', na ? 'os três pontos estão alinhados' : hF(fAbs(fMul(D, F(1, 2))))]); contas.push(['Área do triângulo ABP', contaArea(A, B, P)]); }
  return { itens, fatos, contas, frase: na ? 'P está na reta: a distância é zero.' : 'A distância é medida no caminho mais curto, que chega à reta formando 90°.' };
}
const POS2 = { concorrentes: 'concorrentes', perpendiculares: 'concorrentes e perpendiculares', paralelas: 'paralelas', coincidentes: 'coincidentes' };
function duas({ A, B, C, D }) {
  const pts = [ponto('A', A, COR.r), ponto('B', B, COR.r), ponto('C', C, COR.s), ponto('D', D, COR.s)], r = retaPor(A, B), s = retaPor(C, D);
  if (!r || !s) return { itens: [...(r ? [{ t: 'reta', r, cor: COR.r, nome: 'r' }] : []), ...(s ? [{ t: 'reta', r: s, cor: COR.s, nome: 's' }] : []), ...pts], ...(r ? juntos('C', 'D') : juntos('A', 'B')) };
  const d = duasRetas(r, s), itens = [{ t: 'reta', r, cor: COR.r, nome: 'r', larg: d.pos === 'coincidentes' ? 6 : 2.5 }, { t: 'reta', r: s, cor: COR.s, nome: 's' }];
  if (d.pos === 'perpendiculares') itens.push({ t: 'reto', em: d.ponto, r });
  itens.push(...pts); if (d.ponto && !pts.some((p) => mesmo(p.P, d.ponto))) itens.push(semPar('I', d.ponto, COR.p));
  const m = (q) => (angular(q) ? hF(angular(q)) : 'não existe');
  return {
    itens,
    fatos: [['Equação geral de r', hGeral(r), COR.r], ['Equação geral de s', hGeral(s), COR.s], ['Coeficientes angulares', `r: ${m(r)} &nbsp; s: ${m(s)}`], ['Posição relativa', POS2[d.pos]], ...(d.ponto ? [['Ponto comum', `<i>I</i> = ${hPar(d.ponto)}`], ['Ângulo entre elas', hGraus(d.angulo)]] : []), ...(d.afasta ? [['Distância entre elas', hSdec(d.afasta)]] : [])],
    frase: { concorrentes: 'Os coeficientes angulares são diferentes: há um só ponto comum.', perpendiculares: 'As retas se cruzam formando 90°.', paralelas: 'Mesma inclinação e nenhum ponto comum.', coincidentes: 'As duas equações são da mesma reta: todos os pontos são comuns.' }[d.pos],
    contas: [['Posição relativa', contaDuas(r, s)]],
  };
}
function circ({ O, R2, P, ver }) {
  const itens = [{ t: 'circ', C: O, R2, cor: COR.c, nome: 'λ' }], com = ver.has('ponto'), k = lugar(P, O, R2), T = com && ver.has('tangente') && k === 0 ? tangenteEm(P, O) : null, contas = [['Da forma reduzida à geral', contaCirc(O, R2)], ['Da forma geral ao centro e ao raio', contaCompleta(O, R2)]];
  if (T) itens.push({ t: 'reta', r: T, cor: COR.s, nome: 't' }, { t: 'reto', em: P, r: T, lado: valorEm(T, O).n > 0n ? 1 : -1 });
  if (com && !mesmo(P, O)) itens.push({ t: 'seg', de: O, ate: P, cor: COR.p, traco: '3 3', larg: 1.6 });
  itens.push(ponto('C', O, COR.c)); if (com) itens.push(ponto('P', P, COR.p));
  const fatos = [['Equação reduzida', hCirc(O, R2), COR.c], ['Equação geral', hCircGeral(O, R2)], ['Centro', hPar(O)], ['Raio', `<i>r</i> = ${hSdec(raizS(R2))}`]];
  if (com) { fatos.push(['Distância de P até o centro', hSdec(distancia(P, O))], ['Posição de P', LUGAR[k]]); contas.push(['Posição de P', contaLugar(P, O, R2)]); }
  if (T) { fatos.push(['Tangente em P', hGeral(T), COR.s]); contas.push(['Tangente em P', contaTangente(P, O)]); }
  return { itens, fatos, contas, frase: !com ? 'Todo ponto da circunferência está à mesma distância do centro.' : k < 0 ? 'P está mais perto do centro que um raio: fica dentro.' : k > 0 ? 'P está mais longe do centro que um raio: fica fora.' : 'P está a um raio do centro: as coordenadas dele satisfazem a equação.' };
}
function retaCircunferencia({ A, B, O, R2, ver }) {
  const pts = [ponto('A', A, COR.r), ponto('B', B, COR.r), ponto('C', O, COR.c)], base = [{ t: 'circ', C: O, R2, cor: COR.c, nome: 'λ' }], r = retaPor(A, B);
  if (!r) return { itens: [...base, ...pts], ...juntos('A', 'B') };
  const q = retaCirc(r, O, R2), itens = [...base, { t: 'reta', r, cor: COR.r, nome: 'r' }], v = valorEm(r, O).n;
  if (q.corda) itens.push({ t: 'seg', de: nums(q.pontos[0]), ate: nums(q.pontos[1]), cor: COR.r, larg: 5 });
  if (ver.has('distancia') && v !== 0n) itens.push({ t: 'reto', em: q.H, r, lado: v > 0n ? 1 : -1 }, { t: 'seg', de: O, ate: q.H, cor: COR.p, traco: '3 3' });
  itens.push(...pts, ...q.pontos.map((P, i) => semPar(q.pontos.length > 1 ? 'EF'[i] : 'T', nums(P), COR.p)));
  return {
    itens,
    fatos: [['Equação geral de r', hGeral(r), COR.r], ['Circunferência', hCirc(O, R2), COR.c], ['Distância do centro até r', hSdec(q.d)], ['Raio', hSdec(q.R)], ['Posição relativa', `r é ${q.pos}`], ...(q.pontos.length ? [[q.pontos.length > 1 ? 'Pontos comuns' : 'Ponto de tangência', q.pontos.map((P, i) => `<i>${q.pontos.length > 1 ? 'EF'[i] : 'T'}</i> = ${hSParAp(P)}`).join('<br>')]] : []), ...(q.corda ? [['Comprimento da corda', hSdec(q.corda)]] : [])],
    frase: { secante: 'A distância do centro até a reta é menor que o raio: há dois pontos comuns.', tangente: 'A distância do centro até a reta é igual ao raio: há um só ponto comum.', externa: 'A distância do centro até a reta é maior que o raio: não há ponto comum.' }[q.pos],
    contas: [['Posição relativa', contaRetaCirc(r, O, R2)], ['Pontos comuns', contaPontos(r, O, R2)]],
  };
}

const e = (nome, p, R2) => ({ nome, ...Object.fromEntries(Object.entries(p).map(([k, [x, y]]) => [k, pt(x, y)])), ...(R2 ? { R2: F(R2) } : {}) });
export const CENAS = {
  reta: { nome: 'Reta', pts: ['A', 'B'], eqs: ['r'], ver: [['segmento', 'Segmento AB e ponto médio', true], ['mediatriz', 'Mediatriz de AB', false]], faz: reta,
    exemplos: [e('Crescente', { A: [1, 2], B: [4, 6] }), e('Decrescente', { A: [-2, 4], B: [4, 1] }), e('Horizontal', { A: [-3, 2], B: [4, 2] }), e('Vertical', { A: [3, -2], B: [3, 4] })] },
  ponto: { nome: 'Ponto e reta', pts: ['A', 'B', 'P'], eqs: ['r'], ver: [['distancia', 'Distância', true], ['paralela', 'Paralela por P', true], ['perpendicular', 'Perpendicular por P', false], ['triangulo', 'Triângulo ABP', false]], faz: pontoReta,
    exemplos: [e('Distância inteira', { A: [1, 2], B: [4, 6], P: [6, 2] }), e('Distância com raiz', { A: [-4, 0], B: [2, 3], P: [4, -1] }), e('Alinhados', { A: [-3, -1], B: [1, 1], P: [5, 3] })] },
  duas: { nome: 'Duas retas', pts: ['A', 'B', 'C', 'D'], eqs: ['r', 's'], ver: [], faz: duas,
    exemplos: [e('Concorrentes', { A: [-2, -3], B: [3, 2], C: [-4, 3], D: [5, 0] }), e('Perpendiculares', { A: [-4, -1], B: [4, 3], C: [-1, 3], D: [2, -3] }), e('Paralelas', { A: [-4, -2], B: [4, 2], C: [-5, 2], D: [3, 6] }), e('Coincidentes', { A: [-4, -3], B: [0, -1], C: [2, 0], D: [6, 2] })] },
  circ: { nome: 'Circunferência', pts: ['O', 'P'], eqs: ['c'], ver: [['ponto', 'Ponto P', true], ['tangente', 'Tangente, se P estiver na curva', true]], faz: circ,
    exemplos: [e('P na curva', { O: [2, 1], P: [5, 5] }, 25), e('P dentro', { O: [-1, 2], P: [1, 3] }, 16), e('P fora', { O: [-3, -2], P: [4, 3] }, 9), e('Raio com raiz', { O: [1, -1], P: [4, 0] }, 10)] },
  retacirc: { nome: 'Reta e circunferência', pts: ['A', 'B', 'O'], eqs: ['r', 'c'], ver: [['distancia', 'Distância do centro até r', true]], faz: retaCircunferencia,
    exemplos: [e('Secante', { A: [-5, -3], B: [7, 9], O: [1, 2] }, 25), e('Tangente', { A: [-2, 5], B: [6, -1], O: [-1, -2] }, 25), e('Externa', { A: [-6, 2], B: [2, 8], O: [4, -1] }, 9)] },
};
/** Pontos que o enquadramento precisa mostrar, em números. */
export function aMostrar(id, e) {
  const l = CENAS[id].pts.map((k) => [fVal(e[k].x), fVal(e[k].y)]);
  if (CENAS[id].eqs.includes('c')) { const [x, y] = [fVal(e.O.x), fVal(e.O.y)], r = Math.sqrt(fVal(e.R2)); l.push([x - r, y - r], [x + r, y + r]); }
  return l;
}
