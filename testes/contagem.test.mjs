/* Contagem de uso: roda src/contagem.js num navegador de mentira, com um contador que monta o envio como o do
   GoatCounter, e lê tudo o que sairia dali. Em cada endereço há segredos plantados; nenhum pode aparecer. */
import { readFileSync, readdirSync } from 'node:fs';
import vm from 'node:vm';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';

const R = relato('Contagem de uso');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const ler = (p) => readFileSync(new URL(p, RAIZ), 'utf8');
const um = (l) => l[Math.floor(Math.random() * l.length)];

const codigo = ler('src/contagem.js');
const SITE = 'https://yuritobias.com';
const slugs = JSON.parse(ler('src/data/ferramentas.json')).ferramentas.map((f) => f.slug);
const ACOES = ['imprimir', 'pdf', 'svg', 'png', 'json', 'copiar-imagem'];

/** Abre uma página com a contagem ligada. `contador`: normal, ausente (sem rede, bloqueado) ou quebrado. */
function abre(caminho, { ferramenta, veio = '', contador = 'normal' } = {}) {
  const saiu = [];
  const ouvintes = {};
  const ouve = (dono) => (tipo, f) => (ouvintes[dono + tipo] ??= []).push(f);
  const location = new URL(SITE + caminho);
  const document = {
    currentScript: { dataset: { ferramenta } },
    referrer: veio,
    title: 'Título',
    addEventListener: ouve('documento:'),
  };
  const window = { document, location, URLSearchParams, addEventListener: ouve('janela:') };
  window.window = window;
  vm.createContext(window);
  vm.runInContext(codigo, window);
  if (contador !== 'ausente') {
    // os mesmos campos do count.js: caminho, origem, título, evento e o "?..." do endereço
    const gc = (window.goatcounter = window.goatcounter || {});
    gc.get_data = (v = {}) => ({
      p: v.path ?? location.pathname,
      r: v.referrer ?? document.referrer,
      t: v.title ?? document.title,
      e: !!v.event,
      q: location.search,
    });
    gc.count = (v) => {
      if (contador === 'quebrado') throw new Error('bloqueado');
      saiu.push(gc.get_data(v));
    };
    if (contador === 'normal') gc.count();
  }
  const dispara = (nome, e) => (ouvintes[nome] ?? []).forEach((f) => f(e));
  return {
    window,
    saiu,
    imprime: () => dispara('janela:beforeprint'),
    clica: (href) =>
      dispara('documento:click', {
        target: { closest: (s) => (href === null || s !== 'a[download]' ? null : { getAttribute: () => href }) },
      }),
  };
}

// ---- cada ferramenta, cada ação: só o nome da ferramenta e o da ação
const segredo = () => 'segredo' + Math.random().toString(36).slice(2, 8);
const caminhos = new Set();
for (const slug of slugs) {
  for (let k = 0; k < casos(6); k++) {
    const busca = um(['escola', 'titulo', 'q', 'd', 'a', 's']);
    const pag = abre(`/ferramentas/${slug}/?${busca}=${segredo()}&nome=${segredo()}#${segredo()}`, {
      ferramenta: slug,
      veio: `${SITE}/${um(['busca/', 'ferramentas/malhas-para-imprimir/', ''])}${um(['?q=', '#d='])}${segredo()}`,
    });
    pag.imprime();
    for (const a of ACOES.slice(1)) pag.window.contaUso(a);
    confere(pag.saiu.length === 1 + ACOES.length, 'cada uso conta uma vez', slug, pag.saiu.length);
    confere(!JSON.stringify(pag.saiu).includes('segredo'), 'conteúdo no envio', slug, pag.saiu);
    const [visita, ...usos] = pag.saiu;
    confere(visita.p === `/ferramentas/${slug}/` && !visita.e && !visita.q, 'visita', slug, visita);
    usos.forEach((uso, i) => {
      confere(uso.p === `uso/${ACOES[i]}/${slug}` && uso.e === true && uso.r === '' && !uso.q, 'uso', slug, ACOES[i], uso);
      confere(uso.t.endsWith(`: ${slug}`) && uso.t.length > slug.length + 4, 'título do uso', slug, uso.t);
      caminhos.add(uso.p);
    });
  }
}
confere(caminhos.size === slugs.length * ACOES.length, 'dois usos com o mesmo nome', caminhos.size);

// ---- fora da lista de ações, nada sai
for (const a of ['plano-cartesiano-pikachu', 'docx', '', undefined, null, 'toString', 'constructor', '__proto__', 'PDF']) {
  const pag = abre('/ferramentas/malhas-para-imprimir/', { ferramenta: 'malhas-para-imprimir' });
  pag.window.contaUso(a);
  confere(pag.saiu.length === 1, 'ação desconhecida contada', String(a), pag.saiu);
}

// ---- páginas que não são ferramentas: impressão não conta, PDF de material conta como sempre contou
for (const c of ['/', '/materiais/1em/', '/visto/', '/ferramentas/']) {
  const pag = abre(c);
  pag.imprime();
  pag.window.contaUso('pdf');
  confere(pag.saiu.length === 1, 'uso fora das ferramentas', c, pag.saiu);
  pag.clica('/materiais/1em/3-lista.pdf');
  const e = pag.saiu[1];
  confere(
    pag.saiu.length === 2 && e.p === 'download-3-lista.pdf' && e.t === 'Download: /materiais/1em/3-lista.pdf' && e.e,
    'PDF de material',
    c,
    pag.saiu,
  );
  pag.clica(null);
  pag.clica(`blob:${SITE}/0b1c-22`);
  pag.clica('data:image/png;base64,AAAA');
  pag.clica('');
  confere(pag.saiu.length === 2, 'arquivo da página contado como material', c, pag.saiu);
}

