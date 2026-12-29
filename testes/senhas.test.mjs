/* Testador de senhas: as filas são geradas por inteiro, girando os caracteres como um hodômetro, sem potência nem
   divisão. Os tempos por extenso são lidos de volta e comparados com a conta; a busca é refeita senha por senha. */
import { readFileSync } from 'node:fs';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';

const S = await import(U + 'senhas.js');
const R = relato('Testador de senhas');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const um = (l) => l[sorte(0, l.length - 1)];
const num = (t) => Number(t.replace(/\./g, '').replace(',', '.'));

// ---- os símbolos, refeitos pelos códigos dos caracteres
const faixa = (a, b) => {
  let t = '';
  for (let c = a.charCodeAt(0); c <= b.charCodeAt(0); c++) t += String.fromCharCode(c);
  return t;
};
const SIMB = {
  10: faixa('0', '9'),
  36: faixa('0', '9') + faixa('a', 'z'),
  62: faixa('0', '9') + faixa('a', 'z') + faixa('A', 'Z'),
};
confere(Object.keys(S.CONJUNTOS).join() === '10,36,62', 'conjuntos');
for (const c in SIMB)
  confere(S.CONJUNTOS[c].simbolos === SIMB[c] && new Set(SIMB[c]).size === Number(c), 'símbolos do conjunto', c);

// ---- a fila, percorrida senha por senha
function* fila(c, tam) {
  const roda = Array(tam).fill(0),
    simb = SIMB[c];
  for (;;) {
    yield roda.map((i) => simb[i]).join('');
    let k = tam - 1;
    while (k >= 0 && roda[k] === simb.length - 1) roda[k--] = 0;
    if (k < 0) return;
    roda[k]++;
  }
}
for (const [c, tam] of [
  [10, 2],
  [10, 3],
  [10, 4],
  [36, 2],
  [36, 3],
  [62, 2],
  [62, 3],
]) {
  let p = 0,
    certo = true,
    onde = '';
  for (const s of fila(c, tam)) {
    p++;
    if (S.posicao(s, c) !== p || S.naPosicao(p, c, tam) !== s) {
      certo = false;
      onde ||= `${s} ${p}`;
    }
    feitas++;
  }
  confere(certo, 'lugar na fila', c, tam, onde);
  confere(S.total(c, tam) === p, 'total da fila', c, tam, p);
  const [antes, pot, tot] = S.conta(c, tam).split(' = ');
  confere(
    antes.split(' × ').length === tam &&
      antes.split(' × ').every((x) => x === String(c)) &&
      pot === `${c}<sup>${tam}</sup>` &&
      num(tot) === p,
    'conta escrita',
    S.conta(c, tam),
  );
}
// as filas grandes, por amostra: vizinhas na fila só diferem do último caractere que ainda pode subir
for (let i = 0; i < casos(3000); i++) {
  const c = um([36, 62]),
    s = Array.from({ length: 4 }, () => um([...SIMB[c]])).join(''),
    p = S.posicao(s, c);
  let depois = 0;
  for (const x of s) depois = depois * c + (c - 1 - SIMB[c].indexOf(x)); // quantas vêm depois dela
  confere(p + depois === S.total(c, 4) && S.naPosicao(p, c, 4) === s, 'lugar na fila de 4', c, s, p);
}
confere(S.total(62, 4) === 62 * 62 * 62 * 62, 'total de 62⁴');
for (const [s, c, r] of [
  ['12a4', 10, 'a'],
  ['Ab1', 36, 'A'],
  ['a b', 62, ' '],
  ['ção', 62, 'ç'],
  ['Zz09', 62, ''],
  ['09', 10, ''],
])
  confere(S.estranho(s, c) === r, 'caractere fora do conjunto', s, c);

// ---- o sorteio: todas com a mesma chance, da primeira à última
for (const c of [10, 36, 62])
  for (const tam of S.TAMANHOS) {
    confere(
      S.sorteia(c, tam, () => 0) === SIMB[c][0].repeat(tam) && S.sorteia(c, tam, () => 1 - 1e-12) === SIMB[c].at(-1).repeat(tam),
      'pontas do sorteio',
      c,
      tam,
    );
    const N = casos(4000),
      dec = Array(10).fill(0);
    let soma = 0;
    for (let i = 0; i < N; i++) {
      const f = S.posicao(S.sorteia(c, tam), c) / S.total(c, tam);
      soma += f;
      dec[Math.min(9, Math.floor(f * 10))]++;
    }
    confere(Math.abs(soma / N - 0.5) < 0.025, 'média do sorteio', c, tam, soma / N);
    confere(
      dec.every((d) => Math.abs(d / N - 0.1) < 0.03),
      'sorteio por décimos da fila',
      c,
      tam,
      dec,
    );
  }

