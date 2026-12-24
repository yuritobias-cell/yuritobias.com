/* ==========================================================================
   TROCAR UMA QUESTÃO SÓ — nas ferramentas geradoras de lista.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js). A página precisa
   do campo escondido `trocas` (com `trocas: ''` no PADRAO) e do botão
   `desfazer`; os botões de cada questão vêm de folha.js, com `cfg.trocar`.

   O campo guarda "A4.2,B7.1": na versão A, a questão 4 está na substituta
   número 2. Por ser um campo como os outros, vai sozinho para a URL e o QR.
   ========================================================================== */
import { $, ROTULOS } from './folha.js';
import { semear } from './matematica.js';

const MAX = 999;
const TENTATIVAS = 60;

/* O que vem da URL é entrada de fora: o que não tem este formato é descartado. */
const ler = () => new Map($('trocas').value.split(',')
  .map((t) => /^([A-H]\d{1,2})\.(\d{1,3})$/.exec(t)).filter(Boolean)
  .map(([, onde, n]) => [onde, Number(n)]));

/**
 * `semente()`     — a semente da lista atual.
 * `sorteia(fam)`  — sorteia uma questão daquele tipo, ou null.
 * `aoTrocar(qs)`  — recebe as listas, já com as trocas, e pinta.
 */
export function trocador({ semente, sorteia, aoTrocar }) {
  let sorteadas = [];        // as listas como a semente as sorteou
  let listas = [];           // as mesmas, já com as questões trocadas

  /* Depende só da semente, da posição e de n — nunca das outras trocas. É o que
     faz o link devolver a mesma folha, e uma troca não mexer nas vizinhas. */
  function substituta(iv, iq, n) {
    semear(`${semente()}/${ROTULOS[iv]}${iq + 1}.${n}`);
    for (let t = 0; t < 40; t++) {
      const q = sorteia(sorteadas[iv][iq].fam);
      if (q) return q;
    }
    return null;
  }

  function mostra() {
    listas = sorteadas.map((qs) => qs.slice());
    const validas = [...ler()].filter(([onde, n]) => {
      const iv = ROTULOS.indexOf(onde[0]), iq = Number(onde.slice(1)) - 1;
      const q = n && sorteadas[iv] && sorteadas[iv][iq] ? substituta(iv, iq, n) : null;
      if (q) listas[iv][iq] = q;
      return q;
    });
    $('trocas').value = validas.map(([onde, n]) => `${onde}.${n}`).join(',');
    $('desfazer').hidden = !validas.length;
    $('desfazer').textContent = validas.length === 1 ? 'Desfazer a troca' : `Desfazer as ${validas.length} trocas`;
    aoTrocar(listas);
  }

  /* O número da próxima substituta que ainda não apareceu: nem na folha, nem nas
     trocas anteriores desta questão. Com poucas opções marcadas elas acabam; aí
     serve qualquer uma que não esteja na folha agora. */
  function proxima(iv, iq, atual) {
    const naFolha = new Set(listas[iv].map((q) => q.html));
    const jaVistas = new Set(sorteadas[iv].map((q) => q.html));
    for (let n = Math.max(1, atual - TENTATIVAS); n < atual; n++) jaVistas.add(substituta(iv, iq, n)?.html);
    let reserva = null;
    for (let i = 1; i <= TENTATIVAS; i++) {
      const n = ((atual + i - 1) % MAX) + 1;
      const q = substituta(iv, iq, n);
      if (!q || naFolha.has(q.html)) continue;
      if (!jaVistas.has(q.html)) return n;
      reserva ??= n;
    }
    return reserva;
  }

  $('saida').addEventListener('click', (ev) => {
    const b = ev.target.closest('.troca');
    if (!b) return;
    const iv = Number(b.dataset.v), iq = Number(b.dataset.i);
    const onde = ROTULOS[iv] + (iq + 1);
    const trocas = ler();
    const n = proxima(iv, iq, trocas.get(onde) || 0);
    if (!n) {
      $('aviso').hidden = false;
      $('aviso').textContent = `Não há outra questão desse tipo para pôr no lugar da ${iq + 1} com as opções marcadas.`;
      return;
    }
    trocas.set(onde, n);
    $('trocas').value = [...trocas].map(([k, x]) => `${k}.${x}`).join(',');
    mostra();
    /* a folha foi refeita: devolve o foco ao botão da mesma questão */
    $('saida').querySelector(`.troca[data-v="${iv}"][data-i="${iq}"]`)?.focus();
  });
  $('desfazer').addEventListener('click', () => { $('trocas').value = ''; mostra(); });

  return {
    /* Lista recém-sorteada: aplica as trocas que estiverem no campo e pinta. */
    recebe(qs) { sorteadas = qs; mostra(); },
    /* Lista nova ou controle mexido: as trocas eram da lista anterior. */
    esquece() { $('trocas').value = ''; $('desfazer').hidden = true; },
  };
}
