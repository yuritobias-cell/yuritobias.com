/* ==========================================================================
   As questões do gerador de sistemas: sorteio, resolução, gabarito e desenho.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js), sem DOM — dá
   para testar no Node. A página cuida dos controles e da folha.

   cfg traz { metodo, grafica, basico }. No nível padrão, a ordem das chamadas
   ao sorteio dos tipos s2, s3, param e prob faz parte do contrato: a URL de uma
   lista guarda só a semente, e um sorteio a mais no caminho muda a lista.
   ========================================================================== */
import {
  MENOS, inteiro, naoZero, escolhe, moeda, maisMenos, pesado, mdc,
  rac, rSoma, rSub, rMul, rDiv, rNeg, rVal, rInt,
  htmlVar, htmlFrac, htmlRac, txtRac, htmlSoma, mat, nota, nInt,
} from './matematica.js';
import { semRepetir, passosQuad } from './equacoes.js';

/* ==========================================================================
   1) ÁLGEBRA DE SISTEMAS
   Coeficientes são sempre inteiros; a solução é racional exata. Uma linha do
   sistema é { c: [coeficientes], t: termo independente }.
   ========================================================================== */
const VARS2 = ['x', 'y'];
const VARS3 = ['x', 'y', 'z'];

const linhaDe = (c, t) => ({ c: c.slice(), t });

const det2 = (a, b, c, d) => a * d - b * c;

function det3(M) {
  return M[0][0] * (M[1][1] * M[2][2] - M[1][2] * M[2][1])
       - M[0][1] * (M[1][0] * M[2][2] - M[1][2] * M[2][0])
       + M[0][2] * (M[1][0] * M[2][1] - M[1][1] * M[2][0]);
}

/* Substitui a solução na linha e devolve o termo independente exato. */
function termoDe(coefs, sol) {
  return coefs.reduce((s, c, i) => rSoma(s, rMul(rac(c), sol[i])), rac(0));
}

/* --- tipografia do sistema ------------------------------------------------ */
const eqHtml = (lin, vars) =>
  htmlSoma(lin.c.map((c, i) => ({ c: rac(c), s: htmlVar(vars[i]) }))) + ' = ' + htmlRac(rac(lin.t));

/* Equações já em HTML, atrás da chave. */
const chaveHtml = (eqs) =>
  `<span class="sist" data-n="${eqs.length}"><span class="chave">{</span><span class="eqs">`
  + `${eqs.map((e) => `<span class="eq">${e}</span>`).join('')}</span></span>`;
const sistHtml = (linhas, vars) => chaveHtml(linhas.map((l) => eqHtml(l, vars)));

/* Par ou terna ordenada da resposta. */
const ternaHtml = (sol) => `(${sol.map((r) => htmlRac(r)).join(', ')})`;

const SELO = { spd: 'SPD', spi: 'SPI', si: 'SI' };
const selo = (caso) => `<span class="classif">${SELO[caso]}</span>`;

/* Leitura gráfica de um 2×2 — cada equação é uma reta no plano. */
const LEITURA = {
  spd: 'Retas concorrentes: cruzam-se num único ponto, que é o par ordenado da solução.',
  spi: 'Retas coincidentes: a segunda equação é a primeira multiplicada por uma constante, então é a mesma reta — todo ponto dela serve.',
  si: 'Retas paralelas distintas: mesma inclinação e termos independentes incompatíveis, sem ponto em comum.',
};

/* ==========================================================================
   2) GERADORES
   Como no gerador de equações, o caminho é o inverso do que o aluno faz: a
   solução vem primeiro e o sistema é montado em volta dela. Os casos SPI e SI
   não são sorteados — são construídos com as linhas proporcionais, porque um
   sistema aleatório é determinado quase sempre.
   ========================================================================== */
function sorteiaSol(nat) {
  if (nat === 'racional') {
    for (let t = 0; t < 60; t++) {
      const d = escolhe([2, 2, 3, 3, 4, 5]);
      const n = naoZero(-12, 12);
      if (mdc(Math.abs(n), d) !== 1) continue;
      return rac(n, d);
    }
    return rac(3, 2);
  }
  return rac(inteiro(-9, 9));
}

/* Coeficiente inteiro múltiplo do denominador da incógnita — é o que mantém
   os termos independentes inteiros mesmo com solução fracionária. */
const coefPara = (sol, max) => sol.d * naoZero(1, max) * maisMenos(0.35);

/* --- 2×2 ------------------------------------------------------------------ */
function sistema2(nat, caso) {
  for (let t = 0; t < 400; t++) {
    if (caso === 'spd') {
      const sol = [sorteiaSol(nat), sorteiaSol(nat)];
      const a = coefPara(sol[0], 4), b = coefPara(sol[1], 4);
      const c = coefPara(sol[0], 4), d = coefPara(sol[1], 4);
      if (det2(a, b, c, d) === 0) continue;
      if ([a, b, c, d].some((k) => Math.abs(k) > 9)) continue;
      const e = termoDe([a, b], sol), f = termoDe([c, d], sol);
      if (!rInt(e) || !rInt(f) || Math.abs(e.n) > 99 || Math.abs(f.n) > 99) continue;
      return { linhas: [linhaDe([a, b], e.n), linhaDe([c, d], f.n)], sol, caso };
    }

    /* SPI e SI: a segunda linha é k vezes a primeira nos coeficientes. */
    const a = naoZero(-6, 6), b = naoZero(-6, 6);
    const e = inteiro(-12, 12);
    const k = escolhe([2, 3, -2, -3, 2, -1]);
    const desvio = caso === 'si' ? naoZero(-9, 9) : 0;
    const c = k * a, d = k * b, f = k * e + desvio;
    if ([c, d].some((x) => Math.abs(x) > 18) || Math.abs(f) > 99) continue;
    return { linhas: [linhaDe([a, b], e), linhaDe([c, d], f)], sol: null, caso, k };
  }
  return null;
}

/* --- 3×3 ------------------------------------------------------------------ */
function sistema3(nat, caso) {
  for (let t = 0; t < 500; t++) {
    if (caso === 'spd') {
      const sol = [sorteiaSol(nat), sorteiaSol(nat), sorteiaSol(nat)];
      /* Primeiro pivô ±1 na maioria das vezes: o escalonamento sai limpo. */
      const linha = (primeira) => [
        primeira ? sol[0].d * pesado([[1, 6], [2, 2], [-1, 2]]) : coefPara(sol[0], 3),
        coefPara(sol[1], 3), coefPara(sol[2], 3),
      ];
      const M = [linha(true), linha(false), linha(false)];
      if (det3(M) === 0) continue;
      if (M.some((l) => l.every((c) => c === 0)) || M.flat().some((c) => Math.abs(c) > 8)) continue;
      const ts = M.map((l) => termoDe(l, sol));
      if (ts.some((x) => !rInt(x) || Math.abs(x.n) > 99)) continue;
      return { linhas: M.map((l, i) => linhaDe(l, ts[i].n)), sol, caso };
    }

    /* SPI e SI: a terceira linha é combinação das duas primeiras. */
    const L1 = [naoZero(-4, 4), naoZero(-4, 4), inteiro(-4, 4)];
    const L2 = [naoZero(-4, 4), inteiro(-4, 4), naoZero(-4, 4)];
    if (det2(L1[0], L1[1], L2[0], L2[1]) === 0) continue;   // as duas primeiras têm de ser independentes
    const t1 = inteiro(-10, 10), t2 = inteiro(-10, 10);
    const al = escolhe([1, 2, -1, -2]), be = escolhe([1, 2, -1, 1]);
    const L3 = L1.map((c, i) => al * c + be * L2[i]);
    if (L3.every((c) => c === 0) || L3.some((c) => Math.abs(c) > 14)) continue;
    const desvio = caso === 'si' ? naoZero(-9, 9) : 0;
    const t3 = al * t1 + be * t2 + desvio;
    if (Math.abs(t3) > 99) continue;
    return {
      linhas: [linhaDe(L1, t1), linhaDe(L2, t2), linhaDe(L3, t3)],
      sol: null, caso, comb: { al, be },
    };
  }
  return null;
}

/* --- com parâmetro m ------------------------------------------------------
   O m entra num dos quatro coeficientes. O determinante é afim em m, então
   D(m) = P·m + Q, com P e Q lidos em m = 0 e m = 1 — e a raiz é o valor que
   apaga o determinante, a fronteira entre SPD e os casos degenerados.        */
function comParametro(nat, caso) {
  for (let t = 0; t < 400; t++) {
    const slot = inteiro(0, 3);
    const K = [naoZero(-5, 5), naoZero(-5, 5), naoZero(-5, 5), naoZero(-5, 5)];
    const D = (m) => { const k = K.slice(); k[slot] = m; return det2(k[0], k[1], k[2], k[3]); };
    const P = D(1) - D(0), Q = D(0);
    if (P === 0) continue;
    const m0 = rac(-Q, P);
    if (caso !== 'spd' && !rInt(m0)) continue;              // SPI/SI só com m inteiro
    if (caso === 'spd' && !rInt(m0) && nat !== 'racional' && moeda(0.7)) continue;

    const k = K.slice(); k[slot] = m0.n / m0.d;             // coeficientes no valor crítico
    const L1c = [k[0], k[1]], L2c = [k[2], k[3]];
    /* razão entre as linhas no valor crítico (existe porque o determinante zera) */
    const i = L1c.findIndex((x) => x !== 0);
    if (i < 0 || L2c[i] === 0) continue;
    const lam = rac(L2c[i], L1c[i]);

    let e, f;
    if (caso === 'spd') { e = inteiro(-12, 12); f = inteiro(-12, 12); }
    else {
      const s = naoZero(-6, 6);
      e = lam.d * s;
      f = lam.n * s + (caso === 'si' ? naoZero(-9, 9) : 0);
      if (Math.abs(e) > 60 || Math.abs(f) > 99) continue;
    }

    const linhas = [linhaDe([K[0], K[1]], e), linhaDe([K[2], K[3]], f)];
    /* kc = coeficientes já no valor crítico, para mostrar o sistema em m = m₀ */
    const kc = [linhaDe([k[0], k[1]], e), linhaDe([k[2], k[3]], f)];
    return { linhas, slot, m0, caso, sol: null, P, Q, kc };
  }
  return null;
}