// ---- os tempos por extenso, lidos de volta
const ANO = 365 * 24 * 3600;
const UN = {
  segundo: 1,
  minuto: 60,
  hora: 3600,
  dia: 24 * 3600,
  ano: ANO,
  'mil anos': 1e3 * ANO,
  'milhão de anos': 1e6 * ANO,
  'bilhão de anos': 1e9 * ANO,
  'trilhão de anos': 1e12 * ANO,
};
const singular = (u) => u.replace(/ões de/, 'ão de').replace(/^(segundo|minuto|hora|dia|ano)s$/, '$1');
function tempo(s) {
  const t = S.duracao(s);
  if (s < 0.001) return confere(t === 'menos de 0,001 s', 'tempo mínimo', s, t);
  if (s < 1) return confere(t === 'menos de 1 segundo', 'tempo menor que 1 s', s, t);
  const m = t.match(/^(≈ )?([\d.,]+) (.+)$/),
    u = m && singular(m[3]);
  confere(m && UN[u], 'tempo sem unidade', s, t);
  if (!m || !UN[u]) return;
  const v = num(m[2]),
    dif = Math.abs(v * UN[u] - s);
  confere(dif <= UN[u] * (v < 10 ? 0.0501 : 0.501), 'tempo longe da conta', s, t);
  confere(Boolean(m[1]) === dif > 1e-9 * s, 'sinal de aproximado', s, t);
  confere(u === 'mil anos' || v < 2 === (m[3] === u), 'plural', s, t);
  const teto = {
    segundo: 60,
    minuto: 60,
    hora: 24,
    dia: 365,
    ano: 1000,
    'mil anos': 1000,
    'milhão de anos': 1000,
    'bilhão de anos': 1000,
  }[u];
  confere(v >= 1 && (!teto || v < teto), 'unidade pequena ou grande demais', s, t);
}
for (const s of [
  0,
  0.0005,
  0.001,
  0.999,
  1,
  1.04,
  1.96,
  9.96,
  59.4,
  59.6,
  60,
  3599,
  3600,
  86399,
  86400,
  ANO - 1,
  ANO,
  999.6 * ANO,
  1e6 * ANO,
  999.9e6 * ANO,
  1e12 * ANO,
])
  tempo(s);
for (let i = 0; i < casos(6000); i++) tempo(10 ** (Math.random() * 24 - 4));
for (let i = 0; i < casos(1500); i++) {
  const s = Math.random() * 700,
    m = S.relogio(s).match(/^(?:(\d+) min)?(?: ?(\d+) s)?$/),
    v = m && Number(m[1] ?? 0) * 60 + Number(m[2] ?? 0);
  confere(m && v >= s - 1e-6 && v < s + 1 && Number(m[2] ?? 0) < 60, 'relógio', s, S.relogio(s));
}
for (const [a, b, t] of [
  [1, 10000, '0,01%'],
  [1, 14776336, 'menos de 0,01%'],
  [7393, 10000, '73,93%'],
  [5, 10, '50%'],
  [10, 10, '100%'],
])
  confere(S.pct(a, b) === t, 'porcentagem', a, b, S.pct(a, b));

/* A duração escrita no fim da busca: "1,48 s", "147,9 s" ou "menos de 0,01 s". */
const segundos = (t, s) =>
  t === 'menos de 0,01 s'
    ? s > 0 && s < 0.01
    : Math.abs(num(t.replace(' s', '')) - s) <= (s < 10 ? 0.0051 : 0.051) && (t !== '0 s' || s === 0);

// ---- a busca, refeita senha por senha: a de número k termina de ser testada em k ÷ velocidade
const livre = () => ({ conj: um([10, 36, 62]), tam: um(S.TAMANHOS), vel: um(S.VELOCIDADES), limite: sorte(10, 600) });
let achadas = 0,
  perdidas = 0;
