/* ==========================================================================
   As questões do gerador de progressões: sorteio, resolução e gabarito.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js), sem DOM — dá
   para testar no Node. A página cuida dos controles e da folha.

   cfg traz { formula, basico }. No nível padrão, a ordem das chamadas ao
   sorteio dos tipos termo, soma e prob faz parte do contrato: a URL de uma
   lista guarda só a semente, e um sorteio a mais no caminho muda a lista.
   ========================================================================== */
import {
  MENOS, inteiro, naoZero, escolhe, moeda, pesado, mdc,
  rac, rSoma, rSub, rMul, rDiv, rNeg, rVal, rZero, rInt,
  htmlFrac, htmlSoma, mat, nota,
} from './matematica.js';
import { semRepetir, passosQuad } from './equacoes.js';

/* ==========================================================================
   1) NÚCLEO DAS PROGRESSÕES
   Tudo em racional exato: uma PG de razão 2/3 chega ao décimo termo sem o
   arredondamento que um número decimal traria.
   ========================================================================== */
const aN = (n) => `<i>a</i><sub>${n}</sub>`;
const Sn = (n) => `S<sub>${n}</sub>`;
const LOGO = ' &nbsp;⟹&nbsp; ';
const E = ' &nbsp;&nbsp; ';

/* Recusa a questão feia antes de ela existir: termo gigante ou denominador
   impronunciável não ajudam ninguém. */
const cabe = (r, max = 9999999, den = 10000) => r !== null && Math.abs(r.n) <= max && r.d <= den;

function rPow(r, k) {
  if (k < 0) return rPow(rac(r.d, r.n), -k);
  const n = Math.pow(r.n, k), d = Math.pow(r.d, k);
  return Number.isSafeInteger(n) && Number.isSafeInteger(d) ? rac(n, d) : null;
}

const termoPA = (a1, r, n) => rSoma(a1, rMul(rac(n - 1), r));
const termoPG = (a1, q, n) => { const p = rPow(q, n - 1); return p && rMul(a1, p); };
const somaPA  = (a1, r, n) => rDiv(rMul(rSoma(a1, termoPA(a1, r, n)), rac(n)), rac(2));
const somaPG  = (a1, q, n) => {
  const p = rPow(q, n);
  return p && rDiv(rMul(a1, rSub(p, rac(1))), rSub(q, rac(1)));
};
const somaInf = (a1, q) => rDiv(a1, rSub(rac(1), q));

const termoDe = (prog, a1, r, n) => (prog === 'pa' ? termoPA(a1, r, n) : termoPG(a1, r, n));
const primeiros = (a1, r, prog, k) => Array.from({ length: k }, (_, i) => termoDe(prog, a1, r, i + 1));

/* --- escrita dos números -------------------------------------------------- */
/* Com ponto de milhar: 1594323 ninguém lê de uma vez. */
const milhar = (n) => n.toLocaleString('pt-BR');
/* Trecho que não pode partir no fim da linha, como o menos e a fração dele. */
const junto = (html) => `<span class="nw">${html}</span>`;
function num(r) {
  const a = milhar(Math.abs(r.n));
  if (r.d === 1) return (r.n < 0 ? MENOS : '') + a;
  const f = htmlFrac(a, milhar(r.d));
  return r.n < 0 ? junto(MENOS + f) : f;
}

const seqHtml = (ts) => `<span class="seq">(${ts.map(num).join(', ')}, …)</span>`;
const seqFechada = (ts, ult) => `<span class="seq">(${ts.map(num).join(', ')}, …, ${num(ult)})</span>`;
const seqToda = (ts) => `(${ts.map(num).join(', ')})`;

/* Parênteses onde a leitura exige: 31·(−3/2), e nunca 31·−3/2.
   Na base de uma potência a fração também entra entre parênteses, para
   (2/3)⁷ não se confundir com 2/3⁷. */
const parRac = (r) => (r.n < 0 ? `(${num(r)})` : num(r));
const baseRac = (r) => (r.n < 0 || r.d !== 1 ? `(${num(r)})` : num(r));
const pot = (base, k) => (k === 1 ? base : `${base}<sup>${k}</sup>`);
const N1 = `<sup><i>n</i>${MENOS}1</sup>`;

/* Conta dividida por 2: empilhada, a menos que já tenha fração dentro. */
const metade = (conta, temFracao) => (temFracao ? `${conta} ÷ 2` : htmlFrac(conta, 2));
const contaSomaPA = (a1, an, n) =>
  metade(`(${num(a1)} + ${parRac(an)})·${n}`, !rInt(a1) || !rInt(an));

const NOME = { pa: 'PA', pg: 'PG' };
const LETRA = { pa: '<i>r</i>', pg: '<i>q</i>' };

const FORMULA = {
  pa: `${aN('n')} = ${aN(1)} + (<i>n</i> ${MENOS} 1)·<i>r</i>`,
  pg: `${aN('n')} = ${aN(1)}·<i>q</i>${N1}`,
  somaPA: `${Sn('n')} = ${htmlFrac(`(${aN(1)} + ${aN('n')})·<i>n</i>`, 2)}`,
  somaPG: `${Sn('n')} = ${htmlFrac(`${aN(1)}·(<i>q</i><sup><i>n</i></sup> ${MENOS} 1)`, `<i>q</i> ${MENOS} 1`)}`,
  infinita: `S = ${htmlFrac(aN(1), `1 ${MENOS} <i>q</i>`)}`,
};
const abre = (cfg, ...quais) =>
  (cfg.formula ? quais.map((k) => mat(`<span class="formula">${FORMULA[k]}</span>`)) : []);

/* Abertura do enunciado: ora a sequência escrita, ora os dados nomeados. */
function abertura(prog, a1, r, forma) {
  if (forma === 'seq') return `Na ${NOME[prog]} ${seqHtml(primeiros(a1, r, prog, 3))},`;
  return `Numa ${NOME[prog]} em que ${aN(1)} = ${num(a1)} e ${LETRA[prog]} = ${num(r)},`;
}

/* Quando a sequência é dada escrita, achar a razão é o primeiro passo — e é o
   passo que o aluno erra. Aparece explicitamente no gabarito. */
function passoRazao(prog, a1, r, forma = 'seq') {
  if (forma !== 'seq') return [];
  const t = primeiros(a1, r, prog, 2);
  return prog === 'pa'
    ? [nota(`Razão: <i>r</i> = ${aN(2)} ${MENOS} ${aN(1)} = ${num(t[1])} ${MENOS} ${parRac(t[0])} = ${num(r)}.`)]
    : [nota(`Razão: <i>q</i> = ${aN(2)} ÷ ${aN(1)} = ${num(t[1])} ÷ ${parRac(t[0])} = ${num(r)}.`)];
}

/* A conta do termo geral, com a potência resolvida à vista. */
function contaTermo(prog, a1, r, n) {
  const an = num(termoDe(prog, a1, r, n));
  if (prog === 'pa') return `${aN(n)} = ${num(a1)} + ${n - 1}·${parRac(r)} = ${an}`;
  const p = n > 2 ? ` = ${num(a1)}·${parRac(rPow(r, n - 1))}` : '';
  return `${aN(n)} = ${num(a1)}·${pot(baseRac(r), n - 1)}${p} = ${an}`;
}

function contaSomaPG(a1, q, n) {
  const p = rPow(q, n), d = rSub(q, rac(1));
  return `${Sn(n)} = ${num(a1)}·(${pot(baseRac(q), n)} ${MENOS} 1) ÷ (${num(q)} ${MENOS} 1)`
       + ` = ${num(a1)}·${parRac(rSub(p, rac(1)))}${rVal(d) === 1 ? '' : ` ÷ ${parRac(d)}`} = ${num(somaPG(a1, q, n))}`;
}

/* Uma questão pronta: a resposta curta é também a linha final do comentado;
   `depois` são notas de conferência que vêm abaixo dela. */
const questao = (html, resposta, passos, depois = []) =>
  ({ html, resposta, passos: [...semRepetir([...passos, mat(resposta, true)], html), ...depois] });

/* ==========================================================================
   2) RAZÕES E PRIMEIRO TERMO
   ========================================================================== */
function fracao(maxN, dens) {
  for (let t = 0; t < 40; t++) {
    const d = escolhe(dens), n = naoZero(-maxN, maxN);
    if (mdc(Math.abs(n), d) !== 1 || Math.abs(n) === d) continue;
    return rac(n, d);
  }
  return rac(3, 2);
}

const razaoPA = (tipo) => (tipo === 'fracionaria'
  ? fracao(9, [2, 2, 3, 4])
  : rac(inteiro(2, 12) * (moeda(0.72) ? 1 : -1)));

function razaoPG(tipo) {
  if (tipo === 'inteira') return rac(escolhe([2, 2, 2, 3, 3, 4, 5]));
  if (tipo === 'fracionaria') return escolhe([rac(1, 2), rac(1, 2), rac(1, 3), rac(2, 3), rac(1, 4), rac(3, 4), rac(2, 5)]);
  /* alternada: negativa, ora inteira, ora fracionária */
  return moeda(0.55) ? rac(-escolhe([2, 2, 3])) : rNeg(escolhe([rac(1, 2), rac(1, 3), rac(2, 3)]));
}

