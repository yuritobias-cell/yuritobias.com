/* Corrida ao 20: quem ganha de cada casa é descoberto jogando todas as continuações até a meta, sem resto de divisão.
   Com isso se conferem o texto da análise, as casas vencedoras e as jogadas do computador. A vez dele é testada com
   um relógio de mentira, clicando em "Nova partida" e trocando as opções enquanto ele pensa. */
import { readFileSync } from 'node:fs';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';

const C = await import(U + 'corrida.js');
const R = relato('Corrida ao 20');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const um = (l) => l[sorte(0, l.length - 1)];
const OPONENTES = ['cpu-smart', 'cpu-random', 'human'];
const limpo = (h) =>
  h
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

/* ganha[t]: quem vai jogar com o total em t consegue forçar a vitória? */
function forca(meta, passo) {
  const ganha = Array(meta + 1).fill(false); // na meta, o outro acabou de vencer
  for (let t = meta - 1; t >= 0; t--) for (let s = 1; s <= passo; s++) if (t + s <= meta && !ganha[t + s]) ganha[t] = true;
  return ganha;
}

// ---- todas as metas e avanços: casas, análise e estratégia
for (let meta = 10; meta <= 40; meta++)
  for (const passo of [2, 3, 4]) {
    const onde = `meta ${meta}, 1 a ${passo}`;
    const e = { ...C.novo(), meta, passo };
    const ganha = forca(meta, passo);
    const boas = ganha.flatMap((g, t) => (t > 0 && !g ? [t] : [])); // dizer t deixa o outro perdido
    const a = C.analise(e);
    confere(a.intro.match(/são: ([\d, ]+)\.$/)?.[1] === boas.join(', '), 'casas vencedoras do texto', onde, a.intro, boas);
    confere(a.intro.startsWith(`Com meta ${meta} e avanços de 1 a ${passo},`), 'abertura da análise', onde, a.intro);
    for (let n = 0; n <= meta; n++) confere(C.vencedora(e, n) === boas.includes(n), 'casa marcada na trilha', onde, n);

    const [, r, m, meta2, m2, r2] =
      a.formula.match(/resto (\d+) na divisão por (\d+) \(pois (\d+) mod (\d+) = (\d+)\)$/)?.map(Number) ?? [];
    confere(r === r2 && m === m2 && meta2 === meta && r < m && (meta - r) % m === 0, 'fórmula', onde, a.formula);
    confere(
      boas.every((n) => (n - r) % m === 0) &&
        boas.length === Array.from({ length: meta }, (_, i) => i + 1).filter((n) => (n - r) % m === 0).length,
      'fórmula não dá as casas',
      onde,
      a.formula,
    );

    const [quem, alvo, max, soma, de, em] = [
      ...a.raciocinio.matchAll(/diz (\d+) garante o (\d+)|no máximo (\d+)|exatamente (\d+)|desce de (\d+) em (\d+)/g),
    ].flatMap((x) => x.slice(1).filter(Boolean).map(Number));
    confere(quem === boas.at(-2) && alvo === meta && max === passo, 'raciocínio: quem garante', onde, a.raciocinio);
    confere(
      boas.slice(1).every((n, i) => n - boas[i] === soma) && de === soma && em === soma,
      'raciocínio: a cadeia',
      onde,
      a.raciocinio,
    );

    const primeiro = /quem começa vence sempre/.test(a.geral);
    confere(
      primeiro === ganha[0] && !primeiro === /o segundo jogador vence sempre/.test(a.geral),
      'quem vence com jogo perfeito',
      onde,
      a.geral,
    );
    if (primeiro) {
      const [, abre, completa] = a.geral.match(/abrir dizendo (\d+) e, .* para somar (\d+)\./)?.map(Number) ?? [];
      confere(abre === boas[0] && abre <= passo && completa === soma, 'como abrir', onde, a.geral);
    } else confere(a.geral.includes(`${meta} é múltiplo de ${soma}`) && meta % soma === 0, 'múltiplo', onde, a.geral);

    // o computador: legal sempre; o estrategista não deixa passar vitória, e o casual usa todas as jogadas
    for (let t = 0; t < meta; t++) {
      const pode = [];
      for (let s = 1; s <= passo && t + s <= meta; s++) pode.push(s);
      confere(String(C.jogadas(e, t)) === String(pode), 'jogadas possíveis', onde, t, C.jogadas(e, t));
      for (const oponente of ['cpu-smart', 'cpu-random']) {
        const usou = new Set(Array.from({ length: 60 }, () => C.escolhe({ ...e, oponente }, t)));
        confere(
          [...usou].every((s) => pode.includes(s)),
          'computador fez jogada ilegal',
          onde,
          oponente,
          t,
          [...usou],
        );
        if (oponente === 'cpu-smart' && ganha[t])
          confere(
            [...usou].every((s) => !ganha[t + s]),
            'estrategista deixou passar a vitória',
            onde,
            t,
            [...usou],
          );
        else confere(usou.size === pode.length, 'computador só usa uma jogada', onde, oponente, t, [...usou]);
      }
    }
  }