/* --- problemas contextualizados -------------------------------------------
   Moldes fechados: o sorteio é da resposta e das grandezas, nunca da forma do
   enunciado. Cada molde traz a própria trava de plausibilidade — é o que
   impede a lista de pedir a idade de 200 anos ou 2,5 ingressos.              */
const MOLDES = [
  {
    nome: 'ingressos',
    monta() {
      const x = inteiro(30, 200), y = inteiro(20, 150);
      const p = 2 * inteiro(10, 30), q = p / 2;
      return {
        texto: `Um cinema vendeu <b>${x + y}</b> ingressos numa sessão, entre inteiras a `
             + `R$&nbsp;${p},00 e meias a R$&nbsp;${q},00, e arrecadou R$&nbsp;${p * x + q * y},00. `
             + 'Quantos ingressos de cada tipo foram vendidos?',
        linhas: [linhaDe([1, 1], x + y), linhaDe([p, q], p * x + q * y)],
        sol: [rac(x), rac(y)],
        define: 'x = ingressos inteiros, y = meias',
        conclui: `${x} inteiras e ${y} meias.`,
      };
    },
  },
  {
    nome: 'cédulas',
    monta() {
      const x = inteiro(3, 25), y = inteiro(3, 25);
      return {
        texto: `Um caixa tem <b>${x + y}</b> cédulas, umas de R$&nbsp;10 e outras de R$&nbsp;20, `
             + `somando R$&nbsp;${10 * x + 20 * y},00. Quantas cédulas há de cada valor?`,
        linhas: [linhaDe([1, 1], x + y), linhaDe([10, 20], 10 * x + 20 * y)],
        sol: [rac(x), rac(y)],
        define: 'x = cédulas de R$ 10, y = cédulas de R$ 20',
        conclui: `${x} cédulas de R$ 10 e ${y} de R$ 20.`,
      };
    },
  },
  {
    nome: 'idades',
    monta() {
      const y = inteiro(6, 18), mult = escolhe([2, 3]), x = mult * y, anos = inteiro(3, 10);
      return {
        texto: `Hoje, a idade de Ana é o <b>${mult === 2 ? 'dobro' : 'triplo'}</b> da idade de Bruno. `
             + `Daqui a ${anos} anos, a soma das duas idades será <b>${x + y + 2 * anos}</b> anos. `
             + 'Qual é a idade de cada um hoje?',
        linhas: [linhaDe([1, -mult], 0), linhaDe([1, 1], x + y)],
        sol: [rac(x), rac(y)],
        define: 'x = idade de Ana, y = idade de Bruno',
        conclui: `Ana tem ${x} anos e Bruno, ${y}.`,
      };
    },
  },
  {
    nome: 'terreno',
    monta() {
      const y = inteiro(5, 30), dif = inteiro(2, 15), x = y + dif;
      return {
        texto: `Um terreno retangular tem <b>${2 * x + 2 * y} m</b> de perímetro, e o comprimento `
             + `tem ${dif} m a mais que a largura. Quais são as dimensões do terreno?`,
        linhas: [linhaDe([2, 2], 2 * x + 2 * y), linhaDe([1, -1], dif)],
        sol: [rac(x), rac(y)],
        define: 'x = comprimento, y = largura (em metros)',
        conclui: `${x} m de comprimento por ${y} m de largura.`,
      };
    },
  },
  {
    nome: 'prova',
    monta() {
      const n = inteiro(20, 40), x = inteiro(Math.ceil(n / 2), n - 2), y = n - x;
      return {
        texto: `Numa prova de <b>${n}</b> questões, cada acerto vale 4 pontos e cada erro desconta `
             + `1 ponto. Quem respondeu todas as questões e fez <b>${4 * x - y}</b> pontos acertou quantas?`,
        linhas: [linhaDe([1, 1], n), linhaDe([4, -1], 4 * x - y)],
        sol: [rac(x), rac(y)],
        define: 'x = acertos, y = erros',
        conclui: `${x} acertos e ${y} erros.`,
      };
    },
  },
  {
    nome: 'compras',
    monta() {
      const x = inteiro(8, 40), y = inteiro(2, 12);
      const a = inteiro(2, 4), b = inteiro(1, 4), c = inteiro(1, 4), d = inteiro(2, 5);
      if (det2(a, b, c, d) === 0) return null;
      return {
        texto: `Na papelaria, ${a} cadernos e ${b} ${b === 1 ? 'caneta' : 'canetas'} custam `
             + `R$&nbsp;${a * x + b * y},00; ${c} ${c === 1 ? 'caderno' : 'cadernos'} e ${d} canetas `
             + `custam R$&nbsp;${c * x + d * y},00. Qual é o preço de cada item?`,
        linhas: [linhaDe([a, b], a * x + b * y), linhaDe([c, d], c * x + d * y)],
        sol: [rac(x), rac(y)],
        define: 'x = preço do caderno, y = preço da caneta (em reais)',
        conclui: `Caderno R$ ${x},00 e caneta R$ ${y},00.`,
      };
    },
  },
];

function problema() {
  for (let t = 0; t < 40; t++) {
    const m = escolhe(MOLDES).monta();
    if (m) return { ...m, caso: 'spd' };
  }
  return null;
}

/* ==========================================================================
   3) RESOLUÇÃO E GABARITO
   Cada método devolve os passos até a conclusão; a classificação sai do
   próprio caminho — no 2×2 pelos determinantes ou pela linha que zera, no
   3×3 pela linha nula que sobra do escalonamento. Nada aqui sorteia: mexer
   nos passos não muda as questões de uma lista antiga.
   ========================================================================== */
const parR = (r) => (r.n < 0 ? `(${htmlRac(r)})` : htmlRac(r));
const E = ' &nbsp;&nbsp; ';
const LOGO = ' &nbsp;⇒&nbsp; ';
const ORD = ['1ª', '2ª', '3ª'];
const mmc = (a, b) => (a * b) / mdc(a, b);
const mdcDe = (ns) => ns.reduce((g, n) => mdc(g, Math.abs(n)), 0) || 1;

/* Primeiro membro com alguns valores já no lugar das incógnitas: 2·3 − 5y. */
function comValores(c, vars, valores) {
  let s = '';
  c.forEach((k, i) => {
    if (k === 0) return;
    const v = valores[i];
    const m = Math.abs(k);
    const corpo = v == null
      ? `${m === 1 ? '' : m}${htmlVar(vars[i])}`
      : m === 1 ? (s === '' && k > 0 ? htmlRac(v) : parR(v)) : `${m}·${parR(v)}`;
    s += s === '' ? (k < 0 ? MENOS : '') + corpo : ` ${k < 0 ? MENOS : '+'} ${corpo}`;
  });
  return s || '0';
}

const confere = (L, i, vars, sol) =>
  nota(`Conferindo na ${ORD[i]} equação: ${comValores(L[i].c, vars, sol)} = ${nInt(L[i].t)}.`);

/* Determinante com barras; `M` é uma lista de linhas de inteiros. */
const detHtml = (M) =>
  `<span class="det" style="--n:${M.length}">${M.flat().map((x) => `<span>${nInt(x)}</span>`).join('')}</span>`;

/* --- classificação por determinantes (2×2) -------------------------------- */
function resolve2(L) {
  const [a, b] = L[0].c, e = L[0].t;
  const [c, d] = L[1].c, f = L[1].t;
  const D = det2(a, b, c, d), Dx = det2(e, b, f, d), Dy = det2(a, e, c, f);
  if (D !== 0) return { caso: 'spd', sol: [rac(Dx, D), rac(Dy, D)], D, Dx, Dy };
  return { caso: Dx === 0 && Dy === 0 ? 'spi' : 'si', sol: null, D, Dx, Dy };
}

/* Conclusão comum: resposta, classificação e (opcional) leitura gráfica. */
function conclui2(L, r, vars, cfg) {
  const p = [];
  if (r.caso === 'spd') {
    p.push(mat(`S = {${ternaHtml(r.sol)}}${selo('spd')}`, true));
  } else if (r.caso === 'spi') {
    /* a condição sai simplificada e com o primeiro coeficiente positivo */
    const g = mdcDe([...L[0].c, L[0].t]) * (L[0].c[0] < 0 ? -1 : 1);
    const red = { c: L[0].c.map((x) => x / g), t: L[0].t / g || 0 };
    p.push(nota('As duas equações dizem a mesma coisa: sobra uma só condição.'));
    p.push(mat(`S = {(${htmlVar(vars[0])}, ${htmlVar(vars[1])}) ∈ ℝ² | ${eqHtml(red, vars)}}${selo('spi')}`, true));
  } else {
    p.push(nota('Coeficientes proporcionais, termos independentes incompatíveis: nenhuma dupla serve.'));
    p.push(mat(`S = ∅${selo('si')}`, true));
  }
  if (cfg.grafica) p.push(nota(LEITURA[r.caso]));
  return p;
}

/* Achada uma incógnita, a outra sai da equação em que o coeficiente dela é menor;
   a equação que sobrou serve de conferência. */