/* Nível introdutório: razão pequena, quase sempre positiva, e primeiro termo
   positivo — na PG de razão fracionária, com folga para os termos saírem inteiros. */
function razaoBasica(prog, tipo) {
  if (prog === 'pa') {
    return tipo === 'fracionaria' ? escolhe([rac(1, 2), rac(1, 2), rac(3, 2), rac(5, 2)])
                                  : rac(inteiro(2, 6) * (moeda(0.82) ? 1 : -1));
  }
  if (tipo === 'inteira') return rac(escolhe([2, 2, 2, 3, 3, 4, 5]));
  return tipo === 'fracionaria' ? rac(1, escolhe([2, 2, 3, 4])) : rac(-escolhe([2, 2, 3, 4]));
}
const primeiroBasico = (prog, r) => (prog === 'pa' ? rac(inteiro(1, 12))
  : rac(r.d === 1 ? inteiro(1, 8) : inteiro(1, 6) * r.d ** (r.d === 2 ? 3 : 2)));
/* Teto dos termos e das somas no introdutório. */
const MAX_BASICO = 9999;

const razaoDe = (prog, tipo, basico) => (basico ? razaoBasica(prog, tipo) : prog === 'pa' ? razaoPA(tipo) : razaoPG(tipo));
const primeiroDe = (prog, r, basico) => (basico ? primeiroBasico(prog, r)
  : prog === 'pa' ? rac(inteiro(-15, 25)) : rac(inteiro(1, 12) * (moeda(0.82) ? 1 : -1)));

/* Faixa de n conforme a progressão e o nível: [padrão PA, padrão PG, introdutório PA, introdutório PG]. */
const faixa = (pa, basico, [p, g, bp, bg]) => inteiro(...(basico ? (pa ? bp : bg) : pa ? p : g));

/* ==========================================================================
   3) TERMO GERAL
   ========================================================================== */
function qTermo(prog, tipoRazao, cfg) {
  const pa = prog === 'pa';

  for (let t = 0; t < 300; t++) {
    const r = razaoDe(prog, tipoRazao, cfg.basico);
    const a1 = primeiroDe(prog, r, cfg.basico);
    const sub = pesado([['an', 5], ['razao', 3], ['posicao', 3]]);
    const forma = moeda(0.5) ? 'seq' : 'dados';

    /* --- achar aₙ --- */
    if (sub === 'an') {
      const n = faixa(pa, cfg.basico, [[8, 40], [5, 12], [5, 15], [4, 7]]);
      const an = termoDe(prog, a1, r, n);
      if (!cabe(an, cfg.basico ? MAX_BASICO : undefined)) continue;
      return {
        html: `${abertura(prog, a1, r, forma)} calcule ${aN(n)}.`,
        passos: [...abre(cfg, prog), ...passoRazao(prog, a1, r, forma),
          mat(contaTermo(prog, a1, r, n)), mat(`${aN(n)} = ${num(an)}`, true)],
        resposta: `${aN(n)} = ${num(an)}`,
      };
    }

    /* --- achar a razão a partir de dois termos --- */
    if (sub === 'razao') {
      const pIdx = cfg.basico ? inteiro(2, 4) : inteiro(2, 6);
      /* Na PG, salto par com razão negativa deixaria q² e duas raízes: só ímpar. */
      const salto = pa ? (cfg.basico ? inteiro(2, 5) : inteiro(2, 9))
                       : (rVal(r) < 0 ? escolhe([1, 3, 3, 5]) : escolhe([1, 2, 2, 3, 3]));
      const qIdx = pIdx + salto;
      const ap = termoDe(prog, a1, r, pIdx), aq = termoDe(prog, a1, r, qIdx);
      if (!cabe(ap) || !cabe(aq, cfg.basico ? MAX_BASICO : undefined) || rZero(ap)) continue;
      /* Com a razão positiva o salto par também dá q², e −q serviria do mesmo
         jeito: o enunciado diz que a razão é positiva. */
      const dizSinal = !pa && salto % 2 === 0;
      const p = [...abre(cfg, prog)];
      if (pa) {
        p.push(mat(`${aN(qIdx)} = ${aN(pIdx)} + ${salto}<i>r</i>${LOGO}${num(aq)} = ${num(ap)} + ${salto}<i>r</i>`));
        p.push(mat(`${salto}<i>r</i> = ${num(rSub(aq, ap))}${LOGO}<i>r</i> = ${num(r)}`));
        p.push(mat(`${aN(1)} = ${aN(pIdx)} ${MENOS} ${pIdx === 2 ? '' : pIdx - 1}<i>r</i> = `
                 + `${num(ap)} ${MENOS} ${pIdx === 2 ? '' : `${pIdx - 1}·`}${parRac(r)} = ${num(a1)}`));
      } else {
        const qs = pot('<i>q</i>', salto);
        p.push(mat(`${aN(qIdx)} = ${aN(pIdx)}·${qs}${LOGO}${qs} = ${num(aq)} ÷ ${parRac(ap)} = ${num(rDiv(aq, ap))}`));
        if (dizSinal) p.push(nota(`${num(r)} e ${num(rNeg(r))} elevados a ${salto} dão esse valor; como a razão é positiva, fica a primeira.`));
        p.push(mat(`<i>q</i> = ${num(r)}`));
        p.push(mat(`${aN(1)} = ${aN(pIdx)} ÷ ${pot('<i>q</i>', pIdx - 1)} = ${num(ap)} ÷ ${pot(baseRac(r), pIdx - 1)} = ${num(a1)}`));
      }
      p.push(mat(`${LETRA[prog]} = ${num(r)}${E}${aN(1)} = ${num(a1)}`, true));
      return {
        html: `Numa ${NOME[prog]}${dizSinal ? ' de razão positiva' : ''}, ${aN(pIdx)} = ${num(ap)} e ${aN(qIdx)} = ${num(aq)}. `
            + 'Determine a razão e o primeiro termo.',
        passos: semRepetir(p, ''), resposta: `${LETRA[prog]} = ${num(r)} e ${aN(1)} = ${num(a1)}`,
      };
    }

    /* --- achar a posição de um termo --- */
    const k = faixa(pa, cfg.basico, [[12, 50], [5, 12], [6, 20], [4, 8]]);
    const ak = termoDe(prog, a1, r, k);
    if (!cabe(ak, cfg.basico ? MAX_BASICO : undefined) || rZero(a1)) continue;
    const p = [...abre(cfg, prog), ...passoRazao(prog, a1, r, forma)];
    if (pa) {
      p.push(...contaPosicao(a1, r, ak, k));
    } else {
      const quociente = rDiv(ak, a1);
      p.push(mat(`${num(ak)} = ${num(a1)}·${baseRac(r)}${N1}${LOGO}`
               + `${baseRac(r)}${N1} = ${num(quociente)} = ${baseRac(r)}<sup>${k - 1}</sup>`));
      p.push(mat(`<i>n</i> ${MENOS} 1 = ${k - 1}${LOGO}<i>n</i> = ${k}`));
    }
    p.push(mat(`<i>n</i> = ${k} — é o ${k}º termo`, true));
    return {
      html: `${abertura(prog, a1, r, forma)} que posição ocupa o termo ${num(ak)}?`,
      passos: p, resposta: `<i>n</i> = ${k} (${k}º termo)`,
    };
  }
  return null;
}

/* Quantos termos vão de a₁ até aₙ numa PA. */
function contaPosicao(a1, r, an, n) {
  return [
    mat(`${num(an)} = ${num(a1)} + (<i>n</i> ${MENOS} 1)·${parRac(r)}`),
    mat(`<i>n</i> ${MENOS} 1 = ${num(rSub(an, a1))} ÷ ${parRac(r)} = ${n - 1}${LOGO}<i>n</i> = ${n}`),
  ];
}

/* ==========================================================================
   4) SOMAS
   ========================================================================== */
