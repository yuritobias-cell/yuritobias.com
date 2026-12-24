/* ==========================================================================
   As questões do gerador de equações: famílias, sorteio e gabarito.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js), sem DOM — dá
   para testar no Node. A página cuida dos controles e da folha.

   Todos os geradores trabalham de trás para frente: sorteiam a resposta e
   montam a questão em volta dela. A exceção é a raiz irracional do 2º grau, que
   não pode ser imposta — aí os coeficientes vêm primeiro e só são aceitos se o
   Δ cooperar.

   `opts` traz { basico, soPositivas, raizDupla, varDe() }. No nível padrão, a
   ordem das chamadas ao sorteio faz parte do contrato: a URL de uma lista guarda
   só a semente, e um sorteio a mais no caminho troca todas as questões dela.
   ========================================================================== */
import {
  MENOS, REL, SINAIS, inteiro, naoZero, escolhe, moeda, maisMenos, embaralha, pesado, mdc,
  rac, rSoma, rSub, rMul, rNeg, rVal, rZero, rInt, rIgual, quadradoPerfeito,
  simplificaRadical, numR, numQ, numVal, numOrd, raizQuadratica, htmlVar, htmlFrac, htmlRadical,
  htmlRac, txtRac, htmlNum, txtNum, htmlLado, htmlCoefFator, linha, nInt, par, mat, nota,
} from './matematica.js';
import { intv, solucaoSinal, excluiPonto, solucaoLinear, conjuntoHtml } from './intervalos.js';

function sorteiaRaiz(nat, opts) {
  if (nat === 'racional') {
    const max = opts.basico ? 9 : 14;
    for (let t = 0; t < 60; t++) {
      const d = escolhe(opts.basico ? [2, 2, 3] : [2, 2, 3, 3, 4, 5]);
      const n = opts.soPositivas ? inteiro(1, max) : naoZero(-max, max);
      if (mdc(Math.abs(n), d) !== 1) continue;
      return rac(n, d);
    }
    return rac(3, 2);
  }
  const max = opts.basico ? 8 : 10;
  return rac(opts.soPositivas ? inteiro(1, max + 2) : naoZero(-max, max));
}

/* Versão introdutória das mesmas quatro apresentações: coeficiente positivo na
   frente, números pequenos e uma dificuldade por vez. */
function linearBasico(skin, r, v) {
  const q = r.d;
  const cabe = (n, max) => rInt(n) && Math.abs(n.n) <= max;

  if (skin === 'simples' || skin === 'doisLados') {
    const C = skin === 'simples' ? 0 : inteiro(1, 4);
    const dif = q * inteiro(1, q > 1 ? 2 : C ? 4 : 6);
    const A = C + dif;
    const B = !C && A > 1 && moeda(0.25) ? 0 : naoZero(-9, 9);
    const D = rSoma(rMul(rac(dif), r), rac(B));
    if (!cabe(D, 60)) return null;
    return {
      v, skin, r,
      esqHtml: htmlLado([{ c: rac(A), g: 1 }, { c: rac(B), g: 0 }], v),
      dirHtml: htmlLado([{ c: rac(C), g: 1 }, { c: D, g: 0 }], v),
      exp: { A, B, C, D: D.n }, abertura: null,
    };
  }
  if (skin === 'parenteses') {
    const k = inteiro(2, 4), m = naoZero(-5, 5);
    const C = k - q * inteiro(1, 3);
    const D = rSoma(rMul(rac(k - C), r), rac(k * m));
    if (C < 0 || !cabe(D, 50)) return null;
    return {
      v, skin, r,
      esqHtml: `${k}(${htmlLado([{ c: rac(1), g: 1 }, { c: rac(m), g: 0 }], v)})`,
      dirHtml: htmlLado([{ c: rac(C), g: 1 }, { c: D, g: 0 }], v),
      exp: { A: k, B: k * m, C, D: D.n }, abertura: 'Aplicando a distributiva:',
    };
  }
  const d = inteiro(2, 4), A = q * inteiro(1, 3), D = naoZero(-6, 9);
  const B = rSub(rac(d * D), rMul(rac(A), r));
  if (!cabe(B, 15) || mdc(mdc(A, Math.abs(B.n)), d) !== 1) return null;
  return {
    v, skin, r,
    esqHtml: htmlFrac(htmlLado([{ c: rac(A), g: 1 }, { c: B, g: 0 }], v), d),
    dirHtml: nInt(D),
    exp: { A, B: B.n, C: 0, D: d * D },
    abertura: `Multiplicando os dois lados por ${d}:`,
  };
}

/* --- núcleo linear: A·x + B = C·x + D, em quatro apresentações ------------ */
function nucleoLinear(nat, opts, skins) {
  for (let t = 0; t < 400; t++) {
    const r = sorteiaRaiz(nat, opts);
    const q = r.d;
    const v = opts.varDe();
    const skin = escolhe(skins);

    if (opts.basico) {
      const nu = linearBasico(skin, r, v);
      if (nu) return nu;
      continue;
    }

    if (skin === 'simples' || skin === 'doisLados') {
      const dif = q * naoZero(1, 5) * maisMenos(0.3);
      let A, C;
      if (skin === 'simples') { C = 0; A = dif; }
      else { C = naoZero(-6, 6); A = C + dif; }
      if (A === 0 || Math.abs(A) > 22) continue;
      const B = inteiro(-14, 14);
      const D = rSoma(rMul(rac(dif), r), rac(B));
      if (!rInt(D) || Math.abs(D.n) > 99) continue;
      if (B === 0 && C === 0 && Math.abs(A) === 1) continue;     // "x = 7" já vem resolvida
      return {
        v, skin, r,
        esqHtml: htmlLado([{ c: rac(A), g: 1 }, { c: rac(B), g: 0 }], v),
        dirHtml: htmlLado([{ c: rac(C), g: 1 }, { c: D, g: 0 }], v),
        exp: { A, B, C, D: D.n }, abertura: null,
      };
    }

    if (skin === 'parenteses') {
      const k = naoZero(2, 5) * maisMenos(0.25);
      const a = pesado([[1, 6], [2, 2], [3, 1]]);
      const A = k * a;
      const dif = q * naoZero(1, 4) * maisMenos(0.3);
      const C = A - dif;
      const m = naoZero(-9, 9);
      const p = pesado([[0, 3], [inteiro(-10, 10), 5]]);
      const B = k * m + p;
      const D = rSoma(rMul(rac(dif), r), rac(B));
      if (!rInt(D) || Math.abs(D.n) > 99 || Math.abs(C) > 22) continue;
      const solto = p === 0 ? '' : (p > 0 ? ` + ${p}` : ` ${MENOS} ${Math.abs(p)}`);
      return {
        v, skin, r,
        esqHtml: `${htmlCoefFator(k)}(${htmlLado([{ c: rac(a), g: 1 }, { c: rac(m), g: 0 }], v)})${solto}`,
        dirHtml: htmlLado([{ c: rac(C), g: 1 }, { c: D, g: 0 }], v),
        exp: { A, B, C, D: D.n }, abertura: 'Aplicando a distributiva:',
      };
    }

    /* (A·x + B)/d + E = C·x + D — o passo de abrir é multiplicar tudo por d */
    const d = escolhe([2, 3, 4, 5]);
    const C = inteiro(-4, 4);
    const dif = q * naoZero(1, 4) * maisMenos(0.3);
    const A = d * C + dif;
    if (A === 0 || Math.abs(A) > 30) continue;
    const D0 = inteiro(-8, 8);
    const E = moeda(0.45) ? naoZero(-6, 6) : 0;
    const B = rSub(rac(d * (D0 - E)), rMul(rac(dif), r));
    if (!rInt(B) || Math.abs(B.n) > 90) continue;
    const solto = E === 0 ? '' : (E > 0 ? ` + ${E}` : ` ${MENOS} ${Math.abs(E)}`);
    return {
      v, skin, r,
      esqHtml: htmlFrac(htmlLado([{ c: rac(A), g: 1 }, { c: B, g: 0 }], v), d) + solto,
      dirHtml: htmlLado([{ c: rac(C), g: 1 }, { c: rac(D0), g: 0 }], v),
      exp: { A, B: B.n + d * E, C: d * C, D: d * D0 },
      abertura: `Multiplicando os dois lados por ${d}:`,
    };
  }
  return null;
}