for (let i = 0; i < casos(2500); i++) {
  const e = livre(),
    s = S.sorteia(e.conj, e.tam),
    b = S.busca(e, s),
    k = S.posicao(s, e.conj);
  confere(b.alvo === k && b.total === SIMB[e.conj].length ** s.length && b.cabem === e.vel * e.limite, 'começo da busca', e, s);
  const quando = k / e.vel,
    da = quando <= e.limite;
  confere(b.da === da, 'aviso de que dá tempo', e, s);
  let antes = 0;
  for (const t of [0, Math.random() * e.limite, quando - 0.4 / e.vel, quando, e.limite, e.limite + 5]
    .filter((x) => x >= 0)
    .sort((x, y) => x - y)) {
    const p = S.passo(b, t),
      util = Math.min(t, e.limite);
    confere(
      p.feitas <= k && p.feitas / e.vel <= util + 1e-6 && (p.feitas === k || (p.feitas + 1) / e.vel > util - 1e-6),
      'senhas testadas até o momento',
      e,
      s,
      t,
      p,
    );
    confere(p.achou === (da && t >= quando - 1e-9), 'achou na hora certa', e, s, t, p);
    confere(p.acabou === (p.achou || t >= e.limite), 'fim da busca', e, s, t, p);
    confere(p.atual === S.naPosicao(Math.max(1, p.feitas), e.conj, s.length) && p.feitas >= antes, 'tentativa mostrada', e, t, p);
    confere(Math.abs(p.resta - Math.max(0, e.limite - t)) < 1e-9, 'tempo restante', e, t, p);
    antes = p.feitas;
  }
  // o texto do fim
  const parou = Math.random() < 0.3,
    f = parou ? sorte(0, Math.min(k, b.cabem)) : S.passo(b, e.limite).feitas,
    r = S.fim(b, f, parou);
  if (f === k) {
    achadas++;
    const m = r.texto.match(/^“(\w+)” foi a tentativa nº ([\d.]+) de ([\d.]+) possíveis \((.+?) da fila\), em (.+? s)\.$/);
    confere(
      r.titulo === 'Senha encontrada!' &&
        r.tipo === 'found' &&
        m &&
        m[1] === s &&
        num(m[2]) === k &&
        num(m[3]) === b.total &&
        m[4] === S.pct(k, b.total) &&
        segundos(m[5], quando),
      'texto de quando achou',
      e,
      s,
      r,
    );
  } else {
    perdidas++;
    const m = r.texto.match(
      /^Em (.+? s), (?:foi testada|foram testadas) ([\d.]+) senhas? \((.+?) da fila\)\. “(\w+)” é a nº ([\d.]+): falt(?:aram|ou) ([\d.]+), ou (.+) nessa velocidade\.$/,
    );
    confere(r.tipo === 'capped' && !/encontrada/i.test(r.titulo + r.texto), 'diz que achou sem ter achado', r);
    confere(
      r.titulo === (parou ? 'Busca interrompida' : 'O tempo acabou antes de achar a senha'),
      'título do fim',
      parou,
      r.titulo,
    );
    confere(
      m &&
        segundos(m[1], f / e.vel) &&
        num(m[2]) === f &&
        m[4] === s &&
        num(m[5]) === k &&
        num(m[6]) === k - f &&
        m[7] === S.duracao((k - f) / e.vel),
      'texto de quando não achou',
      e,
      s,
      f,
      r.texto,
    );
    confere(
      /foi testada 1 senha /.test(r.texto) === (f === 1) && /faltou 1,/.test(r.texto) === (k - f === 1),
      'singular e plural do fim',
      r.texto,
    );
  }
}
confere(achadas > 300 && perdidas > 300, 'casos dos dois tipos', achadas, perdidas);
confere(
  Math.abs(
    S.media([
      { alvo: 1, total: 4 },
      { alvo: 3, total: 4 },
    ]) - 0.5,
  ) < 1e-12,
  'média das buscas',
);
{
  const b = S.busca({ ...S.novo(), vel: 5 }, '0009');
  for (const f of [1, 9])
    confere(/foi testada 1 senha |faltou 1,/.test(S.fim(b, f, true).texto), 'singular do fim', S.fim(b, f, true).texto);
}