function qSoma(prog, tipoRazao, cfg) {
  const pa = prog === 'pa';

  for (let t = 0; t < 300; t++) {
    const r = razaoDe(prog, tipoRazao, cfg.basico);
    const a1 = primeiroDe(prog, r, cfg.basico);
    const forma = moeda(0.5) ? 'seq' : 'dados';
    /* A soma infinita exige |q| < 1 — senão os termos não encolhem. */
    const podeInf = !pa && Math.abs(rVal(r)) < 1;
    const sub = pa ? pesado([['sn', 6], ['ate', 4]])
                   : (podeInf ? pesado([['sn', 5], ['inf', 5]]) : 'sn');

    if (sub === 'inf') {
      if (rZero(a1)) continue;
      const S = somaInf(a1, r);
      if (!cabe(S)) continue;
      return {
        html: `${abertura(prog, a1, r, forma)} calcule a soma dos infinitos termos.`,
        passos: [...abre(cfg, 'infinita'), ...passoRazao(prog, a1, r, forma),
          nota('Como |<i>q</i>| &lt; 1, a soma converge.'),
          mat(`S = ${num(a1)} ÷ (1 ${MENOS} ${parRac(r)}) = ${num(a1)} ÷ ${num(rSub(rac(1), r))} = ${num(S)}`),
          mat(`S = ${num(S)}`, true)],
        resposta: `S = ${num(S)}`,
      };
    }

    if (sub === 'sn') {
      const n = faixa(pa, cfg.basico, [[10, 30], [5, 10], [5, 15], [4, 7]]);
      const S = pa ? somaPA(a1, r, n) : somaPG(a1, r, n);
      const an = termoDe(prog, a1, r, n);
      if (!cabe(S, cfg.basico ? MAX_BASICO : undefined) || !cabe(an)) continue;
      return {
        html: `${abertura(prog, a1, r, forma)} calcule a soma dos ${n} primeiros termos.`,
        passos: [...abre(cfg, pa ? 'somaPA' : 'somaPG'), ...passoRazao(prog, a1, r, forma),
          ...(pa ? [mat(contaTermo('pa', a1, r, n)), mat(`${Sn(n)} = ${contaSomaPA(a1, an, n)} = ${num(S)}`)]
                 : [mat(contaSomaPG(a1, r, n))]),
          mat(`${Sn(n)} = ${num(S)}`, true)],
        resposta: `${Sn(n)} = ${num(S)}`,
      };
    }

    /* --- PA finita, escrita até o último termo --- */
    const n = cfg.basico ? inteiro(6, 15) : inteiro(10, 30);
    const an = termoPA(a1, r, n), S = somaPA(a1, r, n);
    if (!cabe(an) || !cabe(S)) continue;
    return {
      html: `Calcule a soma de todos os termos da PA ${seqFechada(primeiros(a1, r, 'pa', 3), an)}.`,
      passos: [...abre(cfg, 'pa', 'somaPA'), ...passoRazao('pa', a1, r),
        nota('Primeiro, quantos termos são:'), ...contaPosicao(a1, r, an, n),
        mat(`${Sn(n)} = ${contaSomaPA(a1, an, n)} = ${num(S)}`),
        mat(`${Sn(n)} = ${num(S)}`, true)],
      resposta: `${Sn(n)} = ${num(S)}`,
    };
  }
  return null;
}

/* ==========================================================================
   5) PROBLEMAS CONTEXTUALIZADOS
   Moldes fechados, com trava de plausibilidade própria: o sorteio é dos
   valores, nunca da forma do enunciado. Cada molde declara com que razões
   funciona — juros simples só existe com razão inteira, e a bola quicando
   precisa de |q| < 1 para a soma convergir.
   ========================================================================== */
const reais = (r) => rVal(r).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const inteiroBR = (r) => rVal(r).toLocaleString('pt-BR');
/* Nas contas em dinheiro: 13.310, mas 5.062,50 — nunca 10.125/2. */
const quantia = (r) => (rInt(r) ? inteiroBR(r) : reais(r));