function volta(L, vars, achada, valor) {
  const falta = 1 - achada;
  const i = Math.abs(L[1].c[falta]) < Math.abs(L[0].c[falta]) ? 1 : 0;
  const valores = [null, null];
  valores[achada] = valor;
  const y = rDiv(rSub(rac(L[i].t), rMul(rac(L[i].c[achada]), valor)), rac(L[i].c[falta]));
  const p = [
    nota(`Levando na ${ORD[i]} equação:`),
    mat(`${comValores(L[i].c, vars, valores)} = ${nInt(L[i].t)}${LOGO}${htmlVar(vars[falta])} = ${htmlRac(y)}`),
  ];
  valores[falta] = y;
  p.push(confere(L, 1 - i, vars, valores));
  return p;
}

/* --- adição --------------------------------------------------------------- */
function porAdicao(L, vars) {
  /* multiplicadores que deixam opostos os coeficientes da incógnita j */
  const opcao = (j) => {
    const g = mdc(Math.abs(L[0].c[j]), Math.abs(L[1].c[j])) || 1;
    let k1 = L[1].c[j] / g, k2 = -L[0].c[j] / g;
    if (k1 < 0) { k1 = -k1; k2 = -k2; }
    /* −2 e 1 em vez de 2 e −1: sobra uma equação para copiar */
    if (k2 === -1 && k1 !== 1) { k1 = -k1; k2 = 1; }
    return { j, k1, k2, custo: Math.abs(k1) + Math.abs(k2) };
  };
  /* elimina a que der menos conta; no empate, a segunda, como é costume */
  const [ox, oy] = [opcao(0), opcao(1)];
  const { j, k1, k2 } = ox.custo < oy.custo ? ox : oy;
  const i = 1 - j;
  const p = [];

  if (k1 !== 1 || k2 !== 1) {
    const quais = k1 === 1 ? `a 2ª equação por ${nInt(k2)}`
                : k2 === 1 ? `a 1ª equação por ${nInt(k1)}`
                : `a 1ª equação por ${nInt(k1)} e a 2ª por ${nInt(k2)}`;
    p.push(nota(`Multiplicando ${quais}, os coeficientes de ${vars[j]} ficam opostos:`));
    p.push(mat(sistHtml([
      linhaDe(L[0].c.map((c) => c * k1), L[0].t * k1),
      linhaDe(L[1].c.map((c) => c * k2), L[1].t * k2)], vars)));
  }
  const A = L[0].c[i] * k1 + L[1].c[i] * k2, T = L[0].t * k1 + L[1].t * k2;
  p.push(nota('Somando membro a membro:'));
  p.push(mat(`${htmlSoma([{ c: rac(A), s: htmlVar(vars[i]) }])} = ${nInt(T)}`));
  if (A === 0) return p;
  const x = rac(T, A);
  p.push(mat(`${htmlVar(vars[i])} = ${htmlRac(x)}`));
  return p.concat(volta(L, vars, i, x));
}

/* --- isolar uma incógnita: x = (t − c·y)/k, numa fração só --------------- */
function isolada(lin, j, vars) {
  const s = lin.c[j] < 0 ? -1 : 1, k = Math.abs(lin.c[j]);
  const [t, c] = [s * lin.t, -s * lin.c[1 - j]];
  const num = htmlSoma([{ c: rac(t), s: '' }, { c: rac(c), s: htmlVar(vars[1 - j]) }]);
  const fr = (n) => (k === 1 ? n : htmlFrac(n, k));
  /* a mesma expressão com o valor da outra incógnita já no lugar */
  const com = (v) => fr(comValores([t, c], ['', ''], [rac(1), v]).replace(/^(−?)(\d+)·1(?= |$)/, '$1$2'));
  return { k, num, html: fr(num), com };
}

/* A·v = T, depois de juntar os termos; `g` é o que a conta já simplificou.
   Sem A, sobra 0 = T. */
function reduzida(A, T, v, g = 1) {
  return `${htmlSoma([{ c: rac(A / g), s: htmlVar(v) }])} = ${nInt(T / g || 0)}`;
}

/* --- substituição --------------------------------------------------------- */
function porSubstituicao(L, vars) {
  /* isola a incógnita de coeficiente ±1, se houver — é o que o método pede */
  let li = 0, vi = 0, melhor = Infinity;
  for (let i = 0; i < 2; i++) for (let j = 0; j < 2; j++) {
    const custo = Math.abs(L[i].c[j]);
    if (custo && custo < melhor) { melhor = custo; li = i; vi = j; }
  }
  const outra = 1 - li, ov = 1 - vi;
  const iso = isolada(L[li], vi, vars);
  const p = [
    nota(`Isolando ${vars[vi]} na ${ORD[li]} equação:`),
    mat(`${htmlVar(vars[vi])} = ${iso.html}`),
    nota(`Substituindo na ${ORD[outra]} equação:`),
  ];
  /* a expressão entra no lugar da incógnita, na ordem em que a equação está escrita */
  const co = L[outra].c;
  let s = '';
  co.forEach((c, j) => {
    const m = Math.abs(c);
    const corpo = j === ov ? `${m === 1 ? '' : m}${htmlVar(vars[ov])}`
      : iso.k === 1 ? `${m === 1 ? '' : m}(${iso.num})`
        : `${m === 1 ? '' : `${m}·`}${iso.html}`;
    s += s === '' ? (c < 0 ? MENOS : '') + corpo : ` ${c < 0 ? MENOS : '+'} ${corpo}`;
  });
  p.push(mat(`${s} = ${nInt(L[outra].t)}`));

  const cj = L[li].c[vi], cl = L[li].c[ov];
  const A = co[ov] * cj - co[vi] * cl, T = L[outra].t * cj - co[vi] * L[li].t;
  /* tirado o denominador, sobra a mesma conta dividida pelo que já simplificou */
  p.push(mat(reduzida(A, T, vars[ov], mdc(Math.abs(cj), Math.abs(co[vi])) * Math.sign(cj))));
  if (A === 0) return p;
  const xo = rac(T, A);
  p.push(mat(`${htmlVar(vars[ov])} = ${htmlRac(xo)}`));
  const xj = rDiv(rSub(rac(L[li].t), rMul(rac(cl), xo)), rac(cj));
  p.push(nota(`Voltando à expressão de ${vars[vi]}:`));
  p.push(mat(`${htmlVar(vars[vi])} = ${iso.com(xo)} = ${htmlRac(xj)}`));
  const sol = []; sol[ov] = xo; sol[vi] = xj;
  p.push(confere(L, outra, vars, sol));
  return p;
}

/* --- comparação ----------------------------------------------------------- */
function porComparacao(L, vars) {
  const custo = (j) => Math.abs(L[0].c[j]) + Math.abs(L[1].c[j]);
  const j = custo(0) < custo(1) ? 0 : 1, i = 1 - j;
  const um = isolada(L[0], j, vars), dois = isolada(L[1], j, vars);
  /* (e − a·x)/b = (f − c·x)/d  ⟹  (bc − ad)·x = bf − de */
  const A = L[0].c[j] * L[1].c[i] - L[0].c[i] * L[1].c[j];
  const T = L[0].c[j] * L[1].t - L[1].c[j] * L[0].t;
  const p = [
    nota(`Isolando ${vars[j]} nas duas equações:`),
    mat(`${htmlVar(vars[j])} = ${um.html} &nbsp;&nbsp; e &nbsp;&nbsp; ${htmlVar(vars[j])} = ${dois.html}`),
    nota('Igualando as duas expressões:'),
    mat(`${um.html} = ${dois.html}`),
    mat(reduzida(A, T, vars[i], mdc(um.k, dois.k) * (A < 0 ? -1 : 1))),
  ];
  if (A === 0) return p;
  const x = rac(T, A);
  p.push(mat(`${htmlVar(vars[i])} = ${htmlRac(x)}`));
  return p.concat(volta(L, vars, i, x));
}

/* --- Cramer --------------------------------------------------------------- */
function porCramer2(L, r, vars) {
  const [a, b] = L[0].c, e = L[0].t;
  const [c, d] = L[1].c, f = L[1].t;
  const det = (nome, M, valor) => {
    const [[p, q], [s, t]] = M;
    return mat(`${nome} = ${detHtml(M)} = ${htmlRac(rac(p))}·${parR(rac(t))} ${MENOS} ${parR(rac(q))}·${parR(rac(s))} = ${nInt(valor)}`);
  };
  const p = [
    det('D', [[a, b], [c, d]], r.D),
    det(`D<sub>${vars[0]}</sub>`, [[e, b], [f, d]], r.Dx),
    det(`D<sub>${vars[1]}</sub>`, [[a, e], [c, f]], r.Dy),
  ];
  if (r.D !== 0) {
    p.push(mat([r.Dx, r.Dy].map((x, i) =>
      `${htmlVar(vars[i])} = ${htmlFrac(nInt(x), nInt(r.D))} = ${htmlRac(rac(x, r.D))}`).join(E)));
  } else {
    p.push(nota(r.caso === 'spi'
      ? 'D = 0 com todos os determinantes das incógnitas nulos.'
      : 'D = 0 com algum determinante de incógnita não nulo.'));
  }
  return p;
}

/* Sarrus: os três produtos que descem menos os três que sobem. */
function porCramer3(L, vars) {
  const M = L.map((l) => l.c), T = L.map((l) => l.t);
  const troca = (j) => M.map((lin, i) => lin.map((c, k) => (k === j ? T[i] : c)));
  const soma = (ns) => ns.map((n, i) => (i === 0 ? nInt(n) : ` ${n < 0 ? MENOS : '+'} ${Math.abs(n)}`)).join('');
  const passo = (nome, m) => {
    const prod = (s) => [0, 1, 2].map((k) => m[0][k] * m[1][(k + s + 3) % 3] * m[2][(k + 2 * s + 6) % 3]);
    return mat(`${nome} = ${detHtml(m)} = (${soma(prod(1))}) ${MENOS} (${soma(prod(-1))}) = ${nInt(det3(m))}`);
  };
  const D = det3(M), Ds = [0, 1, 2].map((j) => det3(troca(j)));
  const sol = Ds.map((d) => rac(d, D));
  return {
    caso: 'spd', sol,
    passos: [
      nota('Pela regra de Sarrus, os produtos que descem menos os que sobem:'),
      passo('D', M),
      ...[0, 1, 2].map((j) => passo(`D<sub>${vars[j]}</sub>`, troca(j))),
      mat(sol.map((v, i) => `${htmlVar(vars[i])} = ${htmlFrac(nInt(Ds[i]), nInt(D))} = ${htmlRac(v)}`).join(E)),
      mat(`S = {${ternaHtml(sol)}}${selo('spd')}`, true),
    ],
  };
}