// na divisa: a de número 100 cabe em 20 s a 5 por segundo; a de número 101, não
for (const [senha, cabe] of [
  ['0099', true],
  ['0100', false],
]) {
  const b = S.busca({ conj: 10, tam: 4, vel: 5, limite: 20 }, senha),
    p = S.passo(b, 20);
  confere(b.da === cabe && p.achou === cabe && p.acabou && p.feitas === 100, 'senha na divisa do tempo', senha, b, p);
}

// ---- o link: vai e volta, nunca leva a senha, e link ruim volta ao começo
const inicio = JSON.stringify(S.novo());
confere(S.paraLink(S.novo()) === '', 'link do começo é vazio');
for (let i = 0; i < casos(1500); i++) {
  const e = livre(),
    l = S.paraLink({ ...e, senha: 'zQ7x', pwd: 'zQ7x' });
  confere(JSON.stringify(S.doLink(l)) === JSON.stringify(e), 'link reaberto', e, l);
  confere(!l.includes('zQ7x') && /^([cnvt]=\d+(&|$))*$/.test(l), 'link com algo além das opções', l);
}
for (const ruim of [
  'c=11',
  'c=toString',
  'n=1',
  'n=5',
  'n=3.0',
  'v=51',
  'v=1e3',
  't=9',
  't=601',
  't=-30',
  't=',
  '%%%',
  'c=__proto__&n=x',
  'senha=7392',
])
  confere(JSON.stringify(S.doLink(ruim)) === inicio, 'link quebrado', ruim);
for (const [v, r] of [
  ['5', 10],
  ['9999', 600],
  ['', 30],
  ['abc', 30],
  ['45.4', 45],
  [30, 30],
  ['-3', 10],
])
  confere(S.ajustaLimite(v) === r, 'limite digitado', v, S.ajustaLimite(v));

// ---- a página
const P = readFileSync(new URL('src/pages/ferramentas/testador-senhas.astro', RAIZ), 'utf8');
const script = P.slice(P.indexOf('<script>'));
const html = P.slice(0, P.indexOf('<style'));
const cores = Object.fromEntries([...P.matchAll(/--([\w-]+):(#[0-9A-Fa-f]{6})/g)].map((m) => [m[1], m[2]]));
const luz = (h) =>
  [1, 3, 5]
    .map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4))
    .reduce((x, v, i) => x + v * [0.2126, 0.7152, 0.0722][i], 0);
for (const [a, b] of [
  ['ocre', 'ocre-bg'],
  ['verde', 'verde-bg'],
  ['ocre', 'papel'],
  ['terra', 'papel'],
  ['verde', 'papel'],
  ['neutro', 'papel'],
]) {
  const [x, y] = [luz(cores[a]), luz(cores[b])].sort((p, q) => q - p);
  confere((x + 0.05) / (y + 0.05) >= 4.5, 'na página: contraste', a, b);
}
for (const [, id] of script.matchAll(/\$\('([\w-]+)'\)/g))
  confere(html.includes(`id="${id}"`), 'na página: campo que o script procura', id);
confere(!/combinaç(ão|ões)/i.test(html + script), 'na página: senha não é combinação, porque a ordem importa e há repetição');
confere(
  /não use uma senha sua de verdade/.test(html) && /A senha nunca entra nele/.test(html),
  'na página: avisos de privacidade',
);
confere(
  /id="pwd-in"[^>]*autocomplete="off"[^>]*autocapitalize="none"/.test(html),
  'na página: celular não troca a primeira letra',
);
confere(!/fetch\(|XMLHttp|sendBeacon|localStorage|sessionStorage/.test(script), 'na página: a senha não sai nem fica guardada');
confere(
  (html.match(/<caption/g) ?? []).length === 3 && /role="alert"/.test(html) && /role="progressbar"/.test(html),
  'na página: tabelas e avisos para leitor de tela',
);
for (const c of S.CENARIOS) {
  const exp = { 10: 10, '10⁶': 1e6, '10¹⁰': 1e10 }[c.escrita];
  confere(exp === c.vel, 'velocidade escrita', c.nome, c.escrita, c.vel);
}

const enter = script.match(/\$\('pwd-in'\)\.addEventListener\('keydown'.*/)?.[0] ?? '';
confere(/ev\.preventDefault\(\).*comeca\(\)/.test(enter), 'na página: o Enter que inicia não pode acionar Parar');

R.fim(`${mil(feitas)} conferências, ${mil(achadas + perdidas)} buscas`);
