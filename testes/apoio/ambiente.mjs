/* O que todos os testes compartilham: onde está o código, um sorteio que se repete
   igual a cada execução e o relato no fim.

   Os testes não usam as contas dos módulos para conferi-los: leem o que sai na tela
   ou na folha (o HTML, o SVG, os itens em milímetros) e refazem a conta por outro
   caminho. Ver README, "Testes". */
export const U = new URL('../../src/utils/', import.meta.url).href;
export const RAIZ = new URL('../../', import.meta.url);

/* Sorteio fixo: um teste que falhasse só às vezes barraria a publicação por acaso.
   SEMENTE=2 npm test   sorteia outros casos. */
let s = ((Number(process.env.SEMENTE) || 1) * 2654435761) >>> 0;
Math.random = () => {
  s = (s + 0x6d2b79f5) >>> 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return ((t ^ (t >>> 14)) >>> 0) / 2 ** 32;
};

/** Sufixo das sementes próprias dos geradores, para SEMENTE valer neles também. */
export const SEMENTE = process.env.SEMENTE ? `#${process.env.SEMENTE}` : '';

/** Quantos casos testar. PROFUNDIDADE=20 npm test   testa vinte vezes mais. */
export const casos = (n) => Math.max(1, Math.round(n * (Number(process.env.PROFUNDIDADE) || 1)));

/** Junta as falhas e, no fim, escreve o resumo e decide se o teste passou. */
export function relato(nome) {
  const falhas = new Map();
  return {
    falha(oque, ...onde) {
      const f = falhas.get(oque) ?? { n: 0, exemplos: [] };
      f.n++;
      if (f.exemplos.length < 2)
        f.exemplos.push(
          onde
            .map((x) => (typeof x === 'string' ? x : JSON.stringify(x)))
            .join(' ')
            .slice(0, 400),
        );
      falhas.set(oque, f);
    },
    fim(resumo) {
      const total = [...falhas.values()].reduce((t, f) => t + f.n, 0);
      console.log(`${total ? '✘' : '✔'} ${nome}: ${resumo}${total ? ` — ${total} falhas` : ''}`);
      for (const [oque, f] of [...falhas].slice(0, 12)) console.log(`   ${f.n}× ${oque}\n      ${f.exemplos.join('\n      ')}`);
      if (total) process.exitCode = 1;
    },
  };
}

export const mil = (n) => n.toLocaleString('pt-BR');
