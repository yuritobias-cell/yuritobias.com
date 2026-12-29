/* ==========================================================================
   CORRIDA AO 20 — as regras, a vez do computador, a análise, o registro e o
   link da ferramenta /ferramentas/corrida-ao-20.

   Nada aqui toca na página. A configuração `e` (ver novo()) diz como se joga;
   a partida `p` (ver partida()) diz o que já foi dito. Quem junta as duas é a
   mesa(): só ela põe o computador para jogar, e uma partida nova desliga o
   relógio da anterior — sem isso, a jogada atrasada cairia na vez do aluno.
   ========================================================================== */

export const META = [10, 40], PASSOS = [2, 3, 4];
/* O nome de cada oponente no link. As chaves são as do registro já guardado nos aparelhos. */
const OPONENTES = { 'cpu-smart': 'estrategista', 'cpu-random': 'casual', human: 'pessoa' };
export const novo = () => ({ oponente: 'cpu-smart', comeca: 1, meta: 20, passo: 2 });

export const contraMaquina = (e) => e.oponente !== 'human';
export const nome = (e, jogador) => (jogador === 1 ? 'Jogador 1' : contraMaquina(e) ? 'Computador' : 'Jogador 2');
/** O que foi digitado vira uma meta que existe. */
export const ajustaMeta = (texto) => { const n = parseInt(texto, 10); return Number.isNaN(n) ? novo().meta : Math.min(META[1], Math.max(META[0], n)); };

/* ---------- regras ---------- */
export const partida = (e) => ({ total: 0, vez: e.comeca, ditos: [], vencedor: 0 });
export const jogadas = (e, total) => Array.from({ length: Math.min(e.passo, e.meta - total) }, (_, i) => i + 1);
/** Avança `s` na vez de quem está jogando. Devolve se a jogada valeu. */
export function joga(e, p, s) {
  if (p.vencedor || !jogadas(e, p.total).includes(s)) return false;
  p.total += s;
  p.ditos.push({ jogador: p.vez, total: p.total });
  if (p.total === e.meta) p.vencedor = p.vez;
  else p.vez = 3 - p.vez;
  return true;
}

/* ---------- estratégia ----------
   Quem diz uma casa vencedora completa cada rodada para somar passo + 1, até a meta. */
const rodada = (e) => e.passo + 1, resto = (e) => e.meta % rodada(e);
export const vencedora = (e, n) => n > 0 && n % rodada(e) === resto(e);
export const casas = (e) => Array.from({ length: e.meta }, (_, i) => i + 1).filter((n) => vencedora(e, n));
/** A jogada do computador: o estrategista vai à casa vencedora quando ela está ao alcance; no resto, sorteia. */
export function escolhe(e, total) {
  const l = jogadas(e, total);
  return (e.oponente === 'cpu-smart' && l.find((s) => vencedora(e, total + s))) || l[Math.floor(Math.random() * l.length)];
}

/** A partida em andamento. `mudou('nova' | 'jogada')` é chamada a cada mudança. */
export function mesa(e, { mudou, pensa = 650, liga = (f, t) => setTimeout(f, t), desliga = (r) => clearTimeout(r) }) {
  let relogio = null;
  const m = { e, p: partida(e), pensando: () => relogio !== null };
  const segue = (fato) => {
    if (!m.p.vencedor && m.p.vez === 2 && contraMaquina(m.e))
      relogio = liga(() => { relogio = null; joga(m.e, m.p, escolhe(m.e, m.p.total)); segue('jogada'); }, pensa);
    mudou(fato);
  };
  m.nova = () => { if (relogio !== null) desliga(relogio); relogio = null; m.p = partida(m.e); segue('nova'); };
  m.avanca = (s) => { if (relogio !== null || !joga(m.e, m.p, s)) return false; segue('jogada'); return true; };
  return m;
}

/* ---------- textos ---------- */
export const resultado = (e, p) => (!contraMaquina(e) ? `${nome(e, p.vencedor)} venceu — disse ${e.meta} primeiro!`
  : p.vencedor === 1 ? `Você venceu — disse ${e.meta} primeiro!` : 'O computador venceu desta vez.');