// ---- partidas inteiras, com relógio de mentira
/* As regras refeitas à parte: vez alternada, avanço de 1 a k, acaba na meta. */
function fiscal(e, p, onde) {
  let total = 0;
  let vez = e.comeca;
  for (const d of p.ditos) {
    confere(d.jogador === vez, 'jogou fora da vez', onde, e, p.ditos);
    confere(d.total - total >= 1 && d.total - total <= e.passo && d.total <= e.meta, 'avanço ilegal', onde, e, p.ditos);
    total = d.total;
    vez = 3 - vez;
  }
  confere(p.total === total, 'total errado', onde, p);
  confere(p.vencedor === (total === e.meta ? p.ditos.at(-1).jogador : 0), 'vencedor', onde, p);
  if (!p.vencedor) confere(p.vez === vez, 'de quem é a vez', onde, p);
}
let partidas = 0;
for (let i = 0; i < casos(1500); i++) {
  const marcados = new Map();
  let ids = 0;
  let avisos = [];
  let doAluno = 0; // jogadas que o teste fez como gente
  let mesa = null;
  mesa = C.mesa(
    { oponente: um(OPONENTES), comeca: sorte(1, 2), meta: sorte(10, 40), passo: sorte(2, 4) },
    { mudou: (f) => avisos.push(f), liga: (f) => (marcados.set(++ids, f), ids), desliga: (r) => marcados.delete(r) },
  );
  confere(!marcados.size, 'o relógio ligou antes da hora');
  mesa.nova();
  let ditos = 0;
  for (let k = 0; k < 60; k++) {
    const { e, p } = mesa;
    const maquina = e.oponente !== 'human';
    const vezDela = maquina && p.vez === 2 && !p.vencedor;
    confere(marcados.size === (vezDela ? 1 : 0), 'relógios ligados', marcados.size, e, p);
    confere(mesa.pensando() === vezDela, 'diz que está pensando', e, p);
    fiscal(e, p, 'no meio');
    confere(
      p.ditos.filter((d) => !maquina || d.jogador === 1).length === doAluno,
      'alguém jogou no lugar do aluno',
      e,
      p.ditos,
      doAluno,
    );
    avisos = [];
    const acao = sorte(0, 19);
    if (acao < 2 || p.vencedor) {
      // nova partida ou troca de opção, inclusive com o computador pensando
      if (p.vencedor) {
        partidas++;
        confere(
          C.resultado(e, p) ===
            (!maquina
              ? `Jogador ${p.vencedor} venceu — disse ${e.meta} primeiro!`
              : p.vencedor === 1
                ? `Você venceu — disse ${e.meta} primeiro!`
                : 'O computador venceu desta vez.'),
          'frase do resultado',
          C.resultado(e, p),
        );
        confere(!mesa.avanca(1), 'jogou depois do fim', e, p);
      }
      if (sorte(0, 1)) mesa.e.comeca = 3 - mesa.e.comeca;
      if (sorte(0, 1)) mesa.e.oponente = um(OPONENTES);
      if (sorte(0, 1)) mesa.e = { ...mesa.e, meta: sorte(10, 40), passo: sorte(2, 4) };
      mesa.nova();
      doAluno = 0;
      ditos = 0;
      confere(String(avisos) === 'nova' && !mesa.p.ditos.length && mesa.p.total === 0, 'nova partida', avisos, mesa.p);
    } else if (vezDela) {
      confere(!mesa.avanca(1) && p.ditos.length === ditos, 'jogou enquanto o computador pensava', e, p);
      const [[id, f]] = marcados;
      marcados.delete(id);
      f();
      ditos++;
      confere(String(avisos) === 'jogada' && mesa.p.ditos.length === ditos, 'jogada do computador', avisos, mesa.p);
    } else {
      confere(!mesa.avanca(um([0, -1, e.passo + 1, 1.5, NaN])) && !avisos.length, 'aceitou jogada ilegal', e, p);
      confere(mesa.avanca(um(C.jogadas(e, p.total))), 'recusou jogada boa', e, p);
      doAluno++;
      ditos++;
      confere(avisos[0] === 'jogada' && mesa.p.ditos.length === ditos, 'aviso da jogada', avisos);
    }
  }
}