/* Passo que só repete a linha anterior não ensina nada — com coeficiente 1,
   "x = 9" sairia duas vezes. Vale também para a linha do próprio enunciado.
   Se a repetida é a final, é ela que fica: é a que sai destacada. */
export function semRepetir(passos, enunciado) {
  const limpos = [];
  let anterior = enunciado, ultima = -1;
  for (const p of passos) {
    if (p.tipo === 'mat') {
      if (p.html === anterior) {
        if (!p.final) continue;
        if (ultima >= 0) limpos.splice(ultima, 1);
      }
      anterior = p.html;
      ultima = limpos.length;
    }
    limpos.push(p);
  }
  return limpos;
}

/* Uma questão pronta: enunciado, resposta e os passos do gabarito comentado. */
function questao(fam, v, html, resposta, passos, reta = null) {
  return { fam, v, html, resposta, passos: semRepetir([...passos, mat(resposta, true)], html), reta };
}

/* Passos comuns ao 1º grau: abrir (se preciso), juntar, isolar. */
function passosLinear(nu, rel, relFinal) {
  const v = nu.v, e = nu.exp;
  const p = [];
  if (nu.abertura) {
    p.push(nota(nu.abertura));
    p.push(mat(linha(
      htmlLado([{ c: rac(e.A), g: 1 }, { c: rac(e.B), g: 0 }], v), rel,
      htmlLado([{ c: rac(e.C), g: 1 }, { c: rac(e.D), g: 0 }], v))));
  }
  const m = e.A - e.C, n = e.D - e.B;
  p.push(mat(linha(htmlLado([{ c: rac(m), g: 1 }], v), rel, htmlRac(rac(n)))));
  if (rel !== 'eq' && m < 0) p.push(nota(`Dividindo por ${nInt(m)}, que é negativo, o sinal se inverte.`));
  p.push(mat(linha(htmlVar(v), relFinal, htmlRac(rac(n, m))), false));
  return p;
}

function eqLinear(nat, opts, skins, fam) {
  const nu = nucleoLinear(nat, opts, skins);
  if (!nu) return null;
  return questao(fam, nu.v, linha(nu.esqHtml, 'eq', nu.dirHtml),
    conjunto([numR(nu.r)]), passosLinear(nu, 'eq', 'eq'));
}

function inLinear(nat, opts) {
  const nu = nucleoLinear(nat, opts, ['simples', 'doisLados', 'doisLados', 'parenteses', 'fracao']);
  if (!nu) return null;
  const rel = escolhe(SINAIS);
  const e = nu.exp;
  const { sol, rel: relF, raiz } = solucaoLinear(rac(e.A - e.C), rac(e.D - e.B), rel);
  return questao('in1', nu.v, linha(nu.esqHtml, rel, nu.dirHtml),
    conjuntoHtml(sol, nu.v), passosLinear(nu, rel, relF), { sol, marcas: [raiz] });
}

/* --- núcleo quadrático ---------------------------------------------------- */
/* forma: 'completa' (b≠0 e c≠0), 'quadrado' (b=0) ou 'fatoravel' (c=0). */
function nucleoQuadratico(nat, opts, forma) {
  const construida = nat === 'inteira' || nat === 'racional';

  for (let t = 0; t < 500; t++) {
    let a, b, c;

    if (construida) {
      if (forma === 'fatoravel') {
        const r = sorteiaRaiz(nat, opts);
        const k = opts.basico ? 1 : pesado([[1, 7], [2, 2]]) * maisMenos(0.2);
        a = k * r.d; b = -k * r.n; c = 0;
      } else if (forma === 'quadrado') {
        const r = sorteiaRaiz(nat, opts);
        const k = opts.basico ? 1 : pesado([[1, 6], [2, 2], [3, 1]]) * maisMenos(0.2);
        a = k * r.d * r.d; b = 0; c = -k * r.n * r.n;
      } else {
        let r1 = sorteiaRaiz(nat, opts);
        let r2 = (nat === 'racional' && (opts.basico || moeda(0.4))) ? sorteiaRaiz('inteira', opts) : sorteiaRaiz(nat, opts);
        if (opts.raizDupla && moeda(0.14)) r2 = r1;
        else if (rIgual(r1, r2)) continue;
        const k = opts.basico ? 1 : pesado([[1, 8], [2, 2]]) * maisMenos(0.2);
        a = k * r1.d * r2.d;
        b = -k * (r2.d * r1.n + r1.d * r2.n);
        c = k * r1.n * r2.n;
        if (b === 0 || c === 0) continue;             // cairia numa incompleta
      }
    } else {
      if (forma === 'fatoravel') continue;            // c = 0 sempre dá raiz racional
      const sinalA = maisMenos(0.25);
      a = opts.basico ? 1 : pesado([[1, 6], [2, 3], [3, 2], [4, 1]]) * sinalA;
      const maxB = opts.basico ? 6 : 12;
      b = forma === 'quadrado' ? 0 : naoZero(-maxB, maxB);
      c = naoZero(-14, 14);
    }

    if (Math.abs(a) > 12 || Math.abs(b) > 60 || Math.abs(c) > 99) continue;
    if (opts.basico && (Math.abs(b) > 14 || Math.abs(c) > (forma === 'quadrado' ? 81 : 48))) continue;
    const delta = b * b - 4 * a * c;

    if (nat === 'vazio' && delta >= 0) continue;
    if (nat === 'irracional' && (delta <= 0 || quadradoPerfeito(delta))) continue;
    if (construida && delta < 0) continue;
    if (nat === 'irracional' && simplificaRadical(delta).d > 60) continue;
    if (delta === 0 && !opts.raizDupla) continue;

    let raizes;
    if (delta < 0) raizes = [];
    else if (delta === 0) raizes = [raizQuadratica(a, b, 0, 1)];
    else {
      const r1 = raizQuadratica(a, b, delta, -1), r2 = raizQuadratica(a, b, delta, 1);
      raizes = numOrd(r1, r2) <= 0 ? [r1, r2] : [r2, r1];
    }
    /* Em ax² + c = 0 as raízes são ±r — exigir só positivas ali é impossível. */
    if (opts.soPositivas && forma !== 'quadrado' && raizes.some((r) => numVal(r) < -1e-9)) continue;

    return { a, b, c, delta, raizes, forma };
  }
  return null;
}