/* --- escalonamento (3×3) ---------------------------------------------------
   Só com inteiros: em vez de L₃ + (6/7)·L₂, faz 7·L₃ + 6·L₂. É como se resolve
   no caderno, e a conta não se enche de fração.                              */
function escalona(linhas, vars) {
  const M = linhas.map((l) => linhaDe(l.c, l.t));
  const p = [];
  const L = (i) => `L<sub>${i + 1}</sub>`;
  const vezes = (k) => (k === 1 ? '' : `${k}·`);
  for (let col = 0; col < 2; col++) {
    const piv = [0, 1, 2].findIndex((i) => i >= col && M[i].c[col] !== 0);
    if (piv < 0) continue;
    if (piv !== col) {
      [M[col], M[piv]] = [M[piv], M[col]];
      p.push(nota(`Trocando ${L(col)} com ${L(piv)}, para o pivô não ser zero:`));
      p.push(mat(sistHtml(M, vars)));
    }
    const feitas = [];
    for (let i = col + 1; i < 3; i++) {
      const alvo = M[i].c[col], pv = M[col].c[col];
      if (alvo === 0) continue;
      const g = mdc(Math.abs(alvo), Math.abs(pv));
      const mi = Math.abs(pv) / g, mp = (-mi * alvo) / pv;
      const c = M[i].c.map((x, k) => mi * x + mp * M[col].c[k]);
      const t = mi * M[i].t + mp * M[col].t;
      const div = c.some((x) => x !== 0) ? mdcDe([...c, t]) : 1;
      M[i] = linhaDe(c.map((x) => x / div || 0), t / div || 0);
      const conta = `${vezes(mi)}${L(i)} ${mp < 0 ? MENOS : '+'} ${vezes(Math.abs(mp))}${L(col)}`;
      feitas.push(`${L(i)} ← ${div > 1 ? `(${conta}) ÷ ${div}` : conta}`);
    }
    if (feitas.length) {
      p.push(nota(feitas.join(' &nbsp;·&nbsp; ')));
      p.push(mat(sistHtml(M, vars)));
    }
  }
  return { M, passos: p };
}

function porEscalonamento(linhas, vars) {
  const { M, passos: p } = escalona(linhas, vars);
  const ultima = M[2];
  const T = '<i>t</i>';

  if (ultima.c.every((c) => c === 0)) {
    if (ultima.t !== 0) {
      p.push(nota(`A terceira linha virou 0 = ${nInt(ultima.t)}, que é falso.`));
      p.push(mat(`S = ∅${selo('si')}`, true));
      return { passos: p, caso: 'si', sol: null };
    }
    /* posto 2: uma incógnita livre — z = t e as outras em função de t */
    const [c00, c01, c02] = M[0].c.map((x) => rac(x)), t0 = rac(M[0].t);
    const [, c11, c12] = M[1].c.map((x) => rac(x)), t1 = rac(M[1].t);
    const yA = rDiv(t1, c11), yB = rNeg(rDiv(c12, c11));
    const xA = rDiv(rSub(t0, rMul(c01, yA)), c00);
    const xB = rDiv(rNeg(rSoma(rMul(c01, yB), c02)), c00);
    const emT = (a, b) => htmlSoma([{ c: a, s: '' }, { c: b, s: T }]);
    p.push(nota(linhas.length === 3 && linhas[2].c.some((c) => c !== 0)
      ? 'A terceira linha zerou por inteiro: sobram duas condições para três incógnitas.'
      : 'São duas condições para três incógnitas: uma delas fica livre.'));
    p.push(mat(`Com ${htmlVar(vars[2])} = ${T}: &nbsp; ${htmlVar(vars[1])} = ${emT(yA, yB)}`
             + ` &nbsp;e&nbsp; ${htmlVar(vars[0])} = ${emT(xA, xB)}`));
    p.push(mat(`S = {(${emT(xA, xB)}, ${emT(yA, yB)}, ${T}) ; ${T} ∈ ℝ}${selo('spi')}`, true));
    return { passos: p, caso: 'spi', sol: null };
  }

  /* de baixo para cima, com a conta à vista */
  const sol = [null, null, null];
  p.push(nota('De baixo para cima:'));
  for (let i = 2; i >= 0; i--) {
    const { c, t } = M[i];
    const soma = c.reduce((s, k, j) => (j > i ? rSoma(s, rMul(rac(k), sol[j])) : s), rac(0));
    const conta = `${comValores(c, vars, sol)} = ${nInt(t)}`;
    sol[i] = rDiv(rSub(rac(t), soma), rac(c[i]));
    const valor = `${htmlVar(vars[i])} = ${htmlRac(sol[i])}`;
    p.push(mat(conta === valor ? valor : conta + LOGO + valor));
  }
  p.push(mat(`S = {${ternaHtml(sol)}}${selo('spd')}`, true));
  return { passos: p, caso: 'spd', sol };
}

/* ==========================================================================
   4) NÍVEL INTRODUTÓRIO — os mesmos tipos com números menores, coeficiente
   positivo na frente e uma incógnita fácil de eliminar.
   ========================================================================== */
const solBasica = (nat) => (nat === 'racional'
  ? rac(escolhe([1, 3, 5, 7, 9]) * maisMenos(0.2), 2)
  : rac(inteiro(1, 8) * maisMenos(0.2)));

function sistema2Basico(nat, caso) {
  for (let t = 0; t < 400; t++) {
    if (caso === 'spd') {
      const sol = [solBasica(nat), nat === 'racional' && moeda(0.5) ? solBasica('inteira') : solBasica(nat)];
      const [p, q] = sol.map((s) => s.d);
      const a = p * inteiro(1, 3), c = p * inteiro(1, 3);
      const b = q * inteiro(1, 3) * maisMenos(0.3);
      /* os coeficientes de y já são iguais, opostos ou múltiplos */
      const d = moeda(0.7) ? b * maisMenos(0.6) : q * inteiro(1, 3) * maisMenos(0.5);
      if (det2(a, b, c, d) === 0 || (Math.abs(b) !== Math.abs(d) && Math.min(Math.abs(b), Math.abs(d)) !== q)) continue;
      const e = termoDe([a, b], sol), f = termoDe([c, d], sol);
      if (!rInt(e) || !rInt(f) || Math.abs(e.n) > 40 || Math.abs(f.n) > 40) continue;
      return { linhas: [linhaDe([a, b], e.n), linhaDe([c, d], f.n)], sol, caso };
    }
    const a = inteiro(1, 3), b = inteiro(1, 3) * maisMenos(0.35), e = inteiro(1, 9), k = escolhe([2, 2, 3]);
    if (mdcDe([a, b]) !== 1) continue;
    return {
      linhas: [linhaDe([a, b], e), linhaDe([k * a, k * b], k * e + (caso === 'si' ? naoZero(-6, 6) : 0))],
      sol: null, caso, k,
    };
  }
  return null;
}

function sistema3Basico(nat, caso) {
  for (let t = 0; t < 800; t++) {
    const c1 = () => inteiro(1, 2) * maisMenos(0.35);
    if (caso === 'spd') {
      const sol = [solBasica(nat), solBasica('inteira'), solBasica('inteira')];
      const p = sol[0].d;
      const M = [[p, c1(), c1()], [p * inteiro(1, 2), c1(), c1()], [p * inteiro(1, 3), c1(), c1()]];
      if (Math.abs(det3(M)) > 9 * p || det3(M) === 0) continue;
      const ts = M.map((l) => termoDe(l, sol));
      if (ts.some((x) => !rInt(x) || Math.abs(x.n) > 40)) continue;
      return { linhas: M.map((l, i) => linhaDe(l, ts[i].n)), sol, caso };
    }
    const L1 = [1, c1(), c1()], L2 = [inteiro(1, 2), c1(), c1()];
    if (det2(L1[0], L1[1], L2[0], L2[1]) === 0) continue;
    const t1 = inteiro(1, 9), t2 = inteiro(1, 9);
    const L3 = L1.map((c, i) => c + L2[i]);
    if (L3.every((c) => c === 0)) continue;
    return {
      linhas: [linhaDe(L1, t1), linhaDe(L2, t2), linhaDe(L3, t1 + t2 + (caso === 'si' ? naoZero(-6, 6) : 0))],
      sol: null, caso,
    };
  }
  return null;
}

/* ==========================================================================
   5) TIPOS NOVOS: a arrumar, gráfico, escalonado, 2º grau e discussão
   ========================================================================== */

/* --- 2×2 que precisa ser arrumado antes: parênteses, frações, termos dos
       dois lados. A linha já está pronta; o disfarce é uma conta equivalente. */