// ---- jogando certo, o aluno vence o estrategista sempre que a análise diz que dá
for (let meta = 10; meta <= 40; meta++)
  for (const passo of [2, 3, 4])
    for (const comeca of [1, 2]) {
      const e = { oponente: 'cpu-smart', comeca, meta, passo };
      const ganha = forca(meta, passo);
      const alunoPode = comeca === 1 ? ganha[0] : !ganha[0];
      const p = C.partida(e);
      while (!p.vencedor) {
        const bom = [1, 2, 3, 4].find((s) => s <= passo && p.total + s <= meta && !ganha[p.total + s]);
        C.joga(e, p, p.vez === 1 ? (bom ?? 1) : C.escolhe(e, p.total));
      }
      confere(p.vencedor === (alunoPode ? 1 : 2), 'quem vence com os dois jogando certo', e, p.vencedor);
    }

// ---- registro
for (let i = 0; i < casos(200); i++) {
  let l = [];
  const espera = [];
  for (let k = sorte(1, 75); k > 0; k--) {
    const e = { oponente: um(OPONENTES), comeca: sorte(1, 2), meta: sorte(10, 40), passo: sorte(2, 4) };
    const p = { vencedor: sorte(1, 2) };
    l = C.anota(l, e, p);
    const outro =
      e.oponente === 'human'
        ? ['Pessoa', 'J2', 'Jogador 2']
        : [e.oponente === 'cpu-smart' ? 'Estrategista' : 'Casual', 'CPU', 'Computador'];
    espera.push(
      `${e.meta} · 1–${e.passo} ${outro[0]} ${e.comeca === 1 ? 'J1' : outro[1]} ${p.vencedor === 1 ? 'Jogador 1' : outro[2]}`,
    );
  }
  const quer = espera.slice(-60).map((t, n) => `${n + 1} ${t}`);
  const linhas = (t) => [...t.matchAll(/<tr>(<td.*?)<\/tr>/g)].map((x) => limpo(x[1]));
  confere(String(linhas(C.tabela(l))) === String(quer), 'tabela do registro', linhas(C.tabela(l)).slice(-2), quer.slice(-2));
  confere(JSON.stringify(C.leRegistro(JSON.stringify(l))) === JSON.stringify(l), 'registro guardado e relido');
}
const boa = { target: 20, maxStep: 2, mode: 'cpu-smart', first: 1, winner: 2 };
for (const [t, n] of [
  [null, 0],
  ['', 0],
  ['{', 0],
  ['{}', 0],
  ['"x"', 0],
  ['[null, 3, "a", {}]', 0],
  [
    JSON.stringify([
      boa,
      { ...boa, target: '<img src=x>' },
      { ...boa, mode: 'toString' },
      { ...boa, maxStep: 9 },
      { ...boa, first: 0 },
      { ...boa, winner: 3 },
      boa,
    ]),
    2,
  ],
  [JSON.stringify(Array(80).fill(boa)), 60],
])
  confere(C.leRegistro(t).length === n, 'registro estragado', String(t).slice(0, 60), C.leRegistro(t).length);
