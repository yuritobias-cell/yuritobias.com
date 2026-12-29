/* Inteiros e frações: lê cada questão como o aluno a vê, refaz a conta com um avaliador
   próprio (racionais exatos) e confere o enunciado, cada linha do gabarito e a resposta. */
import { U, SEMENTE, casos, relato, mil } from './apoio/ambiente.mjs';
import { md, q, mais, op, vez, inv, ig, v, T, avalia, corrente } from './apoio/ler-contas.mjs';

const M = await import(U + 'matematica.js');
const { FAMILIAS, conjuntosDe } = await import(U + 'inteiros-fracoes.js');
const N = casos(700),
  R = relato('inteiros e frações');

const FR = '-?\\{\\d+¦\\d+\\}',
  NUM = `(?:${FR}|-?\\d+)`;
const numeros = (txt) => (txt.match(new RegExp(NUM, 'g')) ?? []).map(avalia);

/* --- a reta: posição em pixels → número, só pelos rótulos impressos --------- */
function leReta(svg) {
  const tr = [...svg.matchAll(/<line class="t" x1="([\d.]+)"/g)].map((m) => Number(m[1]));
  const rot = [...svg.matchAll(/<text class="v" x="([\d.]+)"[^>]*>(−?\d+)</g)].map((m) => [
    Number(m[1]),
    Number(m[2].replace('−', '-')),
  ]);
  const pts = [...svg.matchAll(/<circle cx="([\d.]+)".*?<text class="p"[^>]*>([A-C])</g)].map((m) => [m[2], Number(m[1])]);
  const idx = (x) => tr.findIndex((y) => Math.abs(x - y) < 0.06);
  const [a, b] = [rot[0], rot[rot.length - 1]];
  const passos = tr.map((x, i) => i && x - tr[i - 1]).slice(1);
  if (Math.max(...passos) - Math.min(...passos) > 0.21) throw new Error('tracinhos desiguais');
  const valorDe = (i) => mais(q(a[1]), q((i - idx(a[0])) * (b[1] - a[1]), idx(b[0]) - idx(a[0])));
  for (const [x, n] of rot) if (!ig(valorDe(idx(x)), q(n))) throw new Error('rótulo fora do lugar');
  return Object.fromEntries(
    pts.map(([l, x]) => {
      if (idx(x) < 0) throw new Error('ponto fora do tracinho');
      return [l, valorDe(idx(x))];
    }),
  );
}
const letras = (txt) =>
  Object.fromEntries([...txt.matchAll(new RegExp(`([ABC]) = (${NUM})`, 'g'))].map((m) => [m[1], avalia(m[2])]));
const mesmas = (a, b) => ['A', 'B', 'C'].every((l) => a[l] && b[l] && ig(a[l], b[l]));

/* --- problemas: cada molde refeito a partir do texto ------------------------ */
const F = '(\\{\\d+¦\\d+\\})',
  Z = '(-?[\\d.]+)';
const PROBLEMAS = [
  [`marcava ${Z} °C\\. .* subiu ${Z} °C e, à noite, caiu ${Z} °C`, (a, s, d) => mais(mais(a, s), op(d))],
  [
    `tinha R\\$ ${Z},00\\. Saíram dela ${Z} pagamentos de R\\$ ${Z},00 .* depósito de R\\$ ${Z},00`,
    (s, k, c, d) => mais(mais(s, op(vez(k, c))), d),
  ],
  [`sai do andar ${Z}, desce ${Z} andar(?:es)? e sobe ${Z}\\.`, (a, d, s) => mais(mais(a, op(d)), s)],
  [
    `azul marcou ${Z} gols e sofreu ${Z}; o time verde marcou ${Z} e sofreu ${Z}\\.`,
    (a, b, c, d) => mais(mais(c, op(d)), op(mais(a, op(b)))),
  ],
  [`está ${Z} metros abaixo .* sobe ${Z} metros por minuto\\. .* depois de ${Z} minutos`, (p, u, t) => mais(op(p), vez(u, t))],
  [
    `cada acerto vale ${Z} pontos e cada erro vale ${Z}\\. .* acerta ${Z} perguntas e erra ${Z}\\?`,
    (g, p, a, r) => mais(vez(g, a), vez(p, r)),
  ],
  [`está a ${Z} °C, .* baixa ${Z} °C por hora\\. .* chega a ${Z} °C`, (a, u, f) => vez(mais(a, op(f)), inv(u))],
  [`mínima foi de ${Z} °C, e a máxima, de ${Z} °C`, (a, m) => mais(m, op(a))],
  [`leu ${F} de um livro no sábado e ${F} no domingo`, (f, g) => mais([1, 1], op(mais(f, g)))],
  [`reservatório de ${Z} litros está com ${F} da capacidade`, (t, f) => vez(t, mais([1, 1], op(f)))],
  [`leva ${F} de xícara .* para ${Z} receitas`, (f, k) => vez(f, k)],
  [`fita de ${Z} metros .* pedaços de ${F} de metro`, (t, f) => vez(t, inv(f))],
  [`${F} dos alunos praticam algum esporte, e ${F} deles`, (f, g) => vez(f, g)],
  [`gastou ${F} do dinheiro que tinha e ficou com R\\$ ${Z},00`, (f, r) => vez(r, inv(mais([1, 1], op(f))))],
  [`caminhou ${F} de quilômetro de manhã e ${F} de quilômetro à tarde`, (f, g) => mais(f, g)],
  [`terreno de ${Z} m², ${F} da área é horta e ${F} é pomar`, (t, f, g) => vez(t, mais([1, 1], op(mais(f, g))))],
].map(([re, conta]) => [new RegExp(re), conta]);
const usados = new Set();