function disfarca(lin, basico) {
  const { c, t } = lin;
  const x = VARS2.map(htmlVar);
  const formas = [['lados', 2]];
  if (c.some((k) => Math.abs(k) > 1)) formas.push(['parenteses', 4]);
  const m = mmc(Math.abs(c[0]), Math.abs(c[1])) * (basico || moeda(0.7) ? 1 : 2);
  /* com |a| = |b| = m a fração some e sobraria só uma equação simplificada */
  if (c.some((k) => m > Math.abs(k)) && m <= 12 && rac(t, m).d <= (basico ? 1 : 6)) formas.push(['fracao', 5]);
  const forma = pesado(formas);

  if (forma === 'fracao') {
    const termos = c.map((k, i) => {
      const d = m / Math.abs(k);
      return { sinal: Math.sign(k), corpo: d === 1 ? x[i] : htmlFrac(x[i], d) };
    });
    const esq = `${termos[0].sinal < 0 ? MENOS : ''}${termos[0].corpo} ${termos[1].sinal < 0 ? MENOS : '+'} ${termos[1].corpo}`;
    return { forma, html: `${esq} = ${htmlRac(rac(t, m))}`, como: `multiplicando por ${m}` };
  }
  if (forma === 'parenteses') {
    const i = pesado(c.map((k, j) => [j, Math.abs(k) > 1 ? 1 : 0]));
    const p = naoZero(basico ? -4 : -7, basico ? 4 : 7);
    const m2 = Math.abs(c[i]);
    const grupo = `${m2}(${x[i]} ${p < 0 ? MENOS : '+'} ${Math.abs(p)})`;
    const solto = `${Math.abs(c[1 - i]) === 1 ? '' : Math.abs(c[1 - i])}${x[1 - i]}`;
    const partes = i === 0 ? [grupo, solto] : [solto, grupo];
    return {
      forma, como: 'aplicando a distributiva',
      html: `${c[0] < 0 ? MENOS : ''}${partes[0]} ${c[1] < 0 ? MENOS : '+'} ${partes[1]} = ${nInt(t + c[i] * p)}`,
    };
  }
  return {
    forma, como: `passando o termo em ${VARS2[1]} para o primeiro membro`,
    html: `${htmlSoma([{ c: rac(c[0]), s: x[0] }])} = ${htmlSoma([{ c: rac(t), s: '' }, { c: rac(-c[1]), s: x[1] }])}`,
  };
}

function qArrumar(nat, caso, cfg) {
  for (let t = 0; t < 60; t++) {
    const s = (cfg.basico ? sistema2Basico : sistema2)(nat, caso);
    if (!s) continue;
    const ds = s.linhas.map((l) => disfarca(l, cfg.basico));
    if (ds.every((d) => d.forma === 'lados')) continue;
    const r = resolve2(s.linhas);
    const passos = [
      nota(ds[0].como === ds[1].como
        ? `Arrumando as duas equações, ${ds[0].como}:`
        : `Arrumando: na 1ª equação, ${ds[0].como}; na 2ª, ${ds[1].como}.`),
      mat(sistHtml(s.linhas, VARS2)),
      ...metodoPassos2(s.linhas, r, cfg.metodo, VARS2),
      ...conclui2(s.linhas, r, VARS2, cfg),
    ];
    return questao('s2r', r.caso, chaveHtml(ds.map((d) => d.html)), passos, { graf: { linhas: s.linhas, sol: r.sol } });
  }
  return null;
}

/* --- resolver no gráfico: retas com pontos inteiros dentro da malha ------- */
const LADO_MALHA = 6;
function pontosInteiros({ c: [a, b], t }) {
  const ps = [];
  for (let x = -LADO_MALHA; x <= LADO_MALHA; x++) {
    const y = (t - a * x) / b;
    if (Number.isInteger(y) && Math.abs(y) <= LADO_MALHA) ps.push([x, y || 0]);
  }
  return ps;
}

function qGrafico(nat, caso, cfg) {
  const max = cfg.basico ? 1 : 3;
  for (let t = 0; t < 600; t++) {
    const linha = () => [inteiro(1, max), inteiro(1, cfg.basico ? 1 : 2) * maisMenos(0.5)];
    const c1 = linha(), c2 = cfg.basico ? [inteiro(1, 2), maisMenos(0.5)] : linha();
    if (mdcDe(c1) !== 1 || mdcDe(c2) !== 1) continue;
    const x0 = inteiro(-4, 4), y0 = inteiro(-4, 4);
    let L;
    if (caso === 'spd') {
      if (det2(...c1, ...c2) === 0) continue;
      L = [linhaDe(c1, c1[0] * x0 + c1[1] * y0), linhaDe(c2, c2[0] * x0 + c2[1] * y0)];
    } else {
      const k = escolhe([2, 2, 3]), e = c1[0] * x0 + c1[1] * y0;
      const f = k * (e + (caso === 'si' ? inteiro(2, 5) * maisMenos(0.5) : 0));
      L = [linhaDe(c1, e), linhaDe(c1.map((c) => k * c), f)];
    }
    const pts = L.map(pontosInteiros);
    if (pts.some((p) => p.length < 3)) continue;

    /* dois pontos por reta: o do eixo y, se for inteiro, e outro bem afastado */
    const dois = pts.map((p) => {
      const a = p.find(([x]) => x === 0) ?? p[0];
      const b = p.reduce((m, q) => (Math.abs(q[0] - a[0]) > Math.abs(m[0] - a[0]) && Math.abs(q[0]) < LADO_MALHA ? q : m), p[1] === a ? p[0] : p[1]);
      return a[0] <= b[0] ? [a, b] : [b, a];
    });
    const par = ([x, y]) => `(${nInt(x)}, ${nInt(y)})`;
    const r = resolve2(L);
    const passos = [
      ...dois.map(([a, b], i) => nota(`A ${ORD[i]} reta passa por ${par(a)} e ${par(b)}.`)),
      nota(LEITURA[r.caso]),
      ...conclui2(L, r, VARS2, {}).filter((p) => p.tipo === 'mat'),
    ];
    return questao('graf', r.caso,
      `${sistHtml(L, VARS2)}<span class="pergunta">Resolva graficamente.</span>${malhaSvg()}`,
      passos, { graf: { linhas: L, sol: r.sol, malha: true } });
  }
  return null;
}

/* --- 3×3 já escalonado, ou com só duas equações (SPI) --------------------- */
function qEscalonado(nat, caso, cfg) {
  const max = cfg.basico ? 2 : 4;
  for (let t = 0; t < 600; t++) {
    const k = () => inteiro(1, max) * maisMenos(0.4);
    if (caso === 'spi') {
      const M = [linhaDe([1, k(), k()], inteiro(-9, 9)), linhaDe([0, cfg.basico ? 1 : inteiro(1, 3), k()], inteiro(-9, 9))];
      const res = porEscalonamento([...M, linhaDe([0, 0, 0], 0)], VARS3);
      return questao('s3e', 'spi', sistHtml(M, VARS3), res.passos);
    }
    const sol = [0, 1, 2].map(() => (cfg.basico ? solBasica(nat) : sorteiaSol(nat)));
    const coef = (i) => sol[i].d * k();
    const M = [[Math.abs(coef(0)), coef(1), coef(2)], [0, Math.abs(coef(1)), coef(2)], [0, 0, Math.abs(coef(2))]];
    if (M.flat().some((c) => Math.abs(c) > 9)) continue;
    const ts = M.map((l) => termoDe(l, sol));
    if (ts.some((x) => !rInt(x) || Math.abs(x.n) > (cfg.basico ? 30 : 60))) continue;
    const L = M.map((l, i) => linhaDe(l, ts[i].n));
    return questao('s3e', 'spd', sistHtml(L, VARS3), porEscalonamento(L, VARS3).passos);
  }
  return null;
}

/* --- uma equação do 1º grau e outra do 2º ----------------------------------
   Da linear sai y = mx + n; a outra vira uma equação do 2º grau em x, com as
   raízes r₁ e r₂ escolhidas de antemão.                                      */
