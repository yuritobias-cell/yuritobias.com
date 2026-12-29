/* Pluviometria dos biomas: os números do documento são copiados aqui de novo, à parte do módulo. O teste confere as
   somas, refaz cada afirmação dos textos a partir da tabela, lê a página pronta e testa a escolha dos biomas e o link. */
import { readFileSync } from 'node:fs';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';

const C = await import(U + 'chuva.js');
const R = relato('Pluviometria dos biomas');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const MES = 'janeiro fevereiro março abril maio junho julho agosto setembro outubro novembro dezembro'.split(' ');
const num = (t) => Number(t.replace(/\./g, ''));

// ---- os dados, contra o que está escrito nos documentos
const ESCRITO = {
  Amazônia: [2215, 2216],
  Caatinga: [754, 675],
  Cerrado: [1427, 1437],
  'Mata Atlântica': [1491, 1433],
  Pampa: [1694, 1513],
  Pantanal: [1217, 1206],
};
/* As alturas das barras, em pixels da imagem ampliada: linha do zero, linha dos 200 mm e o topo de cada mês. */
const BARRAS = {
  Amazônia: [1119.5, 450, 218, 209, 121, 252, 445, 713, 812, 868, 808, 666, 546, 364],
  Caatinga: [1100.5, 431, 756, 758, 662, 754, 925, 984, 1013, 1055, 1064, 1011, 884, 826],
  Cerrado: [1107.5, 438, 294, 402, 404, 719, 948, 1056, 1077, 1063, 969, 744, 498, 341],
  'Mata Atlântica': [1117.5, 448, 453, 594, 636, 773, 791, 850, 879, 906, 803, 657, 594, 494],
  Pampa: [1109.5, 440, 628, 669, 676, 581, 635, 675, 662, 718, 565, 522, 649, 669],
  Pantanal: [1103.5, 434, 400, 519, 593, 834, 903, 1020, 1047, 1029, 939, 780, 620, 494],
};
confere(C.BIOMAS.length === 6 && new Set(C.BIOMAS.map((b) => b.id)).size === 6, 'seis biomas, cada um com o seu id');
for (const b of C.BIOMAS) {
  const [total, outra] = ESCRITO[b.nome] ?? [];
  confere(b.total === total && b.outra === outra, 'total escrito no documento', b.nome, b.total, b.outra);
  confere(b.meses.length === 12, 'doze meses', b.nome);
  confere(Math.abs(b.meses.reduce((s, v) => s + v, 0) - total) <= 1, 'soma dos meses contra o total', b.nome);
  const [zero, duzentos, ...topos] = BARRAS[b.nome];
  topos.forEach((y, i) =>
    confere(
      Math.abs(((zero - y) / (zero - duzentos)) * 200 - b.meses[i]) <= 1.8,
      'mês contra a altura da barra',
      b.nome,
      MES[i],
      b.meses[i],
    ),
  );
}

// ---- as cores: texto legível no branco e no cartão, e curvas que não dependem só da cor
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const luz = (c) =>
  c
    .map((v) => (v / 255 <= 0.04045 ? v / 255 / 12.92 : ((v / 255 + 0.055) / 1.055) ** 2.4))
    .reduce((s, v, i) => s + v * [0.2126, 0.7152, 0.0722][i], 0);