confere(/Nenhuma partida/.test(C.tabela([])), 'registro vazio');

// ---- link e campos
const inicio = JSON.stringify(C.novo());
confere(C.paraLink(C.novo()) === '', 'a partida padrão não precisa de nada no link', C.paraLink(C.novo()));
for (let meta = 10; meta <= 40; meta++)
  for (const passo of [2, 3, 4])
    for (const oponente of OPONENTES)
      for (const comeca of [1, 2]) {
        const e = { oponente, comeca, meta, passo };
        const l = C.paraLink(e);
        confere(JSON.stringify(C.doLink(l)) === JSON.stringify(e), 'o link não devolve a partida', l, e);
        confere(
          /^[\w=&]*$/.test(l) &&
            l.split('&').filter(Boolean).length ===
              [meta !== 20, passo !== 2, oponente !== 'cpu-smart', comeca !== 1].filter(Boolean).length,
          'link com sobra',
          l,
        );
      }
confere(
  C.paraLink({ oponente: 'cpu-random', comeca: 2, meta: 21, passo: 3 }) === 'm=21&k=3&o=casual&q=2',
  'os links já enviados mudaram de forma',
);
for (const t of [
  '',
  'm=9',
  'm=41',
  'm=',
  'm=2e1',
  'm=3e1',
  'k=3x',
  'm=-20',
  'm=15.5',
  'k=1',
  'k=5',
  'k=x',
  'q=0',
  'q=3',
  'o=',
  'o=toString',
  'o=cpu-smart',
  'o=<b>',
  'nada=1',
  '%%%',
])
  confere(JSON.stringify(C.doLink(t)) === inicio, 'link estragado', t);
for (const [t, n] of [
  ['', 20],
  ['abc', 20],
  ['5', 10],
  ['-3', 10],
  ['99', 40],
  ['25', 25],
  ['25.9', 25],
  ['10', 10],
  ['40', 40],
])
  confere(C.ajustaMeta(t) === n, 'meta digitada', t, C.ajustaMeta(t));

// ---- os campos da página oferecem o que as regras aceitam
const pagina = readFileSync(new URL('src/pages/ferramentas/corrida-ao-20.astro', RAIZ), 'utf8');
const opcoes = (id) =>
  [...pagina.match(new RegExp(`<select id="${id}">(.*?)</select>`, 's'))[1].matchAll(/value="([^"]+)"/g)].map((x) => x[1]);
confere(String(opcoes('cfg-mode')) === String(OPONENTES), 'oponentes na página', opcoes('cfg-mode'));
confere(String(opcoes('cfg-step')) === String(C.PASSOS), 'avanços na página', opcoes('cfg-step'));
confere(String(opcoes('cfg-first')) === '1,2', 'quem começa na página', opcoes('cfg-first'));
confere(
  pagina.includes(`min="${C.META[0]}" max="${C.META[1]}"`) && pagina.includes(`Meta (${C.META[0]} a ${C.META[1]})`),
  'limites da meta na página',
);

R.fim(`${mil(feitas)} conferências, ${mil(partidas)} partidas inteiras`);