function qSegundoGrau(nat, caso, cfg) {
  const [x, y] = VARS2.map(htmlVar);
  const q2 = (v) => `${v}<sup>2</sup>`;
  const formas = cfg.basico ? [['produto', 4], ['diferenca', 2]]
    : [['produto', 4], ['quadrados', 4], ['parabola', 3], ['diferenca', 2]];

  for (let t = 0; t < 2000; t++) {
    const forma = pesado(formas);
    const r1 = cfg.basico ? inteiro(1, 9) : naoZero(-7, 8), r2 = cfg.basico ? inteiro(1, 9) : naoZero(-7, 8);
    if (r1 === r2) continue;

    /* x² − y² = K com x ± y = S: fatorando, vira um sistema linear */
    if (forma === 'diferenca') {
      const [a, b] = [r1, r2], s = moeda(0.5) ? 1 : -1;
      const S = a + s * b, D = a - s * b;
      if (S === 0 || D === 0 || Math.abs(S * D) > 80 || Math.abs(S) === 1) continue;
      const lin = `${x} ${s > 0 ? '+' : MENOS} ${y} = ${nInt(S)}`;
      const par = `${x} ${s > 0 ? MENOS : '+'} ${y}`;
      return questao('nl', null, chaveHtml([`${q2(x)} ${MENOS} ${q2(y)} = ${nInt(S * D)}`, lin]), [
        nota('Fatorando a diferença de quadrados:'),
        mat(`(${x} + ${y})(${x} ${MENOS} ${y}) = ${nInt(S * D)}`),
        nota(`Como ${lin}, o outro fator é ${nInt(S * D)} ÷ ${S < 0 ? `(${nInt(S)})` : S}:`),
        mat(chaveHtml([lin, `${par} = ${nInt(D)}`])),
        nota('Somando membro a membro:'),
        mat(`2${x} = ${nInt(S + D)}${LOGO}${x} = ${nInt(a)}${LOGO}${y} = ${nInt(b)}`),
        mat(`S = {(${nInt(a)}, ${nInt(b)})}`, true),
      ]);
    }

    const m = forma === 'produto' && !cfg.basico ? escolhe([-1, -1, 1, -2, 2]) : escolhe([-1, -1, 1]);
    let n, segunda, a, b, c;
    if (forma === 'parabola') {
      n = inteiro(-6, 6);
      const B = m - (r1 + r2), C = n + r1 * r2;
      if (Math.abs(B) > 9 || Math.abs(C) > 20) continue;
      segunda = `${y} = ${htmlSoma([{ c: rac(1), s: q2(x) }, { c: rac(B), s: x }, { c: rac(C), s: '' }])}`;
      [a, b, c] = [1, B - m, C - n];
    } else {
      n = -m * (r1 + r2);
      const K = forma === 'produto' ? -m * r1 * r2 : n * n - 2 * r1 * r2;
      if (n === 0 || Math.abs(n) > 16 || Math.abs(K) > (forma === 'produto' ? 60 : 130)) continue;
      segunda = forma === 'produto' ? `${x}${y} = ${nInt(K)}` : `${q2(x)} + ${q2(y)} = ${K}`;
      [a, b, c] = forma === 'produto' ? [m, n, -K] : [2, 2 * m * n, n * n - K];
    }
    const g = mdcDe([a, b, c]) * (a < 0 ? -1 : 1);
    const ms = m === 1 || m === -1 ? '' : Math.abs(m);
    const linear = forma === 'parabola' ? null
      : m < 0 ? `${ms}${x} + ${y} = ${nInt(n)}` : `${ms}${x} ${MENOS} ${y} = ${nInt(-n)}`;
    const expr = htmlSoma([{ c: rac(m), s: x }, { c: rac(n), s: '' }]);
    const posta = forma === 'produto' ? `${x}(${expr}) = ${nInt(c * -1)}`
      : forma === 'quadrados' ? `${q2(x)} + (${expr})<sup>2</sup> = ${n * n - c}`
        : `${segunda.replace(`${y} = `, '')} = ${expr}`;
    const pares = [r1, r2].sort((p, q) => p - q).map((v) => [v, m * v + n]);
    return questao('nl', null,
      chaveHtml(forma === 'parabola' ? [segunda, `${y} = ${expr}`] : [linear, segunda]), [
        nota(forma === 'parabola' ? 'Igualando as duas expressões de y:' : 'Isolando y na equação do 1º grau e substituindo na outra:'),
        ...(forma === 'parabola' ? [] : [mat(`${y} = ${expr}`)]),
        mat(posta),
        ...passosQuad(a / g, b / g, c / g, 'x'),
        nota(`Para cada ${x}, o ${y} sai da equação do 1º grau:`),
        mat(pares.map(([p, q]) => `${x} = ${nInt(p)}${LOGO}${y} = ${nInt(q)}`).join(' &nbsp;&nbsp;e&nbsp;&nbsp; ')),
        mat(`S = {${pares.map(([p, q]) => `(${nInt(p)}, ${nInt(q)})`).join(', ')}}`, true),
      ]);
  }
  return null;
}

/* --- discutir em função de m ----------------------------------------------- */
function qDiscutir(nat, caso, cfg) {
  const M = '<i>m</i>';
  const PEDE = '<span class="pergunta">Discuta o sistema em função de <i>m</i>.</span>';
  const noCaso = (m0, L, c) => [
    nota(`Em ${M} = ${nInt(m0)} o sistema fica:`),
    mat(sistHtml(L, VARS2)),
    nota(c === 'spi' ? 'As duas equações são proporcionais por inteiro: infinitas soluções.'
      : 'Os coeficientes são proporcionais, mas os termos independentes não: impossível.'),
  ];
  const linhaResp = (partes) => mat(partes.map(([q, c]) => `<span class="ramo">${q}${selo(c)}</span>`).join(''), true);

  /* um m só: o determinante é do 1º grau */
  if (cfg.basico || moeda(0.5)) {
    const c = moeda(0.5) ? 'spi' : 'si';
    for (let t = 0; t < 60; t++) {
      const s = comParametro('inteira', c);
      if (!s || (cfg.basico && (Math.abs(s.m0.n) > 9 || s.linhas.some((l) => Math.abs(l.t) > 20)))) continue;
      const m0 = s.m0.n;
      return questao('disc', null, sistParamHtml(s.linhas, [s.slot], VARS2) + PEDE, [
        mat(`D = ${htmlSoma([{ c: rac(s.P), s: M }, { c: rac(s.Q), s: '' }])}`),
        nota(`D = 0 só quando ${M} = ${nInt(m0)}. Para qualquer outro valor, D ≠ 0 e a solução é única.`),
        ...noCaso(m0, s.kc, c),
        linhaResp([[`${M} ≠ ${nInt(m0)}`, 'spd'], [`${M} = ${nInt(m0)}`, c]]),
      ]);
    }
    return null;
  }

  /* m na diagonal: D = m² − k², com dois valores críticos */
  for (let t = 0; t < 400; t++) {
    const k = inteiro(1, 5);
    const a = escolhe([1, 2, 3, 4, 9, 16, 25].filter((d) => (k * k) % d === 0)) * maisMenos(0.25);
    const b = (k * k) / a;
    /* em m = k a 2ª linha é k/a vezes a 1ª; em m = −k, −k/a vezes */
    const lam = rac(k, a);
    const s = naoZero(-4, 4), e = lam.d * s, qual = escolhe(['mais', 'menos', 'nenhum']);
    const f = qual === 'mais' ? lam.n * s : qual === 'menos' ? -lam.n * s : naoZero(-9, 9);
    if (Math.abs(e) > 30 || Math.abs(f) > 30) continue;
    const em = (m0) => [linhaDe([m0, a], e), linhaDe([b, m0], f)];
    const [cMais, cMenos] = [resolve2(em(k)).caso, resolve2(em(-k)).caso];
    return questao('disc', null, sistParamHtml(em(0), [0, 3], VARS2) + PEDE, [
      mat(`D = ${M}<sup>2</sup> ${MENOS} ${k * k}`),
      nota(`D = 0 quando ${M} = ${k} ou ${M} = ${nInt(-k)}. Fora desses dois valores, D ≠ 0 e a solução é única.`),
      ...noCaso(k, em(k), cMais),
      ...noCaso(-k, em(-k), cMenos),
      linhaResp([[`${M} ≠ ${k} e ${M} ≠ ${nInt(-k)}`, 'spd'], [`${M} = ${k}`, cMais], [`${M} = ${nInt(-k)}`, cMenos]]),
    ]);
  }
  return null;
}

/* ==========================================================================
   6) MAIS PROBLEMAS — ficam em listas separadas dos primeiros seis moldes,
   porque acrescentar um molde lá mudaria o sorteio das listas antigas.
   ========================================================================== */
const MOLDES_CLASSICOS = [
  function sitio() {
    const x = inteiro(4, 25), y = inteiro(3, 20);
    return {
      texto: `Num sítio há galinhas e coelhos. Contando todos, são <b>${x + y}</b> cabeças e <b>${2 * x + 4 * y}</b> pés. `
           + 'Quantos animais há de cada espécie?',
      linhas: [linhaDe([1, 1], x + y), linhaDe([2, 4], 2 * x + 4 * y)],
      define: 'x = galinhas, y = coelhos', conclui: `${x} galinhas e ${y} coelhos.`,
    };
  },
  function numeros() {
    const y = inteiro(3, 30), x = y + inteiro(2, 25), k = escolhe([2, 3]);
    return {
      texto: `A soma de dois números é <b>${x + y}</b>. O ${k === 2 ? 'dobro' : 'triplo'} do maior, menos o menor, `
           + `dá <b>${k * x - y}</b>. Quais são os números?`,
      linhas: [linhaDe([1, 1], x + y), linhaDe([k, -1], k * x - y)],
      define: 'x = maior, y = menor', conclui: `Os números são ${x} e ${y}.`,
    };
  },
  function algarismos() {
    const x = inteiro(1, 8), y = inteiro(x + 1, 9);
    return {
      texto: `Um número tem dois algarismos, que somam <b>${x + y}</b>. Invertendo a ordem deles, o número aumenta `
           + `<b>${9 * (y - x)}</b> unidades. Que número é esse?`,
      antes: `(10${htmlVar('y')} + ${htmlVar('x')}) ${MENOS} (10${htmlVar('x')} + ${htmlVar('y')}) = ${9 * (y - x)}`,
      porque: 'Invertido, o número vale 10y + x. A diferença entre os dois, dividida por 9, dá a 2ª equação:',
      linhas: [linhaDe([1, 1], x + y), linhaDe([-1, 1], y - x)],
      define: 'x = algarismo das dezenas, y = algarismo das unidades', conclui: `O número é ${10 * x + y}.`,
    };
  },
  function correnteza() {
    const y = inteiro(2, 6), x = y + inteiro(6, 18), t1 = inteiro(2, 4), t2 = inteiro(2, 5);
    return {
      texto: `A favor da correnteza, um barco percorre ${(x + y) * t1} km em ${t1} horas. Contra ela, percorre `
           + `${(x - y) * t2} km em ${t2} horas. Qual é a velocidade do barco em água parada, e qual é a da correnteza?`,
      porque: 'Dividindo cada distância pelo tempo, a favor as velocidades se somam e contra se subtraem:',
      linhas: [linhaDe([1, 1], x + y), linhaDe([1, -1], x - y)],
      define: 'x = velocidade do barco, y = velocidade da correnteza (em km/h)',
      conclui: `Barco a ${x} km/h e correnteza a ${y} km/h.`,
    };
  },
  function mistura() {
    const p = 5 * inteiro(4, 8), q = p + 5 * inteiro(2, 5), x = inteiro(2, 15), y = inteiro(2, 15);
    const total = p * x + q * y;
    if (total % (x + y) !== 0) return null;
    return {
      texto: `Uma loja mistura café de R$&nbsp;${p},00 o quilo com café de R$&nbsp;${q},00 o quilo e obtém `
           + `<b>${x + y} kg</b> de uma mistura que vale R$&nbsp;${total / (x + y)},00 o quilo. Quantos quilos de cada café foram usados?`,
      porque: `A mistura toda vale ${x + y} · ${total / (x + y)} = ${total} reais:`,
      linhas: [linhaDe([1, 1], x + y), linhaDe([p, q], total)],
      define: `x = quilos do café de R$ ${p}, y = quilos do café de R$ ${q}`, conclui: `${x} kg do mais barato e ${y} kg do mais caro.`,
    };
  },
  function tarifa() {
    const x = inteiro(4, 12), y = inteiro(2, 5), a = inteiro(4, 10), b = a + inteiro(3, 9);
    return {
      texto: `Uma corrida de aplicativo tem um valor fixo mais um valor por quilômetro. Uma corrida de ${a} km custou `
           + `R$&nbsp;${x + a * y},00 e uma de ${b} km, R$&nbsp;${x + b * y},00. Qual é o valor fixo e quanto se paga por quilômetro?`,
      linhas: [linhaDe([1, a], x + a * y), linhaDe([1, b], x + b * y)],
      define: 'x = valor fixo, y = valor por quilômetro (em reais)', conclui: `R$ ${x},00 fixos e R$ ${y},00 por quilômetro.`,
    };
  },
  function bancos() {
    const k = inteiro(3, 5), y = inteiro(8, 20), sobra = inteiro(2, y - 3), x = k * y + sobra;
    return {
      texto: `Num auditório, se cada banco receber ${k} pessoas, <b>${sobra}</b> ficam em pé. Se cada banco receber ${k + 1}, `
           + `sobram <b>${y - sobra}</b> lugares. Quantas pessoas e quantos bancos há no auditório?`,
      linhas: [linhaDe([1, -k], sobra), linhaDe([1, -(k + 1)], sobra - y)],
      define: 'x = pessoas, y = bancos', conclui: `${x} pessoas e ${y} bancos.`,
    };
  },
];