const MOLDES = {
  pa: [
    {
      razoes: ['inteira'],
      monta() {
        const C = 100 * inteiro(5, 60), i = escolhe([1, 2, 3, 4, 5, 10]), n = inteiro(6, 24);
        const j = rac(C * i, 100), M = rSoma(rac(C), rMul(rac(n), j));
        return {
          texto: `Um capital de R$&nbsp;${inteiroBR(rac(C))},00 é aplicado a <b>juros simples</b> de `
               + `${i}% ao mês. Qual será o montante depois de ${n} meses?`,
          passos: [
            nota('Os montantes mês a mês formam uma PA: o juro de cada mês é sempre o mesmo.'),
            mat(`<i>r</i> = ${inteiroBR(rac(C))} · ${i}% = ${quantia(j)}`),
            mat(`M = ${inteiroBR(rac(C))} + ${n}·${quantia(j)} = ${quantia(M)}`),
          ],
          resposta: `R$ ${reais(M)}`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a1 = inteiro(24, 44), r = inteiro(2, 4), n = inteiro(5, 10);
        const an = termoPA(rac(a1), rac(-r), n);
        if (rVal(an) < 1) return null;
        const total = somaPA(rac(a1), rac(-r), n);
        const querTotal = moeda(0.5);
        return {
          texto: `Latas são empilhadas em fileiras: a de baixo tem <b>${a1}</b> latas e cada fileira `
               + `acima tem ${r} a menos que a de baixo. `
               + (querTotal ? `Quantas latas há na pilha, que tem ${n} fileiras?`
                            : `Quantas latas há na ${n}ª fileira?`),
          passos: [
            nota(`PA de ${aN(1)} = ${a1} e <i>r</i> = ${MENOS}${r}.`),
            mat(contaTermo('pa', rac(a1), rac(-r), n)),
            ...(querTotal ? [mat(`${Sn(n)} = ${contaSomaPA(rac(a1), an, n)} = ${num(total)}`)] : []),
          ],
          resposta: querTotal ? `${inteiroBR(total)} latas` : `${inteiroBR(an)} latas`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a1 = 10 * inteiro(8, 20), r = 5 * inteiro(1, 5), n = 12;
        const an = termoPA(rac(a1), rac(r), n), S = somaPA(rac(a1), rac(r), n);
        const querTotal = moeda(0.5);
        return {
          texto: `Uma fábrica produziu <b>${a1}</b> peças em janeiro e, a cada mês, produz ${r} peças `
               + 'a mais que no mês anterior. '
               + (querTotal ? 'Quantas peças serão produzidas no ano todo?' : 'Quantas peças serão produzidas em dezembro?'),
          passos: [
            nota(`PA de ${aN(1)} = ${a1} e <i>r</i> = ${r}; dezembro é o 12º mês.`),
            mat(contaTermo('pa', rac(a1), rac(r), 12)),
            ...(querTotal ? [mat(`${Sn(12)} = ${contaSomaPA(rac(a1), an, 12)} = ${num(S)}`)] : []),
          ],
          resposta: querTotal ? `${inteiroBR(S)} peças` : `${inteiroBR(an)} peças`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a1 = 10 * inteiro(3, 10), r = 5 * inteiro(1, 6), n = inteiro(8, 18);
        const an = termoPA(rac(a1), rac(r), n), S = somaPA(rac(a1), rac(r), n);
        return {
          texto: `Uma pessoa depositou R$&nbsp;${a1},00 no primeiro mês e, em cada mês seguinte, `
               + `R$&nbsp;${r},00 a mais que no mês anterior. Quanto terá depositado ao todo em ${n} meses?`,
          passos: [
            nota(`Os depósitos formam uma PA de ${aN(1)} = ${a1} e <i>r</i> = ${r}.`),
            mat(contaTermo('pa', rac(a1), rac(r), n)),
            mat(`${Sn(n)} = ${contaSomaPA(rac(a1), an, n)} = ${num(S)}`),
          ],
          resposta: `R$ ${reais(S)}`,
        };
      },
    },
  ],

  pg: [
    {
      razoes: ['inteira'],
      monta() {
        const a1 = 10 * inteiro(5, 50), q = escolhe([2, 2, 3]), n = inteiro(4, 9);
        const an = termoPG(rac(a1), rac(q), n);
        if (!cabe(an)) return null;
        const unidade = q === 2 ? 'dobra' : 'triplica';
        return {
          texto: `Uma cultura de bactérias <b>${unidade}</b> a cada hora. Começando com ${inteiroBR(rac(a1))} `
               + `bactérias, quantas haverá depois de ${n - 1} horas?`,
          passos: [
            nota(`PG de ${aN(1)} = ${a1} e <i>q</i> = ${q}; a contagem inicial é o 1º termo, `
               + `então ${n - 1} horas depois é o ${n}º termo.`),
            mat(contaTermo('pg', rac(a1), rac(q), n)),
          ],
          resposta: `${inteiroBR(an)} bactérias`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a1 = inteiro(3, 20), q = escolhe([2, 2, 3]), n = inteiro(5, 9);
        const an = termoPG(rac(a1), rac(q), n);
        if (!cabe(an)) return null;
        const total = somaPG(rac(a1), rac(q), n);
        const querTotal = moeda(0.45);
        return {
          texto: `Uma corrente de mensagens começa com <b>${a1}</b> pessoas e, a cada rodada, `
               + `${q === 2 ? 'o dobro' : 'o triplo'} de pessoas da rodada anterior recebe a mensagem. `
               + (querTotal ? `Quantas pessoas terão recebido a mensagem ao fim de ${n} rodadas?`
                            : `Quantas pessoas recebem a mensagem na ${n}ª rodada?`),
          passos: querTotal
            ? [nota(`PG de ${aN(1)} = ${a1} e <i>q</i> = ${q}; some as ${n} rodadas.`),
               mat(contaSomaPG(rac(a1), rac(q), n))]
            : [nota(`PG de ${aN(1)} = ${a1} e <i>q</i> = ${q}.`),
               mat(contaTermo('pg', rac(a1), rac(q), n))],
          resposta: querTotal ? `${inteiroBR(total)} pessoas` : `${inteiroBR(an)} pessoas`,
        };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const C = 1000 * inteiro(1, 10), i = escolhe([10, 20, 25, 50]), n = inteiro(2, 5);
        const q = rac(100 + i, 100), M = termoPG(rac(C), q, n + 1);
        if (!M || !rInt(rMul(M, rac(100)))) return null;
        return {
          texto: `Um capital de R$&nbsp;${inteiroBR(rac(C))},00 é aplicado a <b>juros compostos</b> de `
               + `${i}% ao mês. Qual será o montante depois de ${n} meses?`,
          passos: [
            nota('Os montantes formam uma PG: cada mês multiplica o anterior pelo mesmo fator.'),
            mat(`<i>q</i> = 1 + ${i}% = ${num(q)}`),
            mat(`M = ${inteiroBR(rac(C))}·${pot(baseRac(q), n)} = ${quantia(M)}`),
          ],
          resposta: `R$ ${reais(M)}`,
        };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const C = 1000 * inteiro(2, 12), perda = escolhe([20, 25, 50]), n = inteiro(2, 4);
        const q = rac(100 - perda, 100), V = termoPG(rac(C), q, n + 1);
        if (!V || !rInt(rMul(V, rac(100)))) return null;
        return {
          texto: `Um equipamento comprado por R$&nbsp;${inteiroBR(rac(C))},00 perde <b>${perda}%</b> do `
               + `seu valor a cada ano. Quanto valerá depois de ${n} anos?`,
          passos: [
            nota(`Perder ${perda}% é ficar com ${100 - perda}% — os valores formam uma PG.`),
            mat(`<i>q</i> = ${num(q)}`),
            mat(`V = ${inteiroBR(rac(C))}·${pot(baseRac(q), n)} = ${quantia(V)}`),
          ],
          resposta: `R$ ${reais(V)}`,
        };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const h = inteiro(6, 30), f = escolhe([rac(1, 2), rac(2, 3), rac(3, 4), rac(2, 5)]);
        const S = somaInf(rMul(rac(h), f), f);
        if (!cabe(S)) return null;
        return {
          texto: `Uma bola é solta de <b>${h} m</b> de altura e, a cada vez que bate no chão, sobe `
               + `${num(f)} da altura anterior. Somando todas as subidas, quantos metros a bola sobe ao todo?`,
          passos: [
            nota(`As alturas das subidas formam uma PG de ${aN(1)} = ${h}·${num(f)} = ${num(rMul(rac(h), f))} `
               + `e <i>q</i> = ${num(f)}. Como |<i>q</i>| &lt; 1, a soma converge.`),
            mat(`S = ${num(rMul(rac(h), f))} ÷ (1 ${MENOS} ${num(f)}) = ${num(S)}`),
          ],
          resposta: `${num(S)} m`,
        };
      },
    },
  ],
};

/* Moldes novos entram aqui, e não em MOLDES: um molde a mais lá mudaria o
   sorteio das listas antigas. */
const decimal = (r) => rVal(r).toLocaleString('pt-BR', { maximumFractionDigits: 4 });

const MOLDES_MAIS = {
  pa: [
    {
      razoes: ['inteira'],
      monta() {
        const lados = escolhe([3, 4, 4, 6]), n = inteiro(12, 60);
        const fig = { 3: 'triângulos', 4: 'quadrados', 6: 'hexágonos' }[lados];
        const [a1, r] = [rac(lados), rac(lados - 1)], total = termoPA(a1, r, n);
        const inverso = moeda(0.45);
        const comeco = `Com palitos, monta-se uma fileira de ${fig} em que cada um encosta no seguinte por um lado. `
          + `O primeiro usa ${lados} palitos e cada um dos outros usa mais ${lados - 1}. `;
        const pa = nota(`O total de palitos forma uma PA de ${aN(1)} = ${lados} e <i>r</i> = ${lados - 1}.`);
        return inverso
          ? { texto: `${comeco}Quantos ${fig} dá para montar com ${num(total)} palitos?`,
              passos: [pa, ...contaPosicao(a1, r, total, n)], resposta: `${n} ${fig}` }
          : { texto: `${comeco}Quantos palitos são necessários para ${n} ${fig}?`,
              passos: [pa, mat(contaTermo('pa', a1, r, n))], resposta: `${num(total)} palitos` };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a = inteiro(12, 30), r = inteiro(2, 4), n = inteiro(10, 25);
        const an = termoPA(rac(a), rac(r), n), S = somaPA(rac(a), rac(r), n);
        return {
          texto: `Um auditório tem ${n} fileiras. A primeira tem <b>${a}</b> cadeiras e cada uma das outras tem `
               + `${r} cadeiras a mais que a da frente. Quantas cadeiras há no auditório?`,
          passos: [nota(`PA de ${aN(1)} = ${a} e <i>r</i> = ${r}.`), mat(contaTermo('pa', rac(a), rac(r), n)),
            mat(`${Sn(n)} = ${contaSomaPA(rac(a), an, n)} = ${num(S)}`)],
          resposta: `${num(S)} cadeiras`,
        };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const a = rac(inteiro(2, 6)), r = escolhe([rac(1, 2), rac(1, 4), rac(3, 4)]), n = inteiro(8, 21);
        const an = termoPA(a, r, n), S = somaPA(a, r, n);
        const querTotal = moeda(0.5);
        if (rVal(an) > 21) return null;
        const comeco = `No primeiro dia de um treino, uma atleta corre <b>${num(a)} km</b>. Em cada dia seguinte, `
          + `corre ${num(r)} de quilômetro a mais que no anterior. `;
        const pa = nota(`PA de ${aN(1)} = ${num(a)} e <i>r</i> = ${num(r)}.`);
        return querTotal
          ? { texto: `${comeco}Quantos quilômetros terá corrido ao todo em ${n} dias?`,
              passos: [pa, mat(contaTermo('pa', a, r, n)), mat(`${Sn(n)} = ${contaSomaPA(a, an, n)} = ${num(S)}`)],
              resposta: `${num(S)} km` }
          : { texto: `${comeco}Em que dia do treino ela vai correr ${num(an)} km?`,
              passos: [pa, ...contaPosicao(a, r, an, n)], resposta: `No ${n}º dia` };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const n = 12 * inteiro(1, 4), r = 5 * inteiro(1, 5), ult = 50 * inteiro(4, 12);
        const a = rac(ult + (n - 1) * r), S = somaPA(a, rac(-r), n);
        const querTotal = moeda(0.6);
        return {
          texto: `Uma dívida será paga em ${n} parcelas mensais. A primeira é de <b>R$&nbsp;${num(a)},00</b> e cada uma `
               + `das outras é R$&nbsp;${r},00 menor que a anterior. `
               + (querTotal ? 'Quanto será pago ao todo?' : 'Qual será o valor da última parcela?'),
          passos: [nota(`PA de ${aN(1)} = ${num(a)} e <i>r</i> = ${MENOS}${r}.`), mat(contaTermo('pa', a, rac(-r), n)),
            ...(querTotal ? [mat(`${Sn(n)} = ${contaSomaPA(a, rac(ult), n)} = ${num(S)}`)] : [])],
          resposta: `R$ ${reais(querTotal ? S : rac(ult))}`,
        };
      },
    },
    {
      razoes: ['inteira', 'fracionaria'],
      monta(tipo) {
        const t0 = inteiro(15, 25), r = tipo === 'inteira' ? rac(escolhe([2, 3, 3])) : rac(5, 2);
        const k = tipo === 'inteira' ? inteiro(5, 30) : 2 * inteiro(3, 14);
        const an = termoPA(rac(t0), r, k + 1);
        return {
          texto: `Numa perfuração, a temperatura é de <b>${t0} °C</b> na superfície e aumenta ${decimal(r)} °C a cada `
               + `100 m de profundidade. Qual é a temperatura a ${num(rac(100 * k))} m?`,
          passos: [
            nota(`PA de ${aN(1)} = ${t0} e <i>r</i> = ${num(r)}. A superfície é o 1º termo, `
               + `então ${num(rac(100 * k))} m correspondem ao ${k + 1}º.`),
            mat(contaTermo('pa', rac(t0), r, k + 1)),
          ],
          resposta: `${num(an)} °C`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a = inteiro(8, 20), r = 2 * inteiro(1, 3), n = inteiro(6, 15);
        const S = somaPA(rac(a), rac(r), n);
        const m = mdc(mdc(r, 2 * a - r), 2 * S.n);
        return {
          texto: `Uma leitora lê <b>${a}</b> páginas de um livro no primeiro dia e, em cada dia seguinte, ${r} páginas a mais `
               + `que no anterior. O livro tem ${num(S)} páginas. Em quantos dias ela termina?`,
          passos: [
            nota(`As páginas de cada dia formam uma PA de ${aN(1)} = ${a} e <i>r</i> = ${r}, e a soma tem de dar ${num(S)}.`),
            ...passosQuantos(rac(a), rac(r), S, m),
          ],
          resposta: `${n} dias`,
        };
      },
    },
  ],

  pg: [
    {
      razoes: ['inteira'],
      monta() {
        const e = escolhe([rac(1, 10), rac(1, 10), rac(1, 5), rac(1, 20)]), n = inteiro(4, 10);
        const f = termoPG(e, rac(2), n + 1);
        return {
          texto: `Uma folha de papel tem <b>${decimal(e)} mm</b> de espessura. Ela é cortada ao meio e as metades são empilhadas; `
               + `depois a pilha é cortada e empilhada do mesmo jeito, até completar ${n} cortes. Qual é a altura final da pilha, em milímetros?`,
          passos: [
            nota(`Cada corte duplica a altura: PG de <i>q</i> = 2. A folha inteira é o 1º termo; depois de ${n} cortes, chega-se ao ${n + 1}º.`),
            mat(`${aN(n + 1)} = ${decimal(e)}·2<sup>${n}</sup> = ${decimal(e)}·${2 ** n} = ${decimal(f)}`),
          ],
          resposta: `${decimal(f)} mm`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const a = inteiro(1, 5), q = escolhe([2, 2, 3]), n = q === 2 ? inteiro(6, 12) : inteiro(5, 8);
        return {
          texto: `Numa fileira de caixas, a primeira guarda <b>${a}</b> ${a === 1 ? 'semente' : 'sementes'} e cada uma das outras `
               + `guarda o ${q === 2 ? 'dobro' : 'triplo'} da anterior. Quantas sementes há nas ${n} primeiras caixas juntas?`,
          passos: [nota(`PG de ${aN(1)} = ${a} e <i>q</i> = ${q}.`), mat(contaSomaPG(rac(a), rac(q), n))],
          resposta: `${num(somaPG(rac(a), rac(q), n))} sementes`,
        };
      },
    },
    {
      razoes: ['inteira'],
      monta() {
        const n = inteiro(4, 10);
        return {
          texto: 'Subindo na árvore genealógica, cada pessoa tem 2 pais, 4 avós, 8 bisavós e assim por diante. '
               + `Contando todos, dos pais até a ${n}ª geração acima, quantos são os antepassados?`,
          passos: [nota(`PG de ${aN(1)} = 2 e <i>q</i> = 2.`), mat(contaSomaPG(rac(2), rac(2), n))],
          resposta: `${num(somaPG(rac(2), rac(2), n))} antepassados`,
        };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const h = escolhe([4, 6, 8, 12]), n = inteiro(2, 6), fim = 5 * inteiro(1, 8), D = rac(fim * 2 ** n);
        if (D.n > 1000) return null;
        const querTempo = moeda(0.5);
        const comeco = `A quantidade de um remédio no sangue cai pela <b>metade</b> a cada ${h} horas. `;
        const pg = nota(`PG de ${aN(1)} = ${num(D)} e <i>q</i> = ${num(rac(1, 2))}, um termo a cada ${h} horas; a dose inicial é o 1º.`);
        return querTempo
          ? { texto: `${comeco}Depois de uma dose de ${num(D)} mg, em quantas horas restarão ${fim} mg?`,
              passos: [pg,
                mat(`${fim} = ${num(D)}·(${num(rac(1, 2))})${N1}${LOGO}(${num(rac(1, 2))})${N1} = ${num(rac(fim, D.n))} = (${num(rac(1, 2))})<sup>${n}</sup>`),
                mat(`<i>n</i> ${MENOS} 1 = ${n}`),
                nota(`São ${n} períodos de ${h} horas:`), mat(`${n}·${h} = ${n * h}`)],
              resposta: `${n * h} horas` }
          : { texto: `${comeco}Depois de uma dose de ${num(D)} mg, quanto restará em ${n * h} horas?`,
              passos: [pg, nota(`Em ${n * h} horas passam ${n * h} ÷ ${h} = ${n} períodos, e chega-se ao ${n + 1}º termo.`),
                mat(contaTermo('pg', D, rac(1, 2), n + 1))],
              resposta: `${fim} mg` };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const L = inteiro(4, 20), quadrado = moeda(0.5);
        const a1 = rac(quadrado ? L * L : 3 * L), q = rac(1, 2), S = somaInf(a1, q);
        return {
          texto: `Num ${quadrado ? 'quadrado' : 'triângulo equilátero'} de lado <b>${L} cm</b>, ligam-se os pontos médios dos lados, o que forma `
               + `outro ${quadrado ? 'quadrado' : 'triângulo'}; nele se faz o mesmo, e assim sem parar. `
               + `Qual é a soma ${quadrado ? 'das áreas de todos os quadrados' : 'dos perímetros de todos os triângulos'}, contando o primeiro?`,
          passos: [
            nota(quadrado ? `A área cai pela metade a cada passo: PG de ${aN(1)} = ${L}<sup>2</sup> = ${num(a1)} e <i>q</i> = ${num(q)}.`
                          : `O lado cai pela metade, e o perímetro também: PG de ${aN(1)} = 3·${L} = ${num(a1)} e <i>q</i> = ${num(q)}.`),
            mat(`S = ${num(a1)} ÷ (1 ${MENOS} ${num(q)}) = ${num(a1)} ÷ ${num(q)} = ${num(S)}`),
          ],
          resposta: quadrado ? `${num(S)} cm<sup>2</sup>` : `${num(S)} cm`,
        };
      },
    },
    {
      razoes: ['fracionaria'],
      monta() {
        const P = 1000 * inteiro(8, 90), i = escolhe([2, 5, 5, 10, 10]), n = inteiro(2, 3), sobe = moeda(0.7);
        const q = rac(100 + (sobe ? i : -i), 100), F = termoPG(rac(P), q, n + 1);
        if (!F || !rInt(F)) return null;
        return {
          texto: `Uma cidade tem <b>${num(rac(P))}</b> habitantes, e a população ${sobe ? 'cresce' : 'diminui'} ${i}% ao ano. `
               + `Mantido esse ritmo, quantos habitantes terá daqui a ${n} anos?`,
          passos: [
            nota(`${sobe ? 'Crescer' : 'Diminuir'} ${i}% é multiplicar por ${decimal(q)}: PG de ${aN(1)} = ${num(rac(P))} e <i>q</i> = ${decimal(q)}.`),
            mat(`${aN(n + 1)} = ${num(rac(P))}·${decimal(q)}<sup>${n}</sup> = ${num(F)}`),
          ],
          resposta: `${num(F)} habitantes`,
        };
      },
    },
  ],
};

const deMoldes = (moldes) => (prog, tipoRazao) => {
  const candidatos = moldes[prog].filter((m) => m.razoes.includes(tipoRazao));
  if (!candidatos.length) return null;
  for (let t = 0; t < 40; t++) {
    const m = escolhe(candidatos).monta(tipoRazao);
    if (!m) continue;
    return {
      html: `<span class="prob">${m.texto}</span>`,
      passos: [...m.passos, mat(`<b>${m.resposta}</b>`, true)], resposta: m.resposta,
    };
  }
  return null;
};

/* ==========================================================================
   6) RECONHECER, LEI DE FORMAÇÃO E INTERPOLAÇÃO
   ========================================================================== */
/* Sequências que não são PA nem PG, mas têm um padrão parecido com o de uma. */
function nemUma(prog, tipoRazao) {
  const k = inteiro(1, 5);
  if (tipoRazao === 'fracionaria') {
    return [0, 1, 2, 3].map((i) => (prog === 'pa' ? rac(k + i, k + i + 1) : rac(1, k + i + 1)));
  }
  if (tipoRazao === 'alternada') return [1, 2, 3, 4].map((i) => rac((i % 2 ? 1 : -1) * i * (k + 1)));
  if (prog === 'pg') return [1, 2, 6, 24].map((f) => rac(k * f));
  const d = inteiro(1, 6), e = inteiro(1, 4);
  return [0, 1, 2, 3].map((i) => rac(k + d * i + (e * i * (i - 1)) / 2));
}

function qReconhecer(prog, tipoRazao, cfg) {
  const caso = pesado([['prog', 7], ['nenhuma', 2.2], ['constante', prog === 'pa' ? 0.5 : 0]]);
  for (let t = 0; t < 300; t++) {
    let r = null, ts;
    if (caso === 'nenhuma') ts = nemUma(prog, tipoRazao);
    else if (caso === 'constante') { r = rac(0); ts = Array(4).fill(primeiroBasico('pa')); }
    else {
      r = razaoDe(prog, tipoRazao, cfg.basico);
      ts = primeiros(primeiroDe(prog, r, cfg.basico), r, prog, 4);
    }
    if (ts.some((x) => !cabe(x, 2000, 100) || (prog === 'pg' && rZero(x)))) continue;

    const pares = [0, 1, 2].map((i) => [ts[i + 1], ts[i]]);
    const lista = (op, f) => mat(pares.map(([b, a]) => `${num(b)} ${op} ${parRac(a)} = ${num(f(b, a))}`).join(E));
    const diferencas = [nota('Diferenças entre termos vizinhos:'), lista(MENOS, rSub)];
    /* só quando precisa: a PA pode passar pelo zero, e aí não há quociente */
    const quocientes = () => [nota('As diferenças não são iguais. Quocientes:'), lista('÷', rDiv)];
    const html = `A sequência ${seqHtml(ts)} é uma PA, uma PG ou nenhuma das duas? Se for, dê a razão e classifique-a.`;

    if (caso === 'nenhuma') {
      /* (k, k + d, …) pode cair numa PG por acaso, como 1, 2, 4 e 8 */
      const qs = pares.map(([b, a]) => rVal(rDiv(b, a)));
      if (qs.every((q) => Math.abs(q - qs[0]) < 1e-12)) continue;
      return questao(html, 'Nenhuma das duas', [...diferencas, ...quocientes(), nota('Os quocientes também não são iguais.')]);
    }
    if (caso === 'constante') {
      return questao(html, `PA de <i>r</i> = 0, constante (e também PG de <i>q</i> = 1)`,
        [...diferencas, nota('A diferença é sempre 0, e o quociente é sempre 1.')]);
    }
    const classe = prog === 'pg' && r.n < 0 ? 'alternada' : rVal(ts[1]) > rVal(ts[0]) ? 'crescente' : 'decrescente';
    return questao(html, `${NOME[prog]} ${classe}, ${LETRA[prog]} = ${num(r)}`, [
      ...diferencas, ...(prog === 'pa' ? [] : quocientes()),
      nota(`${prog === 'pa' ? 'A diferença é constante: é uma PA.' : 'O quociente é constante: é uma PG.'} `
         + `${classe === 'alternada' ? 'Com razão negativa, os sinais se alternam.' : `Os termos vão ${classe === 'crescente' ? 'aumentando' : 'diminuindo'}.`}`),
    ]);
  }
  return null;
}

/* aₙ = r·n + b, e o valor dela numa posição, com a conta à vista. */
const leiPA = (r, b) => htmlSoma([{ c: r, s: '<i>n</i>' }, { c: b, s: '' }]);
const resto = (b) => (rZero(b) ? '' : ` ${b.n < 0 ? MENOS : '+'} ${num(rac(Math.abs(b.n), b.d))}`);
const leiPAem = (r, b, k) =>
  `${r.d === 1 && Math.abs(r.n) === 1 ? (r.n < 0 ? MENOS : '') + k : `${num(r)}·${k}`}${resto(b)}`;
const leiPG = (a1, q, expoente) =>
  `${rInt(a1) && Math.abs(a1.n) === 1 ? (a1.n < 0 ? MENOS : '') : `${num(a1)}·`}${baseRac(q)}<sup>${expoente}</sup>`;
const EXP_N1 = `<i>n</i>${MENOS}1`;

function qLei(prog, tipoRazao, cfg) {
  const pa = prog === 'pa';
  for (let t = 0; t < 300; t++) {
    const r = razaoDe(prog, tipoRazao, cfg.basico);
    const a1 = primeiroDe(prog, r, cfg.basico);
    const sub = pesado([['escrever', 5], ['ler', 4], ['soma', pa && !cfg.basico ? 3 : 0]]);
    const b = rSub(a1, r);

    if (sub === 'escrever') {
      if (primeiros(a1, r, prog, 3).some((x) => !cabe(x, 5000, 200))) continue;
      const lei = `${aN('n')} = ${pa ? leiPA(r, b) : leiPG(a1, r, EXP_N1)}`;
      return questao(`Escreva a fórmula do termo geral da ${NOME[prog]} ${seqHtml(primeiros(a1, r, prog, 3))}.`, lei, [
        ...abre(cfg, prog), ...passoRazao(prog, a1, r),
        mat(pa ? `${aN('n')} = ${num(a1)} + (<i>n</i> ${MENOS} 1)·${parRac(r)}`
               : `${aN('n')} = ${num(a1)}·${baseRac(r)}${N1}`),
      ]);
    }

    if (sub === 'ler') {
      const n = faixa(pa, cfg.basico, [[10, 30], [4, 8], [5, 12], [3, 6]]);
      const an = termoDe(prog, a1, r, n), a2 = termoDe(prog, a1, r, 2);
      if (!cabe(an, 99999, 1000)) continue;
      const lei = pa ? leiPA(r, b) : leiPG(a1, r, EXP_N1);
      const passos = pa ? [
        mat(`${aN(1)} = ${leiPAem(r, b, 1)} = ${num(a1)}`),
        mat(`${aN(2)} = ${leiPAem(r, b, 2)} = ${num(a2)}`),
        mat(`<i>r</i> = ${num(a2)} ${MENOS} ${parRac(a1)} = ${num(r)}`),
        nota('A razão é sempre o número que multiplica <i>n</i>.'),
        mat(`${aN(n)} = ${leiPAem(r, b, n)} = ${num(an)}`),
      ] : [
        mat(`${aN(1)} = ${leiPG(a1, r, 0)} = ${num(a1)}`),
        nota(`De um termo para o outro o expoente aumenta 1: a razão é a base da potência, <i>q</i> = ${num(r)}.`),
        mat(`${aN(n)} = ${leiPG(a1, r, n - 1)} = ${num(an)}`),
      ];
      return questao(`O termo geral de uma ${NOME[prog]} é ${junto(`${aN('n')} = ${lei}`)}. Determine o primeiro termo, a razão e ${aN(n)}.`,
        `${aN(1)} = ${num(a1)}, ${LETRA[prog]} = ${num(r)} e ${aN(n)} = ${num(an)}`, passos);
    }

    /* Sₙ = (r/2)·n² + (a₁ − r/2)·n */
    const A = rDiv(r, rac(2)), B = rSub(a1, A);
    if (B.d > 4) continue;
    const S1 = a1, S2 = rSoma(a1, rSoma(a1, r));
    const lei = htmlSoma([{ c: A, s: '<i>n</i><sup>2</sup>' }, { c: B, s: '<i>n</i>' }]);
    const em = (k) => `${Math.abs(rVal(A)) === 1 ? (A.n < 0 ? MENOS : '') : `${num(A)}·`}${k}<sup>2</sup>${rZero(B) ? '' : ` ${B.n < 0 ? MENOS : '+'} ${num(rac(Math.abs(B.n), B.d))}·${k}`}`;
    return questao(`A soma dos <i>n</i> primeiros termos de uma PA é ${junto(`${Sn('n')} = ${lei}`)}. Determine o primeiro termo e a razão.`,
      `${aN(1)} = ${num(a1)} e <i>r</i> = ${num(r)}`, [
        nota('A soma de um termo só é o próprio primeiro termo:'),
        mat(`${aN(1)} = ${Sn(1)} = ${em(1)} = ${num(S1)}`),
        mat(`${Sn(2)} = ${em(2)} = ${num(S2)}`),
        mat(`${aN(2)} = ${Sn(2)} ${MENOS} ${Sn(1)} = ${num(S2)} ${MENOS} ${parRac(S1)} = ${num(rSub(S2, S1))}`),
        mat(`<i>r</i> = ${aN(2)} ${MENOS} ${aN(1)} = ${num(rSub(S2, S1))} ${MENOS} ${parRac(S1)} = ${num(r)}`),
      ]);
  }
  return null;
}

function qInterpolar(prog, tipoRazao, cfg) {
  const pa = prog === 'pa';
  for (let t = 0; t < 400; t++) {
    const r = razaoDe(prog, tipoRazao, cfg.basico);
    const a1 = primeiroDe(prog, r, cfg.basico);
    const k = pa ? inteiro(2, cfg.basico ? 4 : 7) : inteiro(2, 4);
    const ts = primeiros(a1, r, prog, k + 2);
    if (ts.some((x) => !cabe(x, 5000, 100))) continue;
    /* k + 1 par na PG: q e −q serviriam, então o enunciado pede meios positivos */
    const par = !pa && k % 2 === 1;
    if (par && (r.n < 0 || a1.n < 0)) continue;
    const ult = ts[k + 1], meios = ts.slice(1, -1);
    const p = [...abre(cfg, prog),
      nota(`Com os dois extremos são ${k + 2} termos: ${aN(1)} = ${num(a1)} e ${aN(k + 2)} = ${num(ult)}.`)];
    if (pa) {
      p.push(mat(`${num(ult)} = ${num(a1)} + ${k + 1}<i>r</i>${LOGO}<i>r</i> = ${num(rSub(ult, a1))} ÷ ${k + 1} = ${num(r)}`));
    } else {
      p.push(mat(`${num(ult)} = ${num(a1)}·<i>q</i><sup>${k + 1}</sup>${LOGO}<i>q</i><sup>${k + 1}</sup> = ${num(rDiv(ult, a1))}${LOGO}<i>q</i> = ${num(r)}`));
      if (par) p.push(nota('A raiz negativa também existe, mas daria meios negativos.'));
    }
    p.push(nota(`A ${NOME[prog]} completa é ${seqToda(ts)}.`));
    return questao(
      `Interpole ${k} meios ${pa ? 'aritméticos' : 'geométricos'}${par ? ' positivos' : ''} entre ${num(a1)} e ${num(ult)}.`,
      `${meios.slice(0, -1).map(num).join(', ')} e ${num(meios[k - 1])}`, p);
  }
  return null;
}

/* ==========================================================================
   7) TRÊS TERMOS: achar x, soma e produto
   ========================================================================== */
const X = '<i>x</i>';
const expr = (c, d) => htmlSoma([{ c: rac(c), s: X }, { c: rac(d), s: '' }]);
/* Parênteses só quando a expressão tem dois termos ou começa com menos. */
const emPar = (c, d) => ((c && d) || c < 0 || (!c && d < 0) ? `(${expr(c, d)})` : expr(c, d));

function qAcharX(prog, tipoRazao, cfg) {
  const pede = (es) => `Determine ${X} para que <span class="seq">(${es.join(', ')})</span> seja, nessa ordem, uma ${NOME[prog]}.`;

  for (let t = 0; t < 4000; t++) {
    if (prog === 'pa') {
      const x = tipoRazao === 'fracionaria' ? rac(naoZero(cfg.basico ? 1 : -9, 9), escolhe([2, 2, 3]))
                                            : rac(cfg.basico ? inteiro(1, 8) : naoZero(-6, 9));
      const c = cfg.basico ? [inteiro(0, 1), inteiro(0, 2), inteiro(0, 3)] : [inteiro(-1, 3), inteiro(0, 4), inteiro(-1, 5)];
      const K = c[0] + c[2] - 2 * c[1];
      if (K === 0) continue;
      const m = cfg.basico ? 6 : 9, d = [inteiro(-m, m), inteiro(-m, m)];
      const val = (i) => rSoma(rMul(rac(c[i]), x), rac(d[i]));
      const d2 = rSub(rSub(rMul(rac(2), val(1)), val(0)), rMul(rac(c[2]), x));
      if (!rInt(d2) || Math.abs(d2.n) > 2 * m) continue;
      d.push(d2.n);
      const ts = [val(0), val(1), val(2)], r = rSub(ts[1], ts[0]);
      if (rZero(r) || rInt(r) !== (tipoRazao === 'inteira') || c.some((k, i) => k === 0 && d[i] === 0)) continue;
      const es = c.map((k, i) => expr(k, d[i]));
      return questao(pede(es), `${X} = ${num(x)}`, [
        nota('Numa PA, o dobro do termo do meio é a soma dos vizinhos:'),
        mat(`2·${emPar(c[1], d[1])} = ${emPar(c[0], d[0])} + ${emPar(c[2], d[2])}`),
        mat(`${expr(2 * c[1], 2 * d[1])} = ${expr(c[0] + c[2], d[0] + d[2])}`),
      ], [nota(`Conferindo: a PA é ${seqToda(ts)}, de razão ${num(r)}.`)]);
    }

    /* PG com termos mx + d: ao quadrado, o x² aparece dos dois lados e some */
    const q = razaoDe('pg', tipoRazao, cfg.basico);
    const a = rac(q.d * q.d * inteiro(1, 6) * (cfg.basico || moeda(0.75) ? 1 : -1));
    const ts = primeiros(a, q, 'pg', 3);
    const m = cfg.basico ? 1 : pesado([[1, 6], [2, 3], [3, 1]]);
    const x = cfg.basico ? inteiro(1, 9) : naoZero(-9, 12);
    const d = ts.map((v) => v.n - m * x);
    if (ts.some((v) => !rInt(v) || Math.abs(v.n) > (cfg.basico ? 60 : 150)) || d.some((k) => Math.abs(k) > 60)) continue;
    const es = d.map((k) => expr(m, k));
    const quad = `${m === 1 ? '' : m * m}${X}<sup>2</sup>`;
    const lado = (b, c) => `${quad}${b ? ` ${b < 0 ? MENOS : '+'} ${Math.abs(b) === 1 ? '' : Math.abs(b)}${X}` : ''}${resto(rac(c))}`;
    const K = 2 * m * d[1] - m * (d[0] + d[2]), T = d[0] * d[2] - d[1] * d[1];
    const produto = `${emPar(m, d[0])}${d[0] && d[2] ? '' : '·'}${emPar(m, d[2])}`;
    return questao(pede(es), `${X} = ${num(rac(x))}`, [
      nota('Numa PG, o quadrado do termo do meio é o produto dos vizinhos:'),
      mat(`${d[1] || m > 1 ? `(${es[1]})` : es[1]}<sup>2</sup> = ${produto}`),
      mat(`${lado(2 * m * d[1], d[1] * d[1])} = ${lado(m * (d[0] + d[2]), d[0] * d[2])}`),
      nota('O termo em <i>x</i><sup>2</sup> é igual dos dois lados e se cancela:'),
      mat(`${htmlSoma([{ c: rac(Math.abs(K)), s: X }])} = ${num(rac(K < 0 ? -T : T))}`),
    ], [nota(`Conferindo: a PG é ${seqToda(ts)}, de razão ${num(q)}.`)]);
  }
  return null;
}

function qTresTermos(prog, tipoRazao, cfg) {
  for (let t = 0; t < 400; t++) {
    if (prog === 'pa') {
      const m = cfg.basico ? inteiro(3, 10) : naoZero(-8, 12), r = cfg.basico ? inteiro(1, 5) : inteiro(2, 9);
      const ts = [m - r, m, m + r];
      if (ts.includes(0) || (cfg.basico && m < r)) continue;
      const P = ts[0] * ts[1] * ts[2];
      return questao(
        `Três números formam uma PA crescente. A soma deles é ${num(rac(3 * m))} e o produto é ${num(rac(P))}. Quais são os números?`,
        `${num(rac(ts[0]))}, ${num(rac(ts[1]))} e ${num(rac(ts[2]))}`, [
          nota(`Escreva os três como ${X} ${MENOS} <i>r</i>, ${X} e ${X} + <i>r</i>: na soma, a razão some.`),
          mat(`3${X} = ${num(rac(3 * m))}${LOGO}${X} = ${num(rac(m))}`),
          mat(`(${num(rac(m))} ${MENOS} <i>r</i>)·${parRac(rac(m))}·(${num(rac(m))} + <i>r</i>) = ${num(rac(P))}`),
          mat(`${m * m} ${MENOS} <i>r</i><sup>2</sup> = ${num(rac(P / m))}${LOGO}<i>r</i><sup>2</sup> = ${r * r}`),
          nota(`A PA é crescente, então <i>r</i> = ${r}.`),
        ]);
    }
    const q = tipoRazao === 'inteira' ? rac(escolhe(cfg.basico ? [2, 3, 4] : [2, 2, 3, 3, 4, 5]))
                                      : escolhe(cfg.basico ? [rac(3, 2), rac(5, 2), rac(4, 3)]
                                        : [rac(3, 2), rac(3, 2), rac(4, 3), rac(5, 2), rac(5, 3), rac(5, 4), rac(7, 2)]);
    const m = q.n * q.d * inteiro(1, 15);
    if (m > (tipoRazao === 'fracionaria' ? 40 : cfg.basico ? 15 : 30)) continue;
    const ts = [rDiv(rac(m), q), rac(m), rMul(rac(m), q)];
    const S = ts.reduce((s, x) => s + x.n, 0);
    const g = mdc(m, S - m), [a, b] = [m / g, -(S - m) / g];
    return questao(
      `Três números formam uma PG crescente. O produto deles é ${num(rac(m ** 3))} e a soma é ${S}. Quais são os números?`,
      `${ts.slice(0, 2).map(num).join(', ')} e ${num(ts[2])}`, [
        nota(`Escreva os três como ${X} ÷ <i>q</i>, ${X} e ${X}·<i>q</i>: no produto, a razão some.`),
        mat(`${X}<sup>3</sup> = ${num(rac(m ** 3))}${LOGO}${X} = ${m}`),
        mat(`${htmlFrac(m, '<i>q</i>')} + ${m} + ${m}<i>q</i> = ${S}`),
        nota(`Multiplicando por <i>q</i>${g > 1 ? ` e dividindo por ${g}` : ''}:`),
        ...passosQuad(a, b, a, 'q'),
        nota(`A PG é crescente e os termos são positivos, então <i>q</i> = ${num(q)}.`),
      ]);
  }
  return null;
}

/* ==========================================================================
   8) QUANTOS TERMOS SOMAR, DÍZIMAS E MÚLTIPLOS
   ========================================================================== */
/* n pela soma, na PA: r·n² + (2a₁ − r)·n − 2S = 0, já sem denominador e
   dividida por `g`. */
function passosQuantos(a1, r, S, g) {
  const an = leiPA(r, rSub(a1, r));
  const soma = htmlSoma([{ c: r, s: '<i>n</i>' }, { c: rSub(rMul(rac(2), a1), r), s: '' }]);
  const m = r.d * a1.d;
  const [a, b, c] = [rMul(r, rac(m)), rMul(rSub(rMul(rac(2), a1), r), rac(m)), rMul(S, rac(-2 * m))].map((x) => x.n / g);
  const s = a < 0 ? -1 : 1;
  return [
    mat(`${aN('n')} = ${num(a1)} + (<i>n</i> ${MENOS} 1)·${parRac(r)} = ${an}`),
    mat(`${htmlFrac(`(${soma})·<i>n</i>`, 2)} = ${num(S)}`),
    ...passosQuad(s * a, s * b, s * c, 'n'),
    nota('Só a raiz positiva pode contar termos.'),
  ];
}

function qQuantos(prog, tipoRazao, cfg) {
  const pa = prog === 'pa';
  for (let t = 0; t < 600; t++) {
    const r = razaoDe(prog, tipoRazao, cfg.basico);
    const a1 = primeiroDe(prog, r, cfg.basico);
    const n = faixa(pa, cfg.basico, [[6, 20], [4, 9], [4, 10], [3, 6]]);
    const S = pa ? somaPA(a1, r, n) : somaPG(a1, r, n);
    if (rZero(a1) || !cabe(S, pa ? (cfg.basico ? 300 : 999) : (cfg.basico ? MAX_BASICO : 99999), pa ? 1 : 300)) continue;
    const html = `Quantos termos da ${NOME[prog]} ${seqHtml(primeiros(a1, r, prog, 3))} é preciso somar, a partir do primeiro, para obter ${num(S)}?`;

    if (pa) {
      /* com S e r de mesmo sinal, uma raiz é negativa e a resposta é única */
      if (S.n * r.n <= 0) continue;
      const m = r.d, b = rMul(rSub(rMul(rac(2), a1), r), rac(m)).n;
      const g = mdc(mdc(Math.abs(r.n), Math.abs(b)), Math.abs(2 * m * S.n));
      if ((b * b + 8 * r.n * m * S.n) / (g * g) > 10000) continue;   // raiz de Δ até 100
      return questao(html, `${n} termos`, [...abre(cfg, 'somaPA'), ...passoRazao('pa', a1, r), ...passosQuantos(a1, r, S, g)]);
    }
    const p = rPow(r, n), d = rSub(r, rac(1));
    return questao(html, `${n} termos`, [
      ...abre(cfg, 'somaPG'), ...passoRazao('pg', a1, r),
      mat(`${num(a1)}·(${baseRac(r)}<sup><i>n</i></sup> ${MENOS} 1) ÷ ${parRac(d)} = ${num(S)}`),
      mat(`${baseRac(r)}<sup><i>n</i></sup> ${MENOS} 1 = ${num(S)}·${parRac(d)} ÷ ${parRac(a1)} = ${num(rSub(p, rac(1)))}`),
      mat(`${baseRac(r)}<sup><i>n</i></sup> = ${num(p)} = ${baseRac(r)}<sup>${n}</sup>`),
      mat(`<i>n</i> = ${n}`),
    ]);
  }
  return null;
}

function qDizima(prog, tipoRazao, cfg) {
  const digitos = pesado([[1, 5], [2, 4]]);
  const P = digitos === 1 ? inteiro(1, 8) : (() => { let k; do k = inteiro(1, 98); while (k % 11 === 0); return k; })();
  const periodo = String(P).padStart(digitos, '0');
  const parteInt = cfg.basico ? 0 : pesado([[0, 5], [1, 1], [2, 1]]);
  /* dígito antes do período; igual ao último do período, ele faria parte dele */
  let ante = '';
  if (!cfg.basico && moeda(0.4)) { do ante = String(inteiro(0, 9)); while (ante === periodo.at(-1)); }

  const base = 10 ** ante.length, casa = 10 ** digitos;
  const dizima = `${parteInt},${ante}${periodo.repeat(3)}…`;
  const [a1, a2] = [base * casa, base * casa * casa].map((d) => htmlFrac(P, milhar(d)));
  const q = rac(1, casa), S = rac(P, base * (casa - 1));
  const fora = rSoma(rac(parteInt), rac(Number(ante || 0), base));
  const total = rSoma(fora, S);
  /* o que fica fora da PG aparece com o denominador da leitura: 2/10, e não 1/5 */
  const partes = [...(parteInt ? [String(parteInt)] : []), ...(Number(ante) ? [htmlFrac(ante, base)] : [])];
  return questao(
    `Use a soma dos infinitos termos de uma PG para achar a fração geratriz de ${dizima}`,
    `${dizima} = ${num(total)}`, [
      ...abre(cfg, 'infinita'),
      mat(`${dizima} = ${[...partes, a1, a2, '…'].join(' + ')}`),
      nota(`${partes.length ? 'A parte que se repete é uma' : 'É uma'} PG infinita de ${aN(1)} = ${a1} e <i>q</i> = ${num(q)}.`),
      mat(`S = ${a1} ÷ (1 ${MENOS} ${num(q)}) = ${a1} ÷ ${num(rSub(rac(1), q))} = ${num(S)}`),
      ...(partes.length ? [mat(`${[...partes, num(S)].join(' + ')} = ${num(total)}`)] : []),
    ]);
}

function qMultiplos(prog, tipoRazao, cfg) {
  for (let t = 0; t < 200; t++) {
    const k = cfg.basico ? inteiro(2, 10) : inteiro(3, 19);
    const lo = cfg.basico ? 10 * inteiro(1, 5) + inteiro(-3, 3) : inteiro(10, 300);
    const hi = lo + k * inteiro(...(cfg.basico ? [6, 20] : [12, 60])) + inteiro(0, k - 1);
    /* limites que não são múltiplos: "entre" não deixa dúvida */
    if (lo % k === 0 || hi % k === 0 || hi > 999) continue;
    const a1 = Math.ceil(lo / k) * k, an = Math.floor(hi / k) * k, n = (an - a1) / k + 1;
    const S = somaPA(rac(a1), rac(k), n);
    const querSoma = moeda(0.45);
    return questao(
      querSoma ? `Calcule a soma de todos os múltiplos de ${k} entre ${lo} e ${hi}.` : `Quantos múltiplos de ${k} existem entre ${lo} e ${hi}?`,
      querSoma ? `${Sn(n)} = ${num(S)}` : `${n} múltiplos`, [
        ...abre(cfg, 'pa', ...(querSoma ? ['somaPA'] : [])),
        nota(`O primeiro múltiplo depois de ${lo} é ${a1}, e o último antes de ${hi} é ${an}. É uma PA de razão ${k}.`),
        ...contaPosicao(rac(a1), rac(k), rac(an), n),
        ...(querSoma ? [mat(`${Sn(n)} = ${contaSomaPA(rac(a1), rac(an), n)} = ${num(S)}`)] : []),
      ]);
  }
  return null;
}

/* ==========================================================================
   9) CATÁLOGO
   A chave é progressão-tipo. `razoes: null` é o tipo que não se filtra por
   razão: na dízima ela é sempre 1/10 ou 1/100; nos múltiplos, o próprio número.
   ========================================================================== */
const NOMES = {
  termo: 'termo geral', lei: 'fórmula do termo geral', rec: 'reconhecer', interp: 'interpolação',
  soma: 'somas', quantos: 'quantos termos somar', diz: 'dízimas', mult: 'múltiplos num intervalo',
  x: 'achar x', tres: 'três termos', prob: 'problemas', probc: 'mais problemas',
};
const IF = ['inteira', 'fracionaria'], IFA = ['inteira', 'fracionaria', 'alternada'];
const familia = (prog, tipo, razoes, gerar) => ({ nome: `${NOME[prog]} · ${NOMES[tipo]}`, prog, tipo, razoes, gerar });

export const FAMILIAS = {
  'pa-termo':   familia('pa', 'termo',   IF,          qTermo),
  'pa-lei':     familia('pa', 'lei',     IF,          qLei),
  'pa-rec':     familia('pa', 'rec',     IF,          qReconhecer),
  'pa-interp':  familia('pa', 'interp',  IF,          qInterpolar),
  'pa-soma':    familia('pa', 'soma',    IF,          qSoma),
  'pa-quantos': familia('pa', 'quantos', IF,          qQuantos),
  'pa-mult':    familia('pa', 'mult',    null,        qMultiplos),
  'pa-x':       familia('pa', 'x',       IF,          qAcharX),
  'pa-tres':    familia('pa', 'tres',    ['inteira'], qTresTermos),
  'pa-prob':    familia('pa', 'prob',    ['inteira'], deMoldes(MOLDES)),
  'pa-probc':   familia('pa', 'probc',   IF,          deMoldes(MOLDES_MAIS)),
  'pg-termo':   familia('pg', 'termo',   IFA,         qTermo),
  'pg-lei':     familia('pg', 'lei',     IFA,         qLei),
  'pg-rec':     familia('pg', 'rec',     IFA,         qReconhecer),
  'pg-interp':  familia('pg', 'interp',  IFA,         qInterpolar),
  'pg-soma':    familia('pg', 'soma',    IFA,         qSoma),
  'pg-quantos': familia('pg', 'quantos', IFA,         qQuantos),
  'pg-diz':     familia('pg', 'diz',     null,        qDizima),
  'pg-x':       familia('pg', 'x',       IFA,         qAcharX),
  'pg-tres':    familia('pg', 'tres',    IF,          qTresTermos),
  'pg-prob':    familia('pg', 'prob',    IF,          deMoldes(MOLDES)),
  'pg-probc':   familia('pg', 'probc',   IF,          deMoldes(MOLDES_MAIS)),
};

export const PESO_RAZAO = { inteira: 1, fracionaria: 0.7, alternada: 0.55, livre: 1 };