/* --- o que cada tipo tem de cumprir ----------------------------------------- */
const semOrdem = (txt) => txt.replace(/^[^:?]*[:?] ?/, '');
const CONFERE = {
  conta(t, r) {
    return ig(avalia(t), avalia(r));
  },
  reta(t, r, x) {
    if (t.startsWith('Que números')) return mesmas(leReta(x.html), letras(r));
    if (/<circle/.test(x.html)) throw new Error('a reta para marcar já vem marcada');
    return mesmas(letras(t), leReta(x.resposta));
  },
  ordem(t, r) {
    if (t.startsWith('Complete')) {
      const cheio = [...r.matchAll(new RegExp(`(\\|?${NUM}\\|?) ([<>=]) (\\|?${NUM}\\|?)`, 'g'))];
      const vazio = cheio.map((m) => `${m[1]} □ ${m[3]}`).join(' ');
      return (
        semOrdem(t.replace('<, > ou =', '')) === vazio &&
        cheio.length === (t.match(/□/g) ?? []).length &&
        cheio.every(([, a, s, b]) => {
          const d = v(avalia(a)) - v(avalia(b));
          return s === (Math.abs(d) < 1e-12 ? '=' : d < 0 ? '<' : '>');
        })
      );
    }
    const cresce = t.includes('ordem crescente'),
      l = numeros(r),
      dado = numeros(semOrdem(t));
    return (
      l.length === dado.length &&
      l.every((a) => dado.some((b) => ig(a, b))) &&
      !r.includes(cresce ? '>' : '<') &&
      l.every((a, i) => !i || (cresce ? v(l[i - 1]) < v(a) : v(l[i - 1]) > v(a)))
    );
  },
  modulo(t, r) {
    if (t.startsWith('Escreva o oposto')) {
      const [a] = numeros(t),
        [o, m] = numeros(r);
      return ig(o, op(a)) && ig(m, [Math.abs(a[0]), a[1]]);
    }
    if (t.startsWith('Na reta')) {
      const [a, b] = numeros(t),
        d = mais(a, op(b));
      return ig(avalia(r), [Math.abs(d[0]), d[1]]);
    }
    if (t.startsWith('Que números')) {
      const [d, a] = numeros(t),
        l = numeros(r);
      return l.length === 2 && ig(l[0], mais(a, op(d))) && ig(l[1], mais(a, d));
    }
    return CONFERE.conta(t, r);
  },
  equiv(t, r) {
    if (t.startsWith('Simplifique')) return CONFERE.conta(semOrdem(t), r) && semOrdem(t) !== r;
    return Boolean(corrente(semOrdem(t).replace('□', r)));
  },
  conv(t, r) {
    const pede = t.includes('decimal') ? /^-?\d+,\d+$/ : t.includes('misto') ? /^\(\d+ \+ \{\d+¦\d+\}\)$/ : new RegExp(`^${FR}$`);
    return pede.test(r) && CONFERE.conta(semOrdem(t), r);
  },
  parte(t, r) {
    let m;
    if ((m = t.match(new RegExp(`^Calcule ${F} de (\\d+)\\.$`)))) return ig(vez(avalia(m[1]), avalia(m[2])), avalia(r));
    if ((m = t.match(new RegExp(`^${F} de um número é (\\d+)\\. Qual`)))) return ig(vez(avalia(m[1]), avalia(r)), avalia(m[2]));
    m = t.match(/^Que fração de (\d+) é (\d+)\?$/);
    return ig(vez(avalia(r), avalia(m[1])), avalia(m[2]));
  },
  lacuna(t, r) {
    return Boolean(corrente(semOrdem(t).replace('□', `(${r})`)));
  },
  vf(t, r) {
    const julga = (f) => {
      const [, a, s, b] = f.match(/^(.*?) ([<>=≠]) (.*)$/),
        d = v(avalia(a)) - v(avalia(b));
      return { '=': !d, '≠': d !== 0, '<': d < 0, '>': d > 0 }[s];
    };
    const vale = julga(semOrdem(t));
    return vale ? r === 'Verdadeira' : r.startsWith('Falsa. O certo é ') && julga(r.slice(17));
  },
  prob(t, r) {
    const i = PROBLEMAS.findIndex(([re]) => re.test(t));
    if (i < 0) throw new Error('molde sem conferência');
    usados.add(i);
    const certo = PROBLEMAS[i][1](
      ...t
        .match(PROBLEMAS[i][0])
        .slice(1)
        .map((x) => avalia(x)),
    );
    return ig(leResposta(r), certo);
  },
};
/** "−R$ 25,00", "800 litros", "Andar −3", "{3¦8} do livro". */
function leResposta(r) {
  const m = r.replace(/-R\$ /, 'R$ -').match(new RegExp(`${FR}|-?\\d+(?:\\.\\d{3})*`));
  return avalia(m[0]);
}