const MOLDES_TRES = [
  function lanchonete() {
    const v = [inteiro(4, 9), inteiro(8, 18), inteiro(5, 12)];
    const M = [0, 1, 2].map(() => [inteiro(1, 3), inteiro(1, 3), inteiro(1, 3)]);
    if (det3(M) === 0) return null;
    const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
    const pedido = ([a, b, c]) => `${plural(a, 'suco', 'sucos')}, ${plural(b, 'sanduíche', 'sanduíches')} e ${plural(c, 'fatia de torta', 'fatias de torta')}`;
    const ts = M.map((l) => l.reduce((s, k, i) => s + k * v[i], 0));
    return {
      texto: `Numa lanchonete, três mesas pediram: ${pedido(M[0])}, por R$&nbsp;${ts[0]},00; ${pedido(M[1])}, por `
           + `R$&nbsp;${ts[1]},00; e ${pedido(M[2])}, por R$&nbsp;${ts[2]},00. Quanto custa cada item?`,
      linhas: M.map((l, i) => linhaDe(l, ts[i])), sol: v,
      define: 'x = suco, y = sanduíche, z = fatia de torta (em reais)',
      conclui: `Suco R$ ${v[0]},00, sanduíche R$ ${v[1]},00 e torta R$ ${v[2]},00.`,
    };
  },
  function notas() {
    const z = inteiro(2, 9), y = 2 * z, x = inteiro(3, 20);
    return {
      texto: `Um caixa tem <b>${x + y + z}</b> notas, de R$&nbsp;5, R$&nbsp;10 e R$&nbsp;20, num total de R$&nbsp;${5 * x + 10 * y + 20 * z},00. `
           + 'As de R$&nbsp;10 são o dobro das de R$&nbsp;20. Quantas notas há de cada valor?',
      linhas: [linhaDe([1, 1, 1], x + y + z), linhaDe([5, 10, 20], 5 * x + 10 * y + 20 * z), linhaDe([0, 1, -2], 0)], sol: [x, y, z],
      define: 'x = notas de R$ 5, y = notas de R$ 10, z = notas de R$ 20', conclui: `${x} de R$ 5, ${y} de R$ 10 e ${z} de R$ 20.`,
    };
  },
  function balanca() {
    const [x, y, z] = [inteiro(3, 20), inteiro(3, 20), inteiro(3, 20)];
    return {
      texto: 'Três caixas foram pesadas de duas em duas. A primeira com a segunda deu '
           + `<b>${x + y} kg</b>; a segunda com a terceira, <b>${y + z} kg</b>; a primeira com a terceira, <b>${x + z} kg</b>. Quanto pesa cada caixa?`,
      linhas: [linhaDe([1, 1, 0], x + y), linhaDe([0, 1, 1], y + z), linhaDe([1, 0, 1], x + z)], sol: [x, y, z],
      define: 'x, y e z = massas da 1ª, da 2ª e da 3ª caixa (em kg)', conclui: `${x} kg, ${y} kg e ${z} kg.`,
    };
  },
  function irmaos() {
    const z = inteiro(4, 12), a = inteiro(2, 6), b = inteiro(2, 6), y = z + a, x = y + b;
    return {
      texto: `As idades de três irmãos somam <b>${x + y + z}</b> anos. O mais velho tem ${b} anos a mais que o do meio, `
           + `e o do meio tem ${a} anos a mais que o caçula. Qual é a idade de cada um?`,
      linhas: [linhaDe([1, 1, 1], x + y + z), linhaDe([1, -1, 0], b), linhaDe([0, 1, -1], a)], sol: [x, y, z],
      define: 'x = mais velho, y = do meio, z = caçula', conclui: `${x}, ${y} e ${z} anos.`,
    };
  },
];

function monta(moldes) {
  for (let t = 0; t < 80; t++) {
    const m = escolhe(moldes)();
    if (m) return m;
  }
  return null;
}

const abreProblema = (m, vars) => [
  nota(`Sejam ${m.define}.${m.porque ? ` ${m.porque}` : ''}`),
  ...(m.antes ? [mat(m.antes)] : []),
  mat(sistHtml(m.linhas, vars)),
];
const respostaProblema = (sol, m) => mat(`S = {${ternaHtml(sol)}}<span class="pergunta">${m.conclui}</span>`, true);

function qClassico(nat, caso, cfg) {
  const m = monta(MOLDES_CLASSICOS);
  if (!m) return null;
  const r = resolve2(m.linhas);
  return questao('probc', 'spd', `<span class="prob">${m.texto}</span>`,
    [...abreProblema(m, VARS2), ...metodoPassos2(m.linhas, r, cfg.metodo, VARS2), respostaProblema(r.sol, m)]);
}

function qTres(nat, caso, cfg) {
  const m = monta(MOLDES_TRES);
  if (!m) return null;
  const res = cfg.metodo === 'cramer' ? porCramer3(m.linhas, VARS3) : porEscalonamento(m.linhas, VARS3);
  return questao('prob3', 'spd', `<span class="prob">${m.texto}</span>`,
    [...abreProblema(m, VARS3), ...res.passos.filter((p) => !p.final), respostaProblema(res.sol, m)]);
}

/* ==========================================================================
   7) O DESENHO DAS RETAS
   Dois usos: a malha de −6 a 6, em que o aluno resolve e o gabarito responde,
   e o esboço sem malha ao lado do gabarito comentado. SVG em texto, sem DOM.
   ========================================================================== */
const TAM = 150, MEIO = TAM / 2;
const COR = ['#2a4f4f', '#c2410c'];
const n1 = (x) => Number(x.toFixed(1));

/* Trecho da reta ax + by = t dentro do quadrado de meio-lado R. */
function recorta([a, b], t, R) {
  const ps = [];
  if (b !== 0) for (const x of [-R, R]) ps.push([x, (t - a * x) / b]);
  if (a !== 0) for (const y of [-R, R]) ps.push([(t - b * y) / a, y]);
  const dentro = ps.filter(([x, y]) => Math.abs(x) <= R + 1e-9 && Math.abs(y) <= R + 1e-9)
    .sort((p, q) => p[0] - q[0] || p[1] - q[1]);
  return dentro.length < 2 ? null : [dentro[0], dentro[dentro.length - 1]];
}

function desenha(R, { malha, linhas = [], sol = null, legenda }) {
  const u = (MEIO - 9) / R;
  const X = (x) => n1(MEIO + x * u), Y = (y) => n1(MEIO - y * u);
  const seg = (a, b, attrs) => `<line x1="${X(a[0])}" y1="${Y(a[1])}" x2="${X(b[0])}" y2="${Y(b[1])}" ${attrs}/>`;
  const txt = (x, y, s, attrs = '') => `<text x="${n1(x)}" y="${n1(y)}" ${attrs}>${s}</text>`;
  let s = '';
  if (malha) {
    for (let i = -R; i <= R; i++) {
      s += seg([i, -R], [i, R], 'stroke="#cfcabd" stroke-width=".5"') + seg([-R, i], [R, i], 'stroke="#cfcabd" stroke-width=".5"');
      if (i !== 0 && i % 2 === 0) {
        s += txt(X(i), Y(0) + 7.5, nInt(i), 'text-anchor="middle"') + txt(X(0) - 2.5, Y(i) + 2.3, nInt(i), 'text-anchor="end"');
      }
    }
  }
  const fim = MEIO - 1;
  s += `<path d="M${n1(MEIO - fim)} ${MEIO}H${n1(MEIO + fim)}M${MEIO} ${n1(MEIO + fim)}V${n1(MEIO - fim)}" stroke="#555" stroke-width=".9" fill="none"/>`
     + `<path d="M${TAM - 1} ${MEIO}l-5 -2.4v4.8zM${MEIO} 1l-2.4 5h4.8z" fill="#555"/>`
     + txt(TAM - 3, MEIO - 5, 'x', 'text-anchor="end" font-style="italic"') + txt(MEIO + 5, 7, 'y', 'font-style="italic"');
  linhas.forEach((l, i) => {
    const r = recorta(l.c, l.t, R);
    /* a segunda vai tracejada: separa as duas também em preto e branco */
    if (r) s += seg(r[0], r[1], `stroke="${COR[i]}" stroke-width="${i ? 1.5 : 1.7}"${i ? ' stroke-dasharray="5 2.6"' : ''} stroke-linecap="round"`);
  });
  if (sol) {
    const [x, y] = sol.map(rVal);
    if (!malha) {
      const guia = 'stroke="#888" stroke-width=".6" stroke-dasharray="1.6 1.8"';
      if (y !== 0) s += seg([x, y], [x, 0], guia);
      if (x !== 0) s += seg([x, y], [0, y], guia);
      if (x !== 0) s += txt(X(x), Y(0) + (y >= 0 ? 8.5 : -3.5), txtRac(sol[0]), 'text-anchor="middle"');
      if (y !== 0) s += txt(X(0) + (x >= 0 ? -3 : 3), Y(y) + 2.6, txtRac(sol[1]), `text-anchor="${x >= 0 ? 'end' : 'start'}"`);
    }
    s += `<circle cx="${X(x)}" cy="${Y(y)}" r="2.4" fill="#1a1a1a"/>`;
  }
  return `<svg class="plano${malha ? ' malha' : ''}" viewBox="0 0 ${TAM} ${TAM}" role="img" aria-label="${legenda}" font-size="7" fill="#444">${s}</svg>`;
}