/* Como a questão aparece no papel: em ordem, fora de ordem ou com termos
   dos dois lados do sinal (mover termo não inverte relação nenhuma). */
function apresentaQuad(a, b, c, v, basico) {
  let esq = [{ c: rac(a), g: 2 }, { c: rac(b), g: 1 }, { c: rac(c), g: 0 }].filter((t) => !rZero(t.c));
  let dir = [];
  const modo = basico ? 'padrao' : pesado([['padrao', 5], ['desordem', 2], ['doisLados', 3]]);
  if (modo === 'desordem' && esq.length > 1) esq = embaralha(esq);
  if (modo === 'doisLados') {
    const moveis = esq.filter((t) => t.g < 2);
    if (moveis.length) {
      const mover = embaralha(moveis).slice(0, moveis.length === 1 ? 1 : inteiro(1, 2));
      esq = esq.filter((t) => !mover.includes(t));
      dir = mover.map((t) => ({ c: rNeg(t.c), g: t.g }));
    }
  }
  return { esqHtml: htmlLado(esq, v), dirHtml: htmlLado(dir, v) };
}

/* Passos até as raízes — o caminho muda conforme a forma da equação. */
function passosRaizes(nq, v) {
  const { a, b, c, delta, raizes, forma } = nq;
  const p = [];

  if (forma === 'fatoravel') {
    p.push(nota('Sem termo independente: fatore.'));
    p.push(mat(`${htmlVar(v)}(${htmlLado([{ c: rac(a), g: 1 }, { c: rac(b), g: 0 }], v)}) ${REL.eq} 0`));
    p.push(mat(`${htmlVar(v)} = 0 &nbsp; ou &nbsp; ${htmlVar(v)} = ${htmlRac(rac(-b, a))}`));
    return p;
  }
  if (forma === 'quadrado') {
    p.push(nota(`Sem termo em ${v}: isole o quadrado.`));
    p.push(mat(linha(htmlLado([{ c: rac(a), g: 2 }], v), 'eq', nInt(-c))));
    p.push(mat(linha(`${htmlVar(v)}<sup>2</sup>`, 'eq', htmlRac(rac(-c, a)))));
    if (delta < 0) {
      p.push(nota('Nenhum quadrado é negativo — não há raiz real.'));
    } else {
      /* A raiz positiva já vem simplificada (8/3, 2√3) — nada de √(64/9) no gabarito. */
      p.push(mat(`${htmlVar(v)} = ±${htmlNum(raizes[raizes.length - 1])}`));
    }
    return p;
  }

  p.push(nota(`a = ${nInt(a)}, b = ${nInt(b)}, c = ${nInt(c)}`));
  p.push(mat(`Δ = ${par(b)}<sup>2</sup> ${MENOS} 4·${par(a)}·${par(c)} = ${nInt(delta)}`));
  if (delta < 0) { p.push(nota('Δ &lt; 0: a equação não tem raiz real.')); return p; }
  if (delta === 0) {
    p.push(mat(`${htmlVar(v)} = ${htmlFrac(nInt(-b), `2·${par(a)}`)} = ${htmlNum(raizes[0])}`));
    p.push(nota('Δ = 0: raiz dupla.'));
    return p;
  }
  p.push(mat(`${htmlVar(v)} = ${htmlFrac(`${nInt(-b)} ± ${htmlRadical(delta)}`, `2·${par(a)}`)}`));
  p.push(mat(`${htmlVar(v)}<sub>1</sub> = ${htmlNum(raizes[0])} &nbsp;&nbsp; ${htmlVar(v)}<sub>2</sub> = ${htmlNum(raizes[1])}`));
  return p;
}

const conjunto = (raizes) => (raizes.length ? `S = {${raizes.map(htmlNum).join(', ')}}` : 'S = ∅');

function eqQuad(nat, opts, forma, fam) {
  const nq = nucleoQuadratico(nat, opts, forma);
  if (!nq) return null;
  const v = opts.varDe();
  const ap = apresentaQuad(nq.a, nq.b, nq.c, v, opts.basico);
  return questao(fam, v, linha(ap.esqHtml, 'eq', ap.dirHtml), conjunto(nq.raizes), passosRaizes(nq, v));
}

/* Frase do estudo de sinal — é o passo que o aluno erra, então vale explicitar. */
function descreveSinal(a, raizes, rel) {
  const cima = a > 0;
  const conc = `Concavidade para ${cima ? 'cima' : 'baixo'} (a ${cima ? '&gt;' : '&lt;'} 0):`;
  if (!raizes.length) return `${conc} sem raízes reais, a expressão tem o sinal de a em todo ℝ.`;
  if (raizes.length === 1) return `${conc} a expressão zera na raiz dupla e tem o sinal de a em todo o resto.`;
  return `${conc} a expressão é ${cima ? 'negativa' : 'positiva'} entre as raízes e ${cima ? 'positiva' : 'negativa'} fora delas.`;
}

function inQuad(nat, opts) {
  let forma = pesado([['completa', 7], ['quadrado', 2], ['fatoravel', 1]]);
  if (forma === 'fatoravel' && nat !== 'inteira' && nat !== 'racional') forma = 'completa';
  const nq = nucleoQuadratico(nat, opts, forma);
  if (!nq) return null;
  const v = opts.varDe();
  const rel = escolhe(SINAIS);
  const ap = apresentaQuad(nq.a, nq.b, nq.c, v, opts.basico);
  const sol = solucaoSinal(nq.a > 0 ? 1 : -1, nq.raizes, rel);

  const passos = [...passosRaizes(nq, v), nota(descreveSinal(nq.a, nq.raizes, rel))];
  return questao('in2', v, linha(ap.esqHtml, rel, ap.dirHtml), conjuntoHtml(sol, v), passos,
    { sol, marcas: nq.raizes });
}

