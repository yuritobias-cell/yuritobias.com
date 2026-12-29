/* Os links que abrem uma ferramenta já no ponto certo: o "Para treinar mais" das
   listas (`treino`, no frontmatter) e o "Enquanto isso" das séries novas
   (src/data/preparo.json). A ferramenta ignora o que não entende no endereço e
   abre no padrão, sem avisar: um tipo renomeado deixaria o link vivo e errado.
   Aqui cada parâmetro é conferido com o que a própria ferramenta aceita. */
import fs from 'node:fs';
import { RAIZ, U, relato } from './apoio/ambiente.mjs';

const R = relato('treino');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const le = (p) => fs.readFileSync(new URL(p, RAIZ), 'utf8');
const mod = (m) => import(`${U}${m}.js`);
const tem = (o, k) => Object.hasOwn(o, k);

/* ---------- o que cada página aceita ---------- */
const paginas = new Map();
/** Os grupos de botões (id → valores), os campos e o PADRAO de uma página de ferramenta. */
function pagina(slug) {
  if (paginas.has(slug)) return paginas.get(slug);
  const fonte = le(`src/pages/ferramentas/${slug}.astro`);
  const grupos = {};
  for (const parte of fonte.split(/(?=<div[^>]*role="group")/).slice(1)) {
    const id = parte.match(/^<div[^>]*\bid="([\w-]+)"/)?.[1];
    if (id) grupos[id] = parte;
  }
  // o grupo de tipos tem subgrupos sem id: vale até o próximo grupo com id
  const partes = fonte.split(/(?=<div[^>]*\bid="[\w-]+"[^>]*role="group")/).slice(1);
  for (const p of partes) grupos[p.match(/\bid="([\w-]+)"/)[1]] = [...p.matchAll(/data-v="([^"{]+)"/g)].map((m) => m[1]);
  const campos = Object.fromEntries([...fonte.matchAll(/<input\b[^>]*>/g)].map(([t]) => [t.match(/\bid="([\w-]+)"/)?.[1], t]));
  const padrao = fonte.match(/^const PADRAO = (\{[\s\S]*?^\});/m)?.[1];
  const p = { fonte, grupos, campos, padrao: padrao ? new Function(`return ${padrao}`)() : null };
  paginas.set(slug, p);
  return p;
}

/** Geradores de lista: o endereço traz os botões e os campos (src/utils/estado.js). */
async function gerador(slug, modulo, q, onde) {
  const { grupos, campos, padrao } = pagina(slug);
  const { FAMILIAS } = await mod(modulo);
  const cfg = { ...padrao };
  for (const [k, v] of q) {
    confere(tem(padrao, k), 'opção que o gerador não tem', onde, k);
    if (grupos[k]) {
      const vs = v.split(',');
      for (const x of vs) confere(grupos[k].includes(x), 'valor que o gerador não tem', onde, `${k}=${x}`);
      confere(new Set(vs).size === vs.length, 'valor repetido', onde, `${k}=${v}`);
      cfg[k] = Array.isArray(padrao[k]) ? vs : v;
    } else if (/type="checkbox"/.test(campos[k])) confere(/^[01]$/.test(v), 'caixa que não é 0 nem 1', onde, `${k}=${v}`);
    else confere(false, 'campo que não entra em link', onde, k);
  }
  // tipo marcado que não dá questão com as outras escolhas some da lista gerada
  const cruza = (a, b) => !a || !b || a.some((x) => b.includes(x));
  for (const t of cfg.direcoes ?? cfg.tipos) {
    if (slug === 'gerador-progressoes')
      confere(
        Object.values(FAMILIAS).some((f) => f.tipo === t && cfg.progs.includes(f.prog)),
        'tipo sem questão',
        onde,
        t,
      );
    else {
      const f = FAMILIAS[t];
      confere(f, 'tipo que não existe', onde, t);
      if (!f) continue;
      confere(cruza(f.nats, cfg.naturezas) && cruza(f.casos, cfg.casos), 'tipo sem questão nas escolhas do link', onde, t);
      if (cfg.conjuntos)
        confere(
          cfg.conjuntos.some((c) => f[c]),
          'tipo sem questão no conjunto do link',
          onde,
          t,
        );
    }
  }
}

/** Páginas em que o módulo lê e escreve o link: ida e volta tem de dar o mesmo. */
const voltaIgual = (escrito, q, onde) => {
  const e = new URLSearchParams(escrito);
  for (const [k, v] of q) confere(e.get(k) === v, 'a ferramenta não entendeu o ajuste', onde, `${k}=${v}`, `ficou ${e.get(k)}`);
};

/** Folhas de exercícios: tipos separados por ponto, quantidade, opções e semente. */
const folha = (tipos, q, onde) => {
  for (const k of q.get('k')?.split('.') ?? []) confere(tem(tipos, k), 'tipo que a folha não tem', onde, k);
  if (q.has('n')) confere(+q.get('n') >= 1 && +q.get('n') <= 20, 'quantidade fora do limite', onde, q.get('n'));
  if (q.has('o')) confere(/^[teg0]+$/.test(q.get('o')), 'opção que a folha não tem', onde, q.get('o'));
  if (q.has('s')) confere(/^\w{1,12}$/.test(q.get('s')), 'semente que não vale', onde, q.get('s'));
};
const so = (chaves, q, onde) => {
  for (const k of q.keys()) confere(chaves.includes(k), 'parâmetro que a ferramenta não lê', onde, k);
};

const GER = {
  'gerador-equacoes': 'equacoes',
  'gerador-sistemas': 'sistemas',
  'gerador-fatoracao': 'fatoracao',
  'gerador-progressoes': 'progressoes',
  'gerador-inteiros-e-fracoes': 'inteiros-fracoes',
  'gerador-regra-de-tres-e-porcentagem': 'proporcao',
};
const LEITORES = {
  ...Object.fromEntries(Object.entries(GER).map(([slug, m]) => [slug, ['?', (q, onde) => gerador(slug, m, q, onde)]])),
  'explorador-de-funcoes': [
    '#',
    async (q, onde) => {
      const { FAMILIAS, valida } = await mod('funcoes');
      const { rac } = await mod('matematica');
      const f = tem(FAMILIAS, q.get('f')) && FAMILIAS[q.get('f')];
      confere(f, 'família que o explorador não tem', onde, q.get('f'));
      if (!f) return;
      so(['f', ...f.params.map((p) => p.k)], q, onde);
      for (const p of f.params) {
        if (!q.has(p.k)) continue;
        const m = /^(-?\d{1,6})(?:\/(\d{1,4}))?$/.exec(q.get(p.k));
        confere(
          m && valida(p, rac(Number(m[1]), Number(m[2] ?? 1))),
          'coeficiente que o explorador recusa',
          onde,
          `${p.k}=${q.get(p.k)}`,
        );
      }
    },
  ],
  'circunferencia-trigonometrica': [
    '#',
    async (q, onde) => {
      const { FUNCOES, LIMITE } = await mod('trigonometria');
      so(['m', 'f', 'u', 'a'], q, onde);
      confere(['ang', 'eq', 'folha'].includes(q.get('m')), 'aba que não existe', onde, q.get('m'));
      if (q.has('f')) confere(tem(FUNCOES, q.get('f')), 'função que não existe', onde, q.get('f'));
      if (q.has('u')) confere(/^[gr]$/.test(q.get('u')), 'unidade que não existe', onde, q.get('u'));
      const a = /^g(-?\d{1,9})\/(\d{1,6})$/.exec(q.get('a') ?? 'g30/1');
      confere(a && +a[2] && Math.abs(a[1] / a[2]) <= LIMITE, 'ângulo que a página não lê', onde, q.get('a'));
    },
  ],
  'angulos-circunferencia': [
    '#',
    async (q, onde) => {
      const { doLink, paraLink } = await mod('angulos');
      voltaIgual(paraLink(doLink(`${q}`)), q, onde);
    },
  ],
  'transformacoes-geometricas': [
    '#',
    async (q, onde) => {
      const { doLink, paraLink } = await mod('transformacoes');
      voltaIgual(paraLink(doLink(`${q}`)), q, onde);
    },
  ],
  'testador-senhas': [
    '#',
    async (q, onde) => {
      const { doLink, paraLink } = await mod('senhas');
      const padrao = { c: '10', n: '4' };
      const e = new URLSearchParams(paraLink(doLink(`${q}`)));
      for (const k in padrao) if (!e.has(k) && q.get(k) === padrao[k]) e.set(k, padrao[k]);
      voltaIgual(e, q, onde);
    },
  ],
  'simulador-poliedros': [
    '?',
    async (q, onde) => {
      const { daBusca, paraBusca, novosParams } = await mod('poliedros-painel');
      const e = daBusca(`?${q}`);
      confere(e, 'sólido que o simulador não tem', onde, q.get('p'));
      if (e) voltaIgual(paraBusca(e.id, e.tipo ? { ...novosParams(), [e.tipo]: e.params } : novosParams()), q, onde);
    },
  ],
  'principio-de-cavalieri': [
    '?',
    async (q, onde) => {
      const { daBusca, paraBusca } = await mod('cavalieri');
      voltaIgual(paraBusca(daBusca(`?${q}`)), q, onde);
    },
  ],
  'monty-hall': [
    '#',
    async (q, onde) => {
      const abas = pagina('monty-hall').fonte.match(/^const ABAS = \[(.*?)\]/m)[1];
      so(['t'], q, onde);
      confere(abas.includes(`'${q.get('t')}'`), 'aba que não existe', onde, q.get('t'));
    },
  ],
  'reta-e-circunferencia': [
    '#',
    async (q, onde) => {
      const { CENAS } = await mod('analitica-cenas');
      const { TIPOS } = await mod('analitica-questoes');
      const t = q.get('t');
      if (t === 'folha') {
        so(['t', 'k', 'n', 'o', 's'], q, onde);
        return folha(TIPOS, q, onde);
      }
      so(['t', 'e', 'v'], q, onde);
      confere(tem(CENAS, t), 'cena que não existe', onde, t);
      if (!tem(CENAS, t)) return;
      if (q.has('e')) confere(CENAS[t].exemplos[q.get('e')], 'exemplo que não existe', onde, q.get('e'));
      for (const v of q.get('v') ?? '') confere(CENAS[t].ver[v], 'opção de desenho que não existe', onde, v);
    },
  ],
  'media-mediana-e-desvio': [
    '#',
    async (q, onde) => {
      const { PARES } = await mod('estatistica');
      const { TIPOS } = await mod('estatistica-questoes');
      if (q.get('t') === 'folha') {
        so(['t', 'k', 'n', 'o', 's'], q, onde);
        return folha(TIPOS, q, onde);
      }
      so(['t', 'p'], q, onde);
      confere(q.get('t') === 'comparar', 'aba sem conferência neste teste', onde, q.get('t'));
      confere(
        PARES.some((p) => p.id === q.get('p')),
        'par que não existe',
        onde,
        q.get('p'),
      );
    },
  ],
  'malhas-para-imprimir': [
    '?',
    async (q, onde) => {
      const { TIPOS } = await mod('malhas');
      const { grupos } = pagina('malhas-para-imprimir');
      for (const [k, v] of q) {
        if (k === 'tipos') for (const t of v.split(',')) confere(tem(TIPOS, t), 'malha que não existe', onde, t);
        else confere(grupos[k]?.includes(v), 'opção que a malha não tem', onde, `${k}=${v}`);
      }
    },
  ],
  'cifrador-silabico': [
    '#',
    async (q, onde) => {
      const { CIFRAS, CONTAS } = await mod('cifras');
      so(['cifra', 'conta'], q, onde);
      confere(
        CIFRAS.some((c) => c.id === q.get('cifra')),
        'cifra que não existe',
        onde,
        q.get('cifra'),
      );
      if (q.has('conta')) confere(tem(CONTAS, q.get('conta')), 'conta que não existe', onde, q.get('conta'));
    },
  ],
};

/* ---------- os links ---------- */
const slugs = new Map(JSON.parse(le('src/data/ferramentas.json')).ferramentas.map((f) => [f.slug, f]));
async function link({ ferramenta, ajuste }, onde) {
  confere(slugs.has(ferramenta), 'ferramenta que não existe', onde, ferramenta);
  if (ajuste === undefined || !slugs.has(ferramenta)) return;
  const [sinal, ler] = LEITORES[ferramenta] ?? [];
  confere(ler, 'ferramenta sem leitor de ajuste neste teste', onde, ferramenta);
  if (!ler) return;
  confere(ajuste[0] === sinal && ajuste.length > 1, `o ajuste de ${ferramenta} começa com ${sinal}`, onde, ajuste);
  if (ajuste[0] !== sinal) return;
  const q = new URLSearchParams(ajuste.slice(1));
  confere(q.size === ajuste.split('&').length, 'parâmetro repetido', onde, ajuste);
  await ler(q, `${onde} ${ferramenta}`);
}

let links = 0;
let com = 0;
const sem = [];
const pasta = new URL('src/content/listas/', RAIZ);
for (const arq of fs.readdirSync(pasta).filter((f) => f.endsWith('.mdx'))) {
  const [, cabeca, ...corpo] = fs.readFileSync(new URL(arq, pasta), 'utf8').split(/^---$/m);
  const bloco = cabeca.match(/^treino:\n((?: {2}.*\n)+)/m)?.[1];
  if (!bloco) {
    sem.push(arq);
    continue;
  }
  com++;
  const itens = bloco
    .split(/^ {2}- /m)
    .slice(1)
    .map((t) => Object.fromEntries([...t.matchAll(/^ *(\w+): "(.*)"$/gm)].map((m) => [m[1], m[2]])));
  confere(itens.length >= 1 && itens.length <= 2, 'uma lista leva um ou dois links', arq, `${itens.length}`);
  confere(new Set(itens.map((i) => i.titulo)).size === itens.length, 'dois links com o mesmo título', arq);
  confere(new Set(itens.map((i) => `${i.ferramenta}${i.ajuste}`)).size === itens.length, 'o mesmo link duas vezes', arq);
  const questoes = corpo
    .join('---')
    .split(/^<Gabarito>$/m)[0]
    .match(/^1\. /gm).length;
  for (const i of itens) {
    links++;
    confere(i.titulo && i.nota, 'link sem título ou sem nota', arq);
    await link(i, arq);
    // "como na questão 3" tem de falar de uma questão que existe
    for (const m of (i.nota ?? '').matchAll(/quest(?:ão|ões) (\d+)(?: e (\d+))?/g))
      for (const n of m.slice(1).filter(Boolean)) confere(+n >= 1 && +n <= questoes, 'nota cita questão que não existe', arq, n);
  }
}
for (const [serie, temas] of Object.entries(JSON.parse(le('src/data/preparo.json'))))
  for (const { tema, itens } of temas)
    for (const i of itens)
      if (i.ferramenta) {
        links++;
        await link(i, `preparo.json ${serie}, "${tema}"`);
      }

R.fim(`${links} links, ${feitas} conferências; ${com} listas com treino, ${sem.length} sem`);