/** O modo análise. A página já traz no HTML o texto da partida padrão, tirado daqui. */
export function analise(e) {
  const { meta, passo } = e, m = rodada(e), r = resto(e);
  return {
    intro: `Com meta ${meta} e avanços de 1 a ${passo}, as casas vencedoras são: ${casas(e).join(', ')}.`,
    formula: `casa vencedora ⇔ resto ${r} na divisão por ${m} (pois ${meta} mod ${m} = ${r})`,
    raciocinio: `O raciocínio é regressivo: quem diz ${meta - m} garante o ${meta}, porque o adversário avança no máximo ${passo} e qualquer resposta dele deixa a meta ao seu alcance — cada rodada completa soma exatamente ${m}. Repetindo o argumento, a cadeia de casas seguras desce de ${m} em ${m}.`,
    geral: r
      ? `Com jogo perfeito, quem começa vence sempre: basta abrir dizendo ${r} e, daí em diante, completar cada rodada para somar ${m}. Mude a meta e o avanço máximo e verifique que a regra geral se mantém: meta N com passos de 1 a k ⇒ casas de resto N mod (k+1).`
      : `Aqui ${meta} é múltiplo de ${m}: quem começa não alcança nenhuma casa vencedora na primeira jogada — com jogo perfeito, o segundo jogador vence sempre. Experimente trocar quem começa!`,
  };
}

/* ---------- registro ----------
   As últimas partidas, no próprio aparelho: { target, maxStep, mode, first, winner }. */
export const GUARDA = 60;
const inteiro = (n, a, b) => Number.isInteger(n) && n >= a && n <= b;
const partidaBoa = (g) => !!g && inteiro(g.target, ...META) && PASSOS.includes(g.maxStep) && Object.hasOwn(OPONENTES, g.mode) && inteiro(g.first, 1, 2) && inteiro(g.winner, 1, 2);
/** O que vier estragado do aparelho é deixado de lado. */
export function leRegistro(texto) {
  try { const l = JSON.parse(texto); return Array.isArray(l) ? l.filter(partidaBoa).slice(-GUARDA) : []; } catch { return []; }
}
export const anota = (l, e, p) => [...l, { target: e.meta, maxStep: e.passo, mode: e.oponente, first: e.comeca, winner: p.vencedor }].slice(-GUARDA);
export function tabela(l) {
  if (!l.length) return '<p class="score-empty">Nenhuma partida concluída ainda.</p>';
  const contra = { 'cpu-smart': 'Estrategista', 'cpu-random': 'Casual', human: 'Pessoa' };
  const linhas = l.map((g, i) => `<tr><td class="mono">${i + 1}</td><td class="mono">${g.target} · 1–${g.maxStep}</td><td>${contra[g.mode]}</td>`
    + `<td>${g.first === 1 ? 'J1' : g.mode === 'human' ? 'J2' : 'CPU'}</td><td><span class="w${g.winner}">${nome({ oponente: g.mode }, g.winner)}</span></td></tr>`);
  return `<table class="score"><thead><tr><th>#</th><th>Meta · passos</th><th>Contra</th><th>Começou</th><th>Venceu</th></tr></thead><tbody>${linhas.join('')}</tbody></table>`;
}

/* ---------- link ----------
   Só o que difere do início entra: #m=21&k=3&o=casual&q=2. A análise aberta fica de fora, para não entregar a estratégia. */
export function paraLink(e) {
  const i = novo(), q = new URLSearchParams();
  if (e.meta !== i.meta) q.set('m', e.meta);
  if (e.passo !== i.passo) q.set('k', e.passo);
  if (e.oponente !== i.oponente) q.set('o', OPONENTES[e.oponente]);
  if (e.comeca !== i.comeca) q.set('q', e.comeca);
  return q.toString();
}
/** O que vier errado no link fica como no início. */
export function doLink(texto) {
  const q = new URLSearchParams(texto), e = novo(), n = (k) => (/^\d{1,2}$/.test(q.get(k) ?? '') ? Number(q.get(k)) : NaN);
  if (inteiro(n('m'), ...META)) e.meta = n('m');
  if (PASSOS.includes(n('k'))) e.passo = n('k');
  if (inteiro(n('q'), 1, 2)) e.comeca = n('q');
  e.oponente = Object.keys(OPONENTES).find((k) => OPONENTES[k] === q.get('o')) ?? e.oponente;
  return e;
}