/* --- inequação-produto e inequação-quociente ------------------------------ */
function inProdQuo(nat, opts) {
  const v = opts.varDe();
  for (let t = 0; t < 300; t++) {
    let r1 = sorteiaRaiz(nat, opts), r2 = sorteiaRaiz(nat, opts);
    if (rIgual(r1, r2)) continue;
    if (rVal(r1) > rVal(r2)) { const w = r1; r1 = r2; r2 = w; }

    const fator = (r) => {
      const k = opts.basico ? 1 : pesado([[1, 8], [2, 2]]) * maisMenos(0.15);
      return { a: k * r.d, b: -k * r.n };
    };
    const f1 = fator(r1), f2 = fator(r2);
    if (Math.abs(f1.b) > 30 || Math.abs(f2.b) > 30) continue;

    const tipo = moeda(0.5) ? 'produto' : 'quociente';
    const rel = escolhe(SINAIS);
    const L = f1.a * f2.a > 0 ? 1 : -1;
    const raizes = [numR(r1), numR(r2)];
    /* No quociente sorteia-se qual fator vai embaixo — a raiz dele nunca entra. */
    const baixo = tipo === 'quociente' ? (moeda(0.5) ? 1 : 2) : 0;
    let sol = solucaoSinal(L, raizes, rel);
    const excluida = baixo === 1 ? numR(r1) : baixo === 2 ? numR(r2) : null;
    if (excluida) sol = excluiPonto(sol, excluida);

    const l1 = htmlLado([{ c: rac(f1.a), g: 1 }, { c: rac(f1.b), g: 0 }], v);
    const l2 = htmlLado([{ c: rac(f2.a), g: 1 }, { c: rac(f2.b), g: 0 }], v);
    const esqHtml = tipo === 'produto'
      ? `(${l1})(${l2})`
      : (baixo === 2 ? htmlFrac(l1, l2) : htmlFrac(l2, l1));

    const passos = [];
    passos.push(nota(`Raízes dos fatores: ${v} = ${txtRac(r1)} e ${v} = ${txtRac(r2)}.`));
    if (excluida) passos.push(nota(`Condição de existência: ${v} ≠ ${txtNum(excluida)} — essa bolinha fica sempre aberta.`));
    passos.push(nota(`Quadro de sinais: o ${tipo} é ${L > 0 ? 'positivo' : 'negativo'} fora do intervalo das raízes e ${L > 0 ? 'negativo' : 'positivo'} entre elas.`));
    return questao('inpq', v, linha(esqHtml, rel, '0'), conjuntoHtml(sol, v), passos,
      { sol, marcas: raizes });
  }
  return null;
}

/* ==========================================================================
   DEMAIS EQUAÇÕES: MMC, fracionária, biquadrada, irracional, modular,
   exponencial e logarítmica — mais a inequação modular.
   ========================================================================== */

/* ax + b, com a e b inteiros. */
const bin = (a, b, v) => htmlLado([{ c: rac(a), g: 1 }, { c: rac(b), g: 0 }], v);
/* "+ 3" ou "− 3" depois de uma expressão; nada quando é zero. */
const mais = (n) => (n === 0 ? '' : n > 0 ? ` + ${n}` : ` ${MENOS} ${Math.abs(n)}`);
const ou = (a, b) => `${a} &nbsp;ou&nbsp; ${b}`;
const igual = (esq, dir) => linha(esq, 'eq', dir);
const modulo = (a, b, v) => `|${bin(a, b, v)}|`;
const mmc = (a, b) => (a * b) / mdc(a, b);

/* Passos de ax² + bx + c = 0 quando a equação aparece no meio de outra. */
export function passosQuad(a, b, c, v) {
  const delta = b * b - 4 * a * c;
  const raizes = [raizQuadratica(a, b, delta, -1), raizQuadratica(a, b, delta, 1)].sort(numOrd);
  const forma = c === 0 ? 'fatoravel' : b === 0 ? 'quadrado' : 'completa';
  const eq = igual(htmlLado([{ c: rac(a), g: 2 }, { c: rac(b), g: 1 }, { c: rac(c), g: 0 }], v), '0');
  return [mat(eq), ...passosRaizes({ a, b, c, delta, raizes, forma }, v)];
}

/* --- 1º grau com dois denominadores --------------------------------------- */
function eqMmc(nat, opts) {
  const v = opts.varDe();
  const pares = opts.basico ? [[2, 3], [2, 4], [3, 6], [2, 5]]
    : [[2, 3], [3, 4], [2, 5], [3, 5], [4, 6], [2, 4], [3, 6], [5, 10]];
  const max = opts.basico ? 5 : 9;

  for (let t = 0; t < 4000; t++) {
    const r = sorteiaRaiz(nat, opts);
    const [d1, d2] = embaralha(escolhe(pares));
    const a1 = opts.basico ? 1 : pesado([[1, 4], [2, 3], [3, 1]]);
    const a2 = opts.basico ? 1 : pesado([[1, 4], [2, 3], [3, 1]]);
    const b1 = naoZero(-max, max), b2 = naoZero(-max, max);
    const s = maisMenos(opts.basico ? 0.25 : 0.5);
    if (mdc(mdc(a1, Math.abs(b1)), d1) !== 1 || mdc(mdc(a2, Math.abs(b2)), d2) !== 1) continue;

    const parcela = (a, b, d) => rMul(rSoma(rMul(rac(a), r), rac(b)), rac(1, d));
    const K = rSoma(parcela(a1, b1, d1), rMul(rac(s), parcela(a2, b2, d2)));
    if (!rInt(K) || Math.abs(K.n) > 12) continue;

    const m = mmc(d1, d2), k1 = m / d1, k2 = m / d2;
    const A = k1 * a1 + s * k2 * a2, B = k1 * b1 + s * k2 * b2;
    if (A === 0) continue;

    const sinal = s > 0 ? '+' : MENOS;
    const passos = [
      nota(`MMC(${d1}, ${d2}) = ${m}. Multiplicando os dois lados por ${m}:`),
      mat(igual(`${htmlCoefFator(k1)}(${bin(a1, b1, v)}) ${sinal} ${htmlCoefFator(k2)}(${bin(a2, b2, v)})`, nInt(m * K.n))),
    ];
    if (s < 0) passos.push(nota('O sinal de menos vale para o numerador inteiro:'));
    passos.push(mat(igual(htmlLado([
      { c: rac(k1 * a1), g: 1 }, { c: rac(k1 * b1), g: 0 },
      { c: rac(s * k2 * a2), g: 1 }, { c: rac(s * k2 * b2), g: 0 }], v), nInt(m * K.n))));
    passos.push(mat(igual(bin(A, 0, v), nInt(m * K.n - B))));
    passos.push(mat(igual(htmlVar(v), htmlRac(r))));
    return questao('eq1m', v,
      igual(`${htmlFrac(bin(a1, b1, v), d1)} ${sinal} ${htmlFrac(bin(a2, b2, v), d2)}`, nInt(K.n)),
      conjunto([numR(r)]), passos);
  }
  return null;
}