const ESTRANHO = /NaN|undefined|null|Infinity|--|\+ -(?!\{?\d)|\(\)/;
let feitas = 0,
  linhasLidas = 0;

for (const [k, f] of Object.entries(FAMILIAS))
  for (const c of ['int', 'frac']) {
    if (!f[c]) continue;
    for (const basico of [true, false])
      for (const neg of c === 'int' ? [true] : [true, false]) {
        if (!conjuntosDe(k, [c], neg).length) continue;
        const onde = `${k}-${c} ${basico ? 'introdutório' : 'padrão'}${neg ? '' : ' sem negativas'}`;
        const cfg = { basico, neg, regra: true },
          semente = onde + SEMENTE;

        /* Lembrar a regra não pode mudar o sorteio: o link guarda só a semente. */
        const lista = (regra) => {
          M.semear(semente);
          return Array.from({ length: 40 }, () => f[c]({ ...cfg, regra })?.html).join();
        };
        if (lista(true) !== lista(false)) R.falha('a regra mudou o sorteio', onde);

        M.semear(semente);
        for (let i = 0; i < N; i++) {
          const x = f[c](cfg);
          if (!x) {
            R.falha('não saiu questão', onde);
            continue;
          }
          feitas++;
          const t = T(x.html),
            r = T(x.resposta),
            todos = [t, r, ...x.passos.map((p) => T(p.html))];
          try {
            const tipo = CONFERE[k] ?? CONFERE.conta;
            if (!tipo(t, r, x)) R.falha('resposta errada', onde, t, r);

            for (const s of todos) if (ESTRANHO.test(s)) R.falha('texto estranho', onde, s);
            const finais = x.passos.filter((p) => p.final);
            if (finais.length !== 1 || !x.passos.at(-1).final) R.falha('gabarito sem fim', onde, t);
            if (T(finais[0].html).replace(/^= /, '') !== r)
              R.falha('última linha diferente da resposta', onde, t, T(finais[0].html));

            /* Toda fração da resposta é irredutível e tem denominador maior que 1. */
            if (k !== 'vf')
              for (const [, n, d] of r.matchAll(/\{(\d+)¦(\d+)\}/g)) {
                const dada = k === 'ordem' && t.includes(`{${n}¦${d}}`);
                if (!dada && (md(+n, +d) !== 1 || +d === 1)) R.falha('fração por simplificar', onde, t, r);
              }
            if (c === 'frac' && !neg && /-/.test(r.replace(/Falsa.*/, '')) && k !== 'vf')
              R.falha('negativo onde não devia', onde, t, r);
            if (c === 'frac' && !neg && /\(-|^-/.test(semOrdem(t))) R.falha('negativo no enunciado', onde, t);

            /* As linhas do meio: cada igualdade vale, e as que começam por "=" valem a resposta. */
            const antes = [];
            for (const p of x.passos.filter((y) => y.tipo === 'mat' && !y.final)) {
              if (antes.includes(p.html)) R.falha('linha repetida', onde, t, T(p.html));
              antes.push(p.html);
              for (const pedaco of p.html.split(/&nbsp;(?:e&nbsp;)?&nbsp;|&nbsp;e&nbsp;/)) {
                const s = T(pedaco)
                  .replace(/^(e|Azul:|Verde:|Horta:|Pomar:) ?/, '')
                  .replace(/, que valem.*/, '')
                  .replace(/^.* vale /, '')
                  .replace(/ de (?=[\d{])/g, ' · ')
                  .replace(/ e$/, '')
                  .trim();
                if (!s) continue;
                const val = corrente(s);
                linhasLidas++;
                if (s.startsWith('=') && !ig(val, avalia(r))) R.falha('linha do gabarito com outro valor', onde, t, s);
              }
            }
          } catch (e) {
            R.falha('não deu para ler', onde, t, r, e.message);
          }
        }
      }
  }
if (usados.size !== PROBLEMAS.length)
  R.falha(
    'molde de problema que nunca saiu',
    PROBLEMAS.map((_, i) => i)
      .filter((i) => !usados.has(i))
      .join(),
  );
R.fim(`${mil(feitas)} questões e ${mil(linhasLidas)} linhas de gabarito`);
