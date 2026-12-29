/* Confere o site já pronto, na pasta dist: todo link interno tem de abrir alguma coisa
   e toda âncora (#parte) tem de existir. Os endereços da busca entram na conta, e cada
   item dela tem de ser achado pelo próprio título. Roda depois do build: npm run links. */
import fs from 'node:fs';
import path from 'node:path';
import { U, RAIZ, relato, mil } from './apoio/ambiente.mjs';
const { criaBusca } = await import(U + 'procura.js');

const dist = path.resolve(process.argv[2] ?? 'dist');
if (!fs.existsSync(dist)) {
  console.error(`✘ links: não achei a pasta ${dist} — rode "npm run build" antes`);
  process.exit(1);
}
const R = relato('links');
const arquivos = new Set(
  fs
    .readdirSync(dist, { recursive: true, withFileTypes: true })
    .filter((f) => f.isFile())
    .map((f) => '/' + path.relative(dist, path.join(f.parentPath, f.name)).split(path.sep).join('/')),
);
const texto = (s) =>
  s
    .replace(/&amp;|&#38;/g, '&')
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
const limpo = (s) => {
  try {
    return decodeURIComponent(s);
  } catch {
    return s;
  }
};
const lidos = new Map();
const pagina = (arq) => {
  if (!lidos.has(arq)) {
    const html = fs.readFileSync(path.join(dist, arq), 'utf8');
    lidos.set(arq, { html, ids: new Set([...html.matchAll(/\bid="([^"]+)"/g)].map((m) => texto(m[1]))) });
  }
  return lidos.get(arq);
};
const acha = (c) => [c, `${c.replace(/\/$/, '')}/index.html`, `${c}.html`].find((x) => arquivos.has(x));

// Os painéis das análises são páginas prontas, com endereços montados por script.
const paginas = [...arquivos].filter((a) => a.endsWith('.html') && !a.startsWith('/analises/paineis/'));
let total = 0;
for (const arq of paginas) {
  const { html, ids } = pagina(arq);
  for (const [, bruto] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    const link = texto(bruto);
    if (!/^(\/(?!\/)|#)/.test(link)) continue;
    total++;
    const [, caminho, ancora] = link.match(/^([^?#]*)(?:\?[^#]*)?(?:#(.*))?$/s);
    const alvo = caminho ? acha(limpo(caminho)) : arq;
    if (!alvo) R.falha('link quebrado', `${link} em ${arq}`);
    // "#f=…" é a configuração de uma ferramenta, não uma âncora
    else if (ancora && !ancora.includes('=') && alvo.endsWith('.html')) {
      const existe = caminho ? pagina(alvo).ids : ids;
      if (!existe.has(limpo(ancora))) R.falha('âncora que não existe', `${link} em ${arq}`);
    }
  }
}

// A busca publicada
const indice = JSON.parse(fs.readFileSync(path.join(dist, 'busca-index.json'), 'utf8'));
const busca = criaBusca(indice, JSON.parse(fs.readFileSync(new URL('src/data/sinonimos.json', RAIZ), 'utf8')));
for (const item of indice) {
  for (const link of [item.u, item.p]) {
    if (!link) continue;
    total++;
    const [caminho, ancora] = link.split('#');
    const alvo = acha(limpo(caminho));
    if (!alvo || (ancora && !pagina(alvo).ids.has(limpo(ancora)))) R.falha('link quebrado', `${link} na busca, "${item.t}"`);
  }
  if (!busca(item.t).achados.some((a) => a.item === item)) R.falha('a busca não acha pelo título', item.t);
}
// O que o Google mostra: título repetido e descrição que ele corta viram aviso, não erro
const vistos = new Map();
for (const arq of paginas) {
  const { html } = pagina(arq);
  if (/http-equiv="refresh"|name="robots" content="noindex/.test(html)) continue;
  const titulo = texto(html.match(/<title>([^<]*)/)?.[1] ?? '');
  const descricao = texto(html.match(/<meta name="description" content="([^"]*)/)?.[1] ?? '');
  if (vistos.has(titulo)) console.log(`⚠ título repetido: "${titulo}" em ${vistos.get(titulo)} e ${arq}`);
  vistos.set(titulo, arq);
  if (descricao.length > 160) console.log(`⚠ descrição com ${descricao.length} letras (o Google corta perto de 160): ${arq}`);
}
if (paginas.length < 100) R.falha('páginas de menos', `só ${paginas.length} em ${dist}`);
R.fim(`${mil(total)} links em ${mil(paginas.length)} páginas, ${indice.length} itens na busca`);