/* --- fracionária: incógnita no denominador -------------------------------- */
function eqFracionaria(nat, opts) {
  const v = opts.varDe(), x = htmlVar(v);
  const max = opts.basico ? 6 : 9;
  const formas = nat === 'racional' ? [['isolada', 3], ['proporcao', opts.basico ? 0 : 4]]
    : opts.basico ? [['isolada', 3], ['soma', 2]]
      : [['isolada', 2], ['proporcao', 4], ['soma', 3], ['estranha', 1]];

  for (let t = 0; t < 2000; t++) {
    const forma = pesado(formas);
    const r = sorteiaRaiz(nat, opts);

    /* a/(x − p) + b = c */
    if (forma === 'isolada') {
      const p = moeda(opts.basico ? 0.5 : 0.25) ? 0 : naoZero(-max, max);
      let dif = r.d * inteiro(1, 5);
      let a = rMul(rac(dif), rSub(r, rac(p))).n;
      if (a < 0) { a = -a; dif = -dif; }
      const b = moeda(0.4) ? 0 : naoZero(-6, 6);
      if (a === 0 || a > 30) continue;
      const den = bin(1, -p, v);
      const passos = [nota(`Condição de existência: ${x} ≠ ${nInt(p)}.`)];
      if (b) passos.push(mat(igual(htmlFrac(a, den), nInt(dif))));
      passos.push(mat(igual(p ? `${htmlCoefFator(dif)}(${den})` : bin(dif, 0, v), a)));
      if (p) passos.push(mat(igual(den, htmlRac(rac(a, dif)))));
      passos.push(mat(igual(x, htmlRac(r))));
      return questao('eqfr', v, igual(htmlFrac(a, den) + mais(b), nInt(b + dif)), conjunto([numR(r)]), passos);
    }

    /* a/(x − p) = b/(x − q) */
    if (forma === 'proporcao') {
      const p = inteiro(-max, max), q = inteiro(-max, max);
      const u = rSub(r, rac(p)), w = rSub(r, rac(q));
      if (p === q || rZero(u) || rZero(w)) continue;
      const g = mdc(Math.abs(u.n), Math.abs(w.n)) * (u.n < 0 ? -1 : 1);
      const a = u.n / g, b = w.n / g;
      if (Math.abs(a) > 12 || Math.abs(b) > 12) continue;
      const dp = bin(1, -p, v), dq = bin(1, -q, v);
      const vezes = (k, den, n) => (n === 0 ? bin(k, 0, v) : `${htmlCoefFator(k)}(${den})`);
      return questao('eqfr', v, igual(htmlFrac(a, dp), htmlFrac(nInt(b), dq)), conjunto([numR(r)]), [
        nota(`Condição de existência: ${x} ≠ ${nInt(p)} e ${x} ≠ ${nInt(q)}. Multiplicando em cruz:`),
        mat(igual(vezes(a, dq, q), vezes(b, dp, p))),
        mat(igual(bin(a, -a * q, v), bin(b, -b * p, v))),
        mat(igual(bin(a - b, 0, v), nInt(a * q - b * p))),
        mat(igual(x, htmlRac(r))),
      ]);
    }

    /* x + k/x = m, que vira x² − mx + k = 0 */
    if (forma === 'soma') {
      const r1 = r.n, r2 = sorteiaRaiz('inteira', opts).n;
      const k = r1 * r2, m = r1 + r2;
      if (r1 === r2 || m === 0 || Math.abs(k) > 40) continue;
      return questao('eqfr', v,
        igual(`${x} ${k > 0 ? '+' : MENOS} ${htmlFrac(Math.abs(k), x)}`, nInt(m)),
        conjunto([rac(r1), rac(r2)].map(numR).sort(numOrd)), [
          nota(`Condição de existência: ${x} ≠ 0. Multiplicando os dois lados por ${x}:`),
          mat(igual(htmlLado([{ c: rac(1), g: 2 }, { c: rac(k), g: 0 }], v), bin(m, 0, v))),
          ...passosQuad(1, -m, k, v),
        ]);
    }

    /* x²/(x − p) = p²/(x − p): uma das raízes anula o denominador */
    const p = -r.n, den = bin(1, -p, v);
    if (Math.abs(p) > max) continue;
    return questao('eqfr', v, igual(htmlFrac(`${x}<sup>2</sup>`, den), htmlFrac(p * p, den)), conjunto([numR(r)]), [
      nota(`Condição de existência: ${x} ≠ ${nInt(p)}. Com denominadores iguais, igualam-se os numeradores:`),
      mat(igual(`${x}<sup>2</sup>`, p * p)),
      mat(`${x} = ±${Math.abs(p)}`),
      nota(`${x} = ${nInt(p)} anula o denominador e é descartada.`),
    ]);
  }
  return null;
}

/* --- biquadrada: ax⁴ + bx² + c = 0 ---------------------------------------- */
/* ±√y com y racional positivo: quadrado de racional ou inteiro qualquer. */
function raizesDe(y) {
  if (quadradoPerfeito(y.n) && quadradoPerfeito(y.d)) {
    const r = rac(Math.sqrt(y.n), Math.sqrt(y.d));
    return [numR(rNeg(r)), numR(r)];
  }
  const { f, d } = simplificaRadical(y.n);
  return [numQ(0, -f, d, 1), numQ(0, f, d, 1)];
}

function eqBiquadrada(nat, opts) {
  const v = opts.varDe(), aux = v === 'y' ? 'w' : 'y';
  const quadrado = (max) => rac(inteiro(1, max) ** 2);
  const naoQuadrado = () => rac(escolhe([2, 3, 5, 6, 7, 8, 10, 12]));
  const negativo = (max) => rac(-inteiro(1, max));

  for (let t = 0; t < 1000; t++) {
    let y1, y2;
    if (nat === 'vazio') { y1 = negativo(9); y2 = negativo(9); }
    else if (nat === 'irracional') { y1 = naoQuadrado(); y2 = moeda(0.5) ? naoQuadrado() : negativo(6); }
    else {
      if (nat === 'racional') {
        const q = escolhe([2, 2, 3]), p = inteiro(1, 7);
        if (mdc(p, q) !== 1) continue;
        y1 = rac(p * p, q * q);
      } else y1 = quadrado(6);
      y2 = moeda(opts.basico ? 0.2 : 0.35) ? negativo(9) : quadrado(nat === 'racional' ? 3 : 5);
    }
    if (rIgual(y1, y2)) continue;
    const a = y1.d * y2.d * (opts.basico ? 1 : pesado([[1, 8], [2, 1]]));
    const b = -rMul(rac(a), rSoma(y1, y2)).n, c = rMul(rac(a), rMul(y1, y2)).n;
    if (b === 0 || a > 12 || Math.abs(b) > 60 || Math.abs(c) > 225) continue;

    const ys = [y1, y2].sort((p, q) => rVal(p) - rVal(q));
    const passos = [nota(`Fazendo ${htmlVar(aux)} = ${htmlVar(v)}²:`), ...passosQuad(a, b, c, aux)];
    const raizes = [];
    for (const y of ys) {
      const x2 = igual(`${htmlVar(v)}<sup>2</sup>`, htmlRac(y));
      if (y.n < 0) { passos.push(mat(`${x2} &nbsp;→&nbsp; sem raiz real`)); continue; }
      const rs = raizesDe(y);
      raizes.push(...rs);
      passos.push(mat(`${x2} &nbsp;→&nbsp; ${htmlVar(v)} = ±${htmlNum(rs[1])}`));
    }
    const q4 = { c: rac(a), g: 4 }, q2 = { c: rac(b), g: 2 }, q0 = { c: rac(c), g: 0 };
    const virada = !opts.basico && moeda(0.3);
    const html = virada
      ? igual(htmlLado([q4], v), htmlLado([{ ...q2, c: rNeg(q2.c) }, { ...q0, c: rNeg(q0.c) }], v))
      : igual(htmlLado([q4, q2, q0], v), '0');
    return questao('eqbi', v, html, conjunto(raizes.sort(numOrd)), passos);
  }
  return null;
}