const malhaSvg = () => desenha(LADO_MALHA, { malha: true, legenda: 'Plano cartesiano em branco, de −6 a 6' });

const LEGENDA = { spd: 'Duas retas concorrentes', spi: 'Duas retas coincidentes', si: 'Duas retas paralelas' };

/* O desenho do gabarito de uma questão com `graf`. */
export function graficoDe({ linhas, sol, malha }) {
  const { caso } = resolve2(linhas);
  if (malha) return desenha(LADO_MALHA, { malha: true, linhas, sol, legenda: LEGENDA[caso] });
  if (sol) return desenha(Math.max(2, ...sol.map((r) => Math.abs(rVal(r)))) * 1.35, { linhas, sol, legenda: LEGENDA[caso] });

  /* paralelas: a janela cabe as duas; se estiverem coladas demais para se ver,
     a segunda é afastada — é um esboço, e o que importa é não se tocarem */
  const dist = (l) => l.t / Math.hypot(...l.c) * Math.sign(l.c[0]);
  const R = Math.max(2, ...linhas.map((l) => Math.abs(dist(l)))) * 1.6;
  const [d1, d2] = linhas.map(dist);
  const vao = R * 0.22;
  if (caso === 'si' && Math.abs(d2 - d1) < vao) {
    const l = linhas[1];
    const d = d1 + vao * Math.sign(d2 - d1);
    return desenha(R, { linhas: [linhas[0], { c: l.c, t: d * Math.hypot(...l.c) * Math.sign(l.c[0]) }], legenda: LEGENDA.si });
  }
  return desenha(R, { linhas, legenda: LEGENDA[caso] });
}

/* ==========================================================================
   8) AS QUESTÕES E O CATÁLOGO
   ========================================================================== */
function metodoPassos2(L, r, metodo, vars) {
  if (metodo === 'cramer') return porCramer2(L, r, vars);
  if (metodo === 'substituicao') return porSubstituicao(L, vars);
  if (metodo === 'comparacao') return porComparacao(L, vars);
  return porAdicao(L, vars);
}

/* O passo marcado como final é também a resposta curta do gabarito compacto:
   uma fonte só, sem repetir a montagem da string. */
function questao(fam, caso, html, passos, extra = {}) {
  const limpos = semRepetir(passos, html);
  return { fam, caso, html, passos: limpos, resposta: limpos.find((p) => p.final).html, ...extra };
}

function q2x2(nat, caso, cfg) {
  const s = (cfg.basico ? sistema2Basico : sistema2)(nat, caso);
  if (!s) return null;
  const r = resolve2(s.linhas);
  return questao('s2', r.caso, sistHtml(s.linhas, VARS2),
    [...metodoPassos2(s.linhas, r, cfg.metodo, VARS2), ...conclui2(s.linhas, r, VARS2, cfg)],
    { graf: { linhas: s.linhas, sol: r.sol } });
}

function q3x3(nat, caso, cfg) {
  const s = (cfg.basico ? sistema3Basico : sistema3)(nat, caso);
  if (!s) return null;
  if (cfg.metodo === 'cramer' && caso === 'spd') {
    return questao('s3', 'spd', sistHtml(s.linhas, VARS3), porCramer3(s.linhas, VARS3).passos);
  }
  const res = porEscalonamento(s.linhas, VARS3);
  if (cfg.metodo === 'cramer') {
    res.passos.unshift(nota('Com D = 0, Cramer não separa SPI de SI — aqui o caminho é o escalonamento.'));
  }
  return questao('s3', res.caso, sistHtml(s.linhas, VARS3), res.passos);
}

const PERGUNTA = {
  spd: 'Determine os valores de <i>m</i> para que o sistema seja possível e determinado.',
  spi: 'Determine <i>m</i> para que o sistema tenha infinitas soluções.',
  si:  'Determine <i>m</i> para que o sistema seja impossível.',
};

/* O sistema com o parâmetro no lugar de um ou mais coeficientes. */
function sistParamHtml(linhas, slots, vars) {
  return chaveHtml(linhas.map((l, i) => {
    const termos = l.c.map((c, j) => (slots.includes(i * 2 + j)
      ? { c: rac(1), s: `<i>m</i>${htmlVar(vars[j])}` }
      : { c: rac(c), s: htmlVar(vars[j]) }));
    return `${htmlSoma(termos)} = ${htmlRac(rac(l.t))}`;
  }));
}

function qParam(nat, caso, cfg) {
  let s = comParametro(nat, caso);
  /* no introdutório, m pequeno e inteiro */
  for (let t = 0; cfg.basico && t < 80 && s && (!rInt(s.m0) || Math.abs(s.m0.n) > 6 || s.linhas.some((l) => Math.abs(l.t) > 15)); t++) {
    s = comParametro('inteira', caso);
  }
  if (!s) return null;
  const p = [
    nota('O determinante é do 1º grau em <i>m</i>:'),
    mat(`D = ${htmlSoma([{ c: rac(s.P), s: '<i>m</i>' }, { c: rac(s.Q), s: '' }])}`),
    mat(`D = 0 &nbsp;⇔&nbsp; <i>m</i> = ${htmlRac(s.m0)}`),
  ];
  if (caso === 'spd') {
    p.push(nota('Fora desse valor o determinante não zera, e o sistema tem solução única.'));
    p.push(mat(`<i>m</i> ≠ ${htmlRac(s.m0)}${selo('spd')}`, true));
  } else {
    p.push(nota(`Em <i>m</i> = ${htmlRac(s.m0)} o sistema fica:`));
    p.push(mat(sistHtml(s.kc, VARS2)));
    p.push(nota(caso === 'spi'
      ? 'A segunda equação é a primeira multiplicada por uma constante — as duas dizem a mesma coisa.'
      : 'Coeficientes proporcionais, mas os termos independentes não acompanham a proporção.'));
    p.push(mat(`<i>m</i> = ${htmlRac(s.m0)}${selo(caso)}`, true));
  }
  return questao('param', caso,
    `${sistParamHtml(s.linhas, [s.slot], VARS2)}<span class="pergunta">${PERGUNTA[caso]}</span>`, p);
}

function qProb(nat, caso, cfg) {
  const m = problema();
  if (!m) return null;
  const r = resolve2(m.linhas);
  if (r.caso !== 'spd') return null;
  return questao('prob', 'spd', `<span class="prob">${m.texto}</span>`,
    [...abreProblema(m, VARS2), ...metodoPassos2(m.linhas, r, cfg.metodo, VARS2), respostaProblema(r.sol, m)]);
}

/* `casos: null` é o tipo que não se filtra por classificação: ou ela é a
   própria pergunta, ou não se aplica. */
const TODOS = ['spd', 'spi', 'si'], AS_DUAS = ['inteira', 'racional'];
export const FAMILIAS = {
  s2:    { nome: 'sistema 2×2',                nats: AS_DUAS,     casos: TODOS, gerar: q2x2 },
  s2r:   { nome: 'sistema 2×2 a arrumar',      nats: AS_DUAS,     casos: TODOS, gerar: qArrumar },
  graf:  { nome: 'resolução gráfica',          nats: ['inteira'], casos: TODOS, gerar: qGrafico },
  nl:    { nome: 'sistema do 2º grau',         nats: ['inteira'], casos: null,  gerar: qSegundoGrau },
  s3:    { nome: 'sistema 3×3',                nats: AS_DUAS,     casos: TODOS, gerar: q3x3 },
  s3e:   { nome: 'sistema 3×3 já escalonado',  nats: AS_DUAS,     casos: ['spd', 'spi'], gerar: qEscalonado },
  param: { nome: 'sistema com parâmetro',      nats: AS_DUAS,     casos: TODOS, gerar: qParam },
  disc:  { nome: 'discussão em função de m',   nats: ['inteira'], casos: null,  gerar: qDiscutir },
  prob:  { nome: 'problema contextualizado',   nats: ['inteira'], casos: ['spd'], gerar: qProb },
  probc: { nome: 'problema clássico',          nats: ['inteira'], casos: ['spd'], gerar: qClassico },
  prob3: { nome: 'problema com três incógnitas', nats: ['inteira'], casos: ['spd'], gerar: qTres },
};

export const PESO_NAT = { inteira: 1, racional: 0.6 };
/* Os casos degenerados são o tempero, não o prato: entram em minoria mesmo
   quando marcados. */
export const PESO_CASO = { spd: 1, spi: 0.45, si: 0.45, livre: 1 };