// ---- de onde veio a visita: outro site e campanha ficam, o "?" de uma página nossa sai
const veio = (r, c = '/') => abre(c, { veio: r }).saiu[0];
confere(veio('https://www.google.com/search?q=x').r === 'https://www.google.com/search?q=x', 'origem de fora mudou');
confere(veio(`${SITE}/busca/?q=pa#a`).r === `${SITE}/busca/`, 'origem do próprio site');
confere(veio('https://yuritobias.com.br/?a=1').r === 'https://yuritobias.com.br/?a=1', 'site parecido tratado como nosso');
confere(veio('').r === '', 'origem vazia');
const campanha = veio('', `/?utm_campaign=volta+às+aulas&q=${segredo()}&utm_source=zap&ref=a&src=b&source=c&campaign=d`).q;
confere(
  new URLSearchParams(campanha).toString() ===
    new URLSearchParams('utm_campaign=volta+às+aulas&utm_source=zap&ref=a&src=b&source=c&campaign=d').toString() &&
    campanha.startsWith('?'),
  'campanha',
  campanha,
);

// ---- sem contador, a página segue: nem a impressão nem o download podem parar
for (const contador of ['ausente', 'quebrado']) {
  const pag = abre('/ferramentas/monty-hall/', { ferramenta: 'monty-hall', contador });
  try {
    pag.imprime();
    pag.window.contaUso('pdf');
    pag.clica('/a.pdf');
    confere(true, '');
  } catch (e) {
    confere(false, 'contagem derruba a página', contador, e.message);
  }
}

// ---- o download: o arquivo leva o nome todo, a contagem só a extensão
{
  const { baixa } = await import(U + 'baixa.js');
  const feito = [];
  const guarda = { document: globalThis.document, window: globalThis.window, URL: globalThis.URL, st: globalThis.setTimeout };
  const { createObjectURL, revokeObjectURL } = URL;
  URL.createObjectURL = (b) => `blob:${b}`;
  URL.revokeObjectURL = (u) => feito.push(['solta', u]);
  globalThis.setTimeout = (f, ms) => (feito.push(['espera', ms]), f());
  globalThis.document = { createElement: () => ({ click() { feito.push(['baixa', this.href, this.download]); } }) }; // prettier-ignore
  globalThis.window = { contaUso: (...a) => feito.push(['conta', ...a]) };
  const volta = baixa('conteudo', 'plano-cartesiano-pikachu.v2.pdf');
  confere(volta === 'Baixado', 'aviso do botão', volta);
  confere(feito[0].join() === 'baixa,blob:conteudo,plano-cartesiano-pikachu.v2.pdf', 'arquivo baixado', feito);
  confere(feito.filter((x) => x[0] === 'conta').join('|') === 'conta,pdf', 'contagem do download', feito);
  confere(feito.some((x) => x[0] === 'espera' && x[1] >= 1000) && feito.some((x) => x[0] === 'solta'), 'memória', feito);
  globalThis.window = {};
  confere(baixa('x', 'a.svg') === 'Baixado', 'download sem contagem');
  Object.assign(globalThis, { document: guarda.document, window: guarda.window, setTimeout: guarda.st });
  Object.assign(URL, { createObjectURL, revokeObjectURL });
}

// ---- as páginas: todo download passa por baixa(), ninguém fala direto com o contador
const paginas = readdirSync(new URL('src/pages/ferramentas/', RAIZ)).filter((f) => f.endsWith('.astro') && f !== 'index.astro');
confere(paginas.length === slugs.length, 'páginas e catálogo', paginas.length, slugs.length);
let downloads = 0;
for (const f of paginas) {
  const t = ler(`src/pages/ferramentas/${f}`);
  confere(!/goatcounter/i.test(t), 'página fala direto com o contador', f);
  confere(!/\.download\s*=|function baixa/.test(t), 'download fora de utils/baixa.js', f);
  const chamadas = t.match(/\bbaixa\(/g)?.length ?? 0;
  downloads += chamadas;
  confere(!chamadas || /import \{ baixa \} from '..\/..\/utils\/baixa.js'/.test(t), 'baixa sem import', f);
  for (const [, a] of t.matchAll(/contaUso\?\.\('([^']*)'\)/g)) confere(ACOES.includes(a), 'ação que não existe', f, a);
  // a frase antiga deixou de ser verdade
  confere(!/nada é enviado/i.test(t.replace(/\s+/g, ' ')), 'página diz que nada é enviado', f);
}
confere(downloads >= 15, 'poucos downloads encontrados', downloads);

// ---- no <head>: a limpeza precisa estar pronta antes de o contador carregar
const layout = ler('src/layouts/Layout.astro');
const nossa = layout.indexOf('<script is:inline data-ferramenta={slugFerramenta} set:html={contagem} />');
const deles = layout.indexOf('src="https://gc.zgo.at/count.js"');
confere(nossa > 0 && deles > nossa, 'ordem dos scripts', nossa, deles);
confere(/import contagem from '\.\.\/contagem\.js\?raw'/.test(layout), 'a contagem vem de src/contagem.js');
confere(!/<\/script/i.test(codigo), 'fecha o script no meio');

R.fim(`${slugs.length} ferramentas, ${mil(feitas)} conferências`);