/* --- irracional: incógnita sob o radical ---------------------------------- */
function eqIrracional(nat, opts) {
  const v = opts.varDe(), x = htmlVar(v);

  if (nat === 'vazio') {
    const a = opts.basico ? 1 : inteiro(1, 5), b = naoZero(-9, 9), k = inteiro(1, 9);
    const e = opts.basico || moeda(0.4) ? 0 : inteiro(1, 9);
    const rad = htmlRadical(bin(a, b, v));
    return questao('eqir', v, igual(rad + mais(e), nInt(e - k)), 'S = ∅', [
      mat(igual(rad, nInt(-k))),
      nota('Em ℝ, uma raiz quadrada nunca é negativa: não há solução.'),
    ]);
  }

  for (let t = 0; t < 2000; t++) {
    /* √(ax + b) = x + d. Com x + d valendo u na raiz boa e w na outra, a = u + w e
       b = d² − (u − d)(w − d); se w < 0, a segunda raiz é estranha. */
    if (nat === 'inteira' && !opts.basico && moeda(0.6)) {
      const u = inteiro(1, 8), w = moeda(0.65) ? -inteiro(1, 7) : inteiro(1, 8), d = naoZero(-6, 6);
      const r = u - d, s = w - d, a = u + w, b = d * d - r * s;
      if (u === w || a === 0 || Math.abs(b) > 60 || r === 0 || s === 0) continue;
      if (opts.soPositivas && (r < 0 || (w > 0 && s < 0))) continue;
      const boas = (w > 0 ? [r, s] : [r]).sort((p, q) => p - q);
      const passos = [
        nota(`Condição: ${x}${mais(d)} ≥ 0. Elevando os dois lados ao quadrado:`),
        mat(igual(bin(a, b, v), htmlLado([{ c: rac(1), g: 2 }, { c: rac(2 * d), g: 1 }, { c: rac(d * d), g: 0 }], v))),
        ...passosQuad(1, 2 * d - a, d * d - b, v),
      ];
      const prova = (raiz) => `${htmlRadical(a * raiz + b)} = ${Math.abs(raiz + d)}`;
      passos.push(nota(w > 0
        ? 'As duas raízes satisfazem a condição.'
        : `Verificando ${x} = ${nInt(s)}: ${prova(s)}, mas ${x}${mais(d)} = ${nInt(w)}. É raiz estranha.`));
      return questao('eqir', v, igual(htmlRadical(bin(a, b, v)), bin(1, d, v)),
        conjunto(boas.map((n) => numR(rac(n)))), passos);
    }

    /* √(ax + b) + e = c + e */
    const r = sorteiaRaiz(nat, opts);
    const c = inteiro(1, opts.basico ? 7 : 9);
    const a = r.d * inteiro(1, r.d > 1 ? 2 : opts.basico ? 3 : 5) * (opts.basico ? 1 : maisMenos(0.15));
    const b = c * c - rMul(rac(a), r).n;
    const e = opts.basico || moeda(0.5) ? 0 : naoZero(-9, 9);
    if (b === 0 || Math.abs(b) > 60) continue;
    const rad = htmlRadical(bin(a, b, v));
    return questao('eqir', v, igual(rad + mais(e), nInt(c + e)), conjunto([numR(r)]), [
      mat(igual(rad, c)),
      nota('Elevando os dois lados ao quadrado:'),
      mat(igual(bin(a, b, v), c * c)),
      mat(igual(bin(a, 0, v), nInt(c * c - b))),
      mat(igual(x, htmlRac(r))),
      nota(`Verificação: ${htmlRadical(c * c)} = ${c}.`),
    ]);
  }
  return null;
}

/* --- módulo ---------------------------------------------------------------- */
/* |ax + b| = k, com k > 0: as raízes ficam à mesma distância de −b/a. */
function nucleoModulo(nat, opts) {
  for (let t = 0; t < 2000; t++) {
    let a, b, k;
    if (nat === 'inteira') {
      a = opts.basico ? 1 : pesado([[1, 4], [2, 3], [3, 2]]);
      const r1 = sorteiaRaiz(nat, opts).n, r2 = sorteiaRaiz(nat, opts).n;
      if (r1 === r2 || (a * (r1 + r2)) % 2) continue;
      b = (-a * (r1 + r2)) / 2;
      k = (a * Math.abs(r1 - r2)) / 2;
    } else {
      a = inteiro(2, opts.basico ? 3 : 5);
      b = naoZero(-12, 12);
      k = inteiro(1, 12);
      if (mdc(mdc(a, Math.abs(b)), k) !== 1) continue;
    }
    const raizes = [rac(-k - b, a), rac(k - b, a)];
    if (nat === 'racional' && raizes.every(rInt)) continue;
    if (opts.soPositivas && raizes[0].n < 0) continue;
    if (Math.abs(b) > 24 || k > 24) continue;
    return { a, b: b || 0, k, raizes };
  }
  return null;
}

function eqModular(nat, opts) {
  const v = opts.varDe(), x = htmlVar(v);

  if (nat === 'vazio') {
    const a = opts.basico ? 1 : inteiro(1, 4), b = naoZero(-9, 9), k = inteiro(1, 9);
    const e = opts.basico || moeda(0.4) ? 0 : inteiro(1, 9);
    return questao('eqmod', v, igual(modulo(a, b, v) + mais(e), nInt(e - k)), 'S = ∅', [
      mat(igual(modulo(a, b, v), nInt(-k))),
      nota('Módulo nunca é negativo: não há solução.'),
    ]);
  }

  /* |ax + b| = |cx + d|: com a e c de mesma paridade, b e d saem inteiros */
  if (nat === 'inteira' && !opts.basico && moeda(0.3)) {
    for (let t = 0; t < 400; t++) {
      const [a, c] = embaralha(escolhe([[1, 3], [2, 4], [3, 5], [1, 5]]));
      const r1 = sorteiaRaiz(nat, opts).n, r2 = sorteiaRaiz(nat, opts).n;
      const b = -((a - c) * r1 + (a + c) * r2) / 2, d = ((a - c) * r1 - (a + c) * r2) / 2;
      if (r1 === r2 || b === 0 || d === 0 || Math.abs(b) > 20 || Math.abs(d) > 20) continue;
      return questao('eqmod', v, igual(modulo(a, b, v), modulo(c, d, v)),
        conjunto([r1, r2].sort((p, q) => p - q).map((n) => numR(rac(n)))), [
          nota('Módulos iguais: as expressões são iguais ou opostas.'),
          mat(ou(igual(bin(a, b, v), bin(c, d, v)), igual(bin(a, b, v), bin(-c, -d, v)))),
          mat(ou(igual(bin(a - c, 0, v), nInt(d - b)), igual(bin(a + c, 0, v), nInt(-d - b)))),
          mat(ou(igual(x, nInt(r1)), igual(x, nInt(r2)))),
        ]);
    }
  }

  const nu = nucleoModulo(nat, opts);
  if (!nu) return null;
  const { a, b, k, raizes } = nu;
  const e = opts.basico || moeda(0.6) ? 0 : naoZero(-9, 9);
  return questao('eqmod', v, igual(modulo(a, b, v) + mais(e), nInt(k + e)), conjunto(raizes.map(numR)), [
    mat(igual(modulo(a, b, v), k)),
    mat(ou(igual(bin(a, b, v), nInt(-k)), igual(bin(a, b, v), k))),
    mat(ou(igual(bin(a, 0, v), nInt(-k - b)), igual(bin(a, 0, v), nInt(k - b)))),
    mat(ou(igual(x, htmlRac(raizes[0])), igual(x, htmlRac(raizes[1])))),
  ]);
}