const contraste = (a, b) => {
  const [x, y] = [luz(a), luz(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};
for (const b of C.BIOMAS) {
  const c = rgb(b.cor),
    cartao = rgb('#F8F6F1').map((v, i) => v * 0.92 + c[i] * 0.08);
  confere(contraste(c, [255, 255, 255]) >= 4.5 && contraste(c, cartao) >= 4.5, 'contraste da cor', b.nome);
  confere(C.amostra(b).includes('<svg'), 'amostra do traço', b.nome);
}
confere(new Set(C.BIOMAS.map((b) => b.ponto + b.cheio)).size === 6, 'marcador repetido');
confere(new Set(C.BIOMAS.map((b) => b.cor)).size === 6, 'cor repetida');

// ---- cada afirmação dos textos, refeita na tabela
const D = Object.fromEntries(C.BIOMAS.map((b) => [b.nome, b.meses]));
const soma = (l) => l.reduce((s, v) => s + v, 0);
const totais = Object.entries(ESCRITO)
  .sort((a, b) => b[1][0] - a[1][0])
  .map(([k]) => k);
const intervalo = (de, ate) => {
  const l = [];
  for (let i = MES.indexOf(de); ; i = (i + 1) % 12) {
    l.push(i);
    if (i === MES.indexOf(ate)) return l;
  }
};
const verao = [11, 0, 1],
  inverno = [5, 6, 7];
let frases = 0;
for (const b of C.BIOMAS) {
  const t = C.descreve(b),
    d = b.meses,
    diz = (re, f) => {
      const m = t.match(re);
      if (m) {
        frases++;
        confere(f(m), 'afirmação do texto', b.nome, m[0]);
      }
    };
  confere(/Vai de \d+ mm em \S+ a \d+ mm em \S+\.$/.test(t), 'texto com os extremos', t);
  diz(
    /Vai de (\d+) mm em (\S+) a (\d+) mm em (\S+)\./,
    (m) =>
      Number(m[1]) === Math.min(...d) &&
      d[MES.indexOf(m[2])] === Number(m[1]) &&
      Number(m[3]) === Math.max(...d) &&
      d[MES.indexOf(m[4])] === Number(m[3]),
  );
  diz(/O bioma mais chuvoso/, () => totais[0] === b.nome);
  diz(/O bioma mais seco/, () => totais.at(-1) === b.nome);
  diz(/de (\S+) a (\S+) são menos de (\d+) mm por mês/, (m) => {
    const l = intervalo(m[1], m[2]);
    return d.every((v, i) => v < Number(m[3]) === l.includes(i));
  });
  diz(/em todos os meses são mais de (\d+) mm/, (m) => d.every((v) => v > Number(m[1])));
  diz(/O único sem época seca/, () => Object.entries(D).every(([k, v]) => Math.min(...v) > 100 === (k === b.nome)));
  diz(/Mais da metade da chuva do ano cai de (\S+) a (\S+)\./, (m) => soma(intervalo(m[1], m[2]).map((i) => d[i])) > soma(d) / 2);
  diz(/Chove (em todos os meses|o ano todo)/, () => Math.min(...d) > 50);
  diz(
    /mais força no verão e menos no inverno|Verão chuvoso e inverno/,
    () => soma(verao.map((i) => d[i])) > 2 * soma(inverno.map((i) => d[i])),
  );
}
confere(frases >= 16, 'afirmações conferidas nos textos', frases);
const ab = C.abertura().match(
  /^Compare o (.+?) com a (.+?): os totais do ano são parecidos \(([\d.]+) e ([\d.]+) mm\), mas em (\S+) caem (\d+) mm em um e (\d+) mm na outra\.$/,
);
confere(ab, 'abertura', C.abertura());
if (ab) {
  const [, a, b, ta, tb, mes, va, vb] = ab,
    i = MES.indexOf(mes);
  confere(
    num(ta) === ESCRITO[a][0] && num(tb) === ESCRITO[b][0] && Math.abs(num(ta) - num(tb)) < 100,
    'totais da abertura',
    ab[0],
  );
  confere(/^(Cerrado|Pampa|Pantanal)$/.test(a) && /^(Amazônia|Caatinga|Mata Atlântica)$/.test(b), 'artigo da abertura', ab[0]);
  confere(D[a][i] === Number(va) && D[b][i] === Number(vb), 'mês da abertura', ab[0]);
}
confere(
  C.ordem()
    .map((b) => b.nome)
    .join() === totais.join(),
  'ordem do mais chuvoso ao mais seco',
);

// ---- a escolha: comparada com um conjunto refeito aqui, em cliques sorteados
const ids = C.BIOMAS.map((b) => b.id),
  sorte = (l) => l[Math.floor(Math.random() * l.length)];
for (let k = 0; k < casos(400); k++) {
  let e = C.novo(),
    v = new Set(ids);
  confere(e.aba === 'mensal' && e.ver.length === 6, 'começo com tudo à mostra');
  for (let j = 0; j < 12; j++) {
    const id = sorte(ids),
      antes = JSON.stringify(e);
    const f = C.clica(e, id);
    confere(JSON.stringify(e) === antes, 'o clique mexeu na escolha anterior');
    if (v.size === 6) v = new Set([id]);
    else {
      if (!v.delete(id)) v.add(id);
      if (!v.size) v = new Set(ids);
    }
    e = { ...f, aba: sorte(['mensal', 'anual']) };
    confere(e.ver.join() === ids.filter((x) => v.has(x)).join(), 'biomas à mostra', id, e.ver, [...v]);
    confere(C.todos(e) === (v.size === 6), 'todos à mostra', e.ver);
    const l = C.paraLink(e);
    confere(JSON.stringify(C.doLink(l)) === JSON.stringify(e), 'link reaberto', l);
    confere(/^[\w=&-]*$/.test(l), 'link com caractere estranho', l);
    const fala = C.falado(e);
    confere(
      C.BIOMAS.every((b) => fala.mensal.includes(b.nome) === v.has(b.id)),
      'texto falado do gráfico mensal',
      fala.mensal,
      [...v],
    );
    confere(
      C.BIOMAS.every((b) => fala.anual.includes(`${b.nome}, ${mil(ESCRITO[b.nome][0])}`)),
      'texto falado do gráfico anual',
      fala.anual,
    );
  }
}
confere(C.paraLink(C.novo()) === '', 'link do começo é vazio');
for (const ruim of ['', 'b=', 'b=xx', 'v=semanal', 'v=&b=-', 'b=AM', '%%%', 'b=__proto__', 'x=1&v=constructor'])
  confere(JSON.stringify(C.doLink(ruim)) === JSON.stringify(C.novo()), 'link quebrado', ruim);
confere(C.doLink('b=ca-zz-am-am').ver.join() === 'am,ca', 'link com bioma repetido, trocado ou inexistente');

// ---- a página
const P = readFileSync(new URL('src/pages/ferramentas/pluviometria-biomas.astro', RAIZ), 'utf8');
for (const [oque, re] of [
  ['link da fonte', /href=\{FONTE\.url\}/],
  ['link do método', /href=\{FONTE\.metodo\}/],
  ['link da outra base', /href=\{OUTRA\.url\}/],
  ['como citar', /MapBiomas Atmosfera - Versão 1, acessado em \{FONTE\.acesso\}/],
  ['licença', /creativecommons\.org\/licenses\/by\/4\.0/],
  ['aviso da leitura no gráfico', /lidos na\s+altura das barras, com erro de cerca de 1 mm/],
  ['aviso da soma', /pode dar 1 mm a mais ou a menos/],
  ['tabela dos meses', /MESES\.map\(\(m, i\)/],
  ['botão do link', /id="btn-link"/],
])
  confere(re.test(P), 'na página: ' + oque);
confere(!/INMET|IBGE|\bANA\b/.test(P), 'na página: fonte antiga, que não dá para conferir');
confere(
  (P.match(/role="tabpanel"/g) ?? []).length === 2 && (P.match(/role="img"/g) ?? []).length === 2,
  'na página: abas e gráficos com nome',
);
for (const [, id] of P.matchAll(/\$\('([\w-]+)'\)/g))
  confere(new RegExp(`id="${id}`).test(P) || /^(aba|view)-$/.test(id), 'na página: campo que o script procura', id);

R.fim(`${mil(feitas)} conferências, ${frases} afirmações dos textos`);