function inModular(nat, opts) {
  const v = opts.varDe(), x = htmlVar(v);
  const rel = escolhe(SINAIS);
  const menor = rel === 'lt' || rel === 'le';

  if (nat === 'vazio') {
    const a = opts.basico ? 1 : inteiro(1, 4), b = naoZero(-9, 9), k = inteiro(1, 9);
    const sol = menor ? [] : [intv(null, false, null, false)];
    return questao('inmod', v, linha(modulo(a, b, v), rel, nInt(-k)), conjuntoHtml(sol, v), [
      nota(menor ? 'Módulo nunca é negativo: nenhum número serve.'
        : 'Módulo nunca é negativo, então é sempre maior que um número negativo.'),
    ], { sol, marcas: [] });
  }

  const nu = nucleoModulo(nat, opts);
  if (!nu) return null;
  const { a, b, k } = nu;
  const raizes = nu.raizes.map(numR);
  const e = opts.basico || moeda(0.6) ? 0 : naoZero(-9, 9);
  const sol = solucaoSinal(1, raizes, rel);
  /* |A| < k é um miolo (−k < A < k); |A| > k são duas pontas (A < −k ou A > k). */
  const abre = (esq, meio, dir) => (menor
    ? `${esq} ${REL[rel]} ${meio} ${REL[rel]} ${dir}`
    : ou(linha(meio, rel === 'gt' ? 'lt' : 'le', esq), linha(meio, rel, dir)));
  return questao('inmod', v, linha(modulo(a, b, v) + mais(e), rel, nInt(k + e)), conjuntoHtml(sol, v), [
    mat(linha(modulo(a, b, v), rel, k)),
    mat(abre(nInt(-k), bin(a, b, v), k)),
    mat(abre(nInt(-k - b), bin(a, 0, v), nInt(k - b))),
    mat(abre(htmlNum(raizes[0]), x, htmlNum(raizes[1]))),
  ], { sol, marcas: raizes });
}

/* --- exponencial ----------------------------------------------------------- */
const pot = (base, expo) => `${base}<sup>${expo}</sup>`;
const EXPO_MAX = { 2: 8, 3: 5, 5: 4, 7: 3, 10: 4 };

function eqExponencial(nat, opts) {
  const v = opts.varDe(), x = htmlVar(v);
  const formas = opts.basico ? [['direta', 1]]
    : nat === 'racional' ? [['direta', 3], ['bases', 2]] : [['direta', 4], ['bases', 3], ['troca', 3]];

  for (let t = 0; t < 3000; t++) {
    const forma = pesado(formas);
    const r = sorteiaRaiz(nat, opts);

    /* bᵃˣ⁺ᶜ = bᵏ, com o lado direito já calculado */
    if (forma === 'direta') {
      const base = escolhe([2, 2, 3, 3, 5, 7, 10]);
      const k = !opts.basico && moeda(0.25) ? -inteiro(1, base === 2 ? 5 : 2) : inteiro(opts.basico ? 1 : 0, EXPO_MAX[base]);
      const a = r.d * inteiro(1, r.d > 1 ? 1 : opts.basico ? 2 : 4) * (opts.basico ? 1 : maisMenos(0.15));
      const c = k - rMul(rac(a), r).n;
      if (Math.abs(c) > 9) continue;
      const valor = base ** Math.abs(k);
      return questao('eqexp', v, igual(pot(base, bin(a, c, v)), k < 0 ? htmlFrac(1, valor) : valor), conjunto([numR(r)]), [
        nota(`Escrevendo o segundo membro como potência de ${base}:`),
        mat(igual(pot(base, bin(a, c, v)), pot(base, nInt(k)))),
        mat(igual(bin(a, c, v), nInt(k))),
        mat(igual(bin(a, 0, v), nInt(k - c))),
        mat(igual(x, htmlRac(r))),
      ]);
    }

    /* 4ᵃˣ⁺ᶜ = 8ᵈˣ⁺ᶠ: bases diferentes, potências de um mesmo número */
    if (forma === 'bases') {
      const base = escolhe([2, 2, 3, 5]);
      const [e1, e2] = embaralha(escolhe(base === 2 ? [[1, 2], [1, 3], [2, 3], [2, 5]] : base === 3 ? [[1, 2], [1, 3], [2, 3]] : [[1, 2], [1, 3]]));
      const a = inteiro(1, 3), d = inteiro(1, 3), c = inteiro(-6, 6);
      const A = e1 * a - e2 * d;
      const f = rMul(rSoma(rMul(rac(A), r), rac(e1 * c)), rac(1, e2));
      if (A === 0 || !rInt(f) || Math.abs(f.n) > 9) continue;
      const lado = (e, k, n) => (e === 1 ? bin(k, n, v) : n === 0 ? bin(e * k, 0, v) : `${e}(${bin(k, n, v)})`);
      return questao('eqexp', v, igual(pot(base ** e1, bin(a, c, v)), pot(base ** e2, bin(d, f.n, v))), conjunto([numR(r)]), [
        nota(`Escrevendo tudo na base ${base}:`),
        mat(igual(pot(base, lado(e1, a, c)), pot(base, lado(e2, d, f.n)))),
        mat(igual(bin(e1 * a, e1 * c, v), bin(e2 * d, e2 * f.n, v))),
        mat(igual(bin(A, 0, v), nInt(e2 * f.n - e1 * c))),
        mat(igual(x, htmlRac(r))),
      ]);
    }

    /* b²ˣ − (y₁ + y₂)·bˣ + y₁y₂ = 0, por troca de variável */
    const base = escolhe([2, 2, 3]), maxE = base === 2 ? 5 : 3, minE = opts.soPositivas ? 1 : 0;
    const p = inteiro(minE, maxE), q = inteiro(minE, maxE);
    const negativa = moeda(0.35);
    const y1 = base ** p, y2 = negativa ? -inteiro(1, 6) : base ** q;
    const S = y1 + y2, P = y1 * y2;
    if (y1 === y2 || S === 0 || Math.abs(P) > 128) continue;
    const aux = v === 'y' ? 'w' : 'y', bx = pot(base, x);
    const cS = Math.abs(S) === 1 ? bx : `${Math.abs(S)}·${bx}`;
    const expoentes = (negativa ? [p] : [p, q]).sort((m, n) => m - n);
    return questao('eqexp', v,
      igual(`${pot(base, `2${x}`)} ${S > 0 ? MENOS : '+'} ${cS}${mais(P)}`, '0'),
      conjunto(expoentes.map((n) => numR(rac(n)))), [
        nota(`Fazendo ${htmlVar(aux)} = ${bx}, com ${htmlVar(aux)} &gt; 0:`),
        ...passosQuad(1, -S, P, aux),
        ...expoentes.map((n) => mat(`${igual(bx, base ** n)} &nbsp;→&nbsp; ${igual(x, n)}`)),
        ...(negativa ? [nota(`${bx} = ${nInt(y2)} é impossível: potência de base positiva é sempre positiva.`)] : []),
      ]);
  }
  return null;
}

/* --- logarítmica ----------------------------------------------------------- */
/* Base 10 não se escreve, como nos livros. */
const logDe = (base, a, b, v) =>
  `log${base === 10 ? '' : `<sub>${base}</sub>`}${a === 1 && b === 0 ? ` ${htmlVar(v)}` : `(${bin(a, b, v)})`}`;

function eqLogaritmica(nat, opts) {
  const v = opts.varDe(), x = htmlVar(v);

  for (let t = 0; t < 3000; t++) {
    /* log(x + p) + log(x + q) = k: na raiz boa os logaritmandos são bⁱ e bʲ; na outra
       os dois são negativos, e a condição de existência a descarta. */
    if (nat === 'inteira' && !opts.basico && moeda(0.4)) {
      const base = escolhe([2, 2, 3]), maxE = base === 2 ? 4 : 2;
      const i = inteiro(0, maxE), j = inteiro(0, maxE), r = sorteiaRaiz(nat, opts).n;
      const p = base ** i - r, q = base ** j - r, k = i + j, s = -(p + q) - r;
      if (i === j || Math.abs(p) > 12 || Math.abs(q) > 12) continue;
      return questao('eqlog', v, igual(`${logDe(base, 1, p, v)} + ${logDe(base, 1, q, v)}`, k), conjunto([numR(rac(r))]), [
        nota(`Condição de existência: ${bin(1, p, v)} &gt; 0 e ${bin(1, q, v)} &gt; 0.`),
        nota('Soma de logaritmos de mesma base é o logaritmo do produto:'),
        mat(igual([p, q].map((n) => (n ? `(${bin(1, n, v)})` : x)).join(' · '), `${pot(base, k)} = ${base ** k}`)),
        ...passosQuad(1, p + q, p * q - base ** k, v),
        nota(`${x} = ${nInt(s)} não satisfaz a condição de existência e é descartada.`),
      ]);
    }

    /* log_b(ax + c) = k */
    const r = sorteiaRaiz(nat, opts);
    const base = escolhe([2, 2, 3, 3, 5, 10]);
    const k = inteiro(opts.basico ? 1 : 0, { 2: 6, 3: 4, 5: 3, 10: 2 }[base]);
    const a = r.d * inteiro(1, r.d > 1 ? 2 : opts.basico ? 2 : 5) * (opts.basico ? 1 : maisMenos(0.12));
    const c = base ** k - rMul(rac(a), r).n;
    if (Math.abs(c) > (opts.basico ? 30 : 60)) continue;
    return questao('eqlog', v, igual(logDe(base, a, c, v), k), conjunto([numR(r)]), [
      nota(`Condição de existência: ${bin(a, c, v)} &gt; 0. Pela definição de logaritmo:`),
      mat(igual(bin(a, c, v), pot(base, k))),
      mat(igual(bin(a, c, v), base ** k)),
      mat(igual(bin(a, 0, v), nInt(base ** k - c))),
      mat(igual(x, htmlRac(r))),
      nota(`O logaritmando vale ${base ** k}, que é positivo: a condição está satisfeita.`),
    ]);
  }
  return null;
}

/* --- catálogo ------------------------------------------------------------- */
export const FAMILIAS = {
  eq1:  { nome: 'Equação do 1º grau', nats: ['inteira', 'racional'],
          gerar: (nat, o) => eqLinear(nat, o, ['simples', 'simples', 'doisLados'], 'eq1') },
  eq1f: { nome: 'Equação do 1º grau com parênteses e frações', nats: ['inteira', 'racional'],
          gerar: (nat, o) => eqLinear(nat, o, ['parenteses', 'fracao'], 'eq1f') },
  eq1m: { nome: 'Equação do 1º grau com MMC', nats: ['inteira', 'racional'], gerar: eqMmc },
  eq2i: { nome: 'Equação do 2º grau incompleta', nats: ['inteira', 'racional', 'irracional', 'vazio'],
          gerar: (nat, o) => eqQuad(nat, o,
            (nat === 'inteira' || nat === 'racional') && moeda(0.45) ? 'fatoravel' : 'quadrado', 'eq2i') },
  eq2:  { nome: 'Equação do 2º grau', nats: ['inteira', 'racional', 'irracional', 'vazio'],
          gerar: (nat, o) => eqQuad(nat, o, 'completa', 'eq2') },
  eqbi: { nome: 'Equação biquadrada', nats: ['inteira', 'racional', 'irracional', 'vazio'], gerar: eqBiquadrada },
  eqfr: { nome: 'Equação fracionária', nats: ['inteira', 'racional'], gerar: eqFracionaria },
  eqir: { nome: 'Equação irracional', nats: ['inteira', 'racional', 'vazio'], gerar: eqIrracional },
  eqmod: { nome: 'Equação modular', nats: ['inteira', 'racional', 'vazio'], gerar: eqModular },
  eqexp: { nome: 'Equação exponencial', nats: ['inteira', 'racional'], gerar: eqExponencial },
  eqlog: { nome: 'Equação logarítmica', nats: ['inteira', 'racional'], gerar: eqLogaritmica },
  in1:  { nome: 'Inequação do 1º grau', nats: ['inteira', 'racional'], gerar: inLinear },
  in2:  { nome: 'Inequação do 2º grau', nats: ['inteira', 'racional', 'irracional', 'vazio'], gerar: inQuad },
  inpq: { nome: 'Inequação-produto e quociente', nats: ['inteira', 'racional'], gerar: inProdQuo },
  inmod: { nome: 'Inequação modular', nats: ['inteira', 'racional', 'vazio'], gerar: inModular },
};

export const PESO_NAT = { inteira: 1, racional: 0.75, irracional: 0.55, vazio: 0.35 };
export const VARIAVEIS = ['x', 'y', 't', 'm'];
