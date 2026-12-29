/* Pluviometria dos biomas: os dados, de onde eles vieram, os textos que saem deles, a escolha dos biomas e o link.
   Nada aqui toca na página: quem desenha é pluviometria-biomas.astro.

   De onde vêm os números
   - `total`: escrito na pág. 1 do documento do MapBiomas Atmosfera (FONTE.url), gráfico "Precipitação média anual".
   - `meses`: o documento só traz o gráfico (pág. 2), sem os números. Cada barra foi medida na imagem, contra as linhas
     de 0, 100 e 200 mm, com erro de cerca de 1 mm. A soma dos doze meses confere com o total escrito, com diferença
     de até 1 mm. A Amazônia foi lida também no gráfico da pág. 13, e os valores bateram.
   - `outra`: a mesma média em outra base (OUTRA.url, Tabela 13), para mostrar o quanto duas estimativas diferem.
   Se trocar um número, troque a fonte junto. */

export const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
export const MESES_NOME = ['janeiro', 'fevereiro', 'março', 'abril', 'maio', 'junho', 'julho', 'agosto', 'setembro', 'outubro', 'novembro', 'dezembro'];

export const FONTE = {
  nome: 'MapBiomas Atmosfera, versão 1',
  titulo: 'Dados climáticos e de poluentes atmosféricos no Brasil, 1985 a 2024',
  periodo: '1985 a 2024',
  url: 'https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2025/11/Factsheet_Atmosfera_03.11.pdf',
  metodo: 'https://brasil.mapbiomas.org/wp-content/uploads/sites/4/2026/05/ATBD-MapBiomas-Atmosphere_14jan2026.pdf',
  acesso: '25/12/2026',
};
export const OUTRA = { nome: 'BR-DWGD', periodo: '1985 a 2014', url: 'https://doi.org/10.5194/essd-2026-1009' };

/* Pela cor sozinha, Cerrado, Pampa e Caatinga se confundem para quem é daltônico: `ponto` e `traco` também separam as
   curvas. As cores têm contraste de texto (4,5) no branco e no fundo dos cartões. */
export const BIOMAS = [
  { id: 'am', nome: 'Amazônia', cor: '#14604A', ponto: 'circulo', cheio: true, traco: [],
    total: 2215, outra: 2216, meses: [269, 272, 299, 259, 202, 121, 92, 75, 93, 135, 172, 226],
    nota: 'O bioma mais chuvoso. Chove em todos os meses, mas de julho a setembro são menos de 100 mm por mês.' },
  { id: 'ma', nome: 'Mata Atlântica', cor: '#1D4F91', ponto: 'triangulo', cheio: true, traco: [],
    total: 1491, outra: 1433, meses: [200, 156, 144, 103, 98, 80, 71, 63, 94, 138, 156, 187],
    nota: 'Chove o ano todo, com mais força no verão e menos no inverno.' },
  { id: 'ce', nome: 'Cerrado', cor: '#8C6010', ponto: 'quadrado', cheio: true, traco: [],
    total: 1427, outra: 1437, meses: [243, 211, 210, 116, 48, 16, 9, 13, 41, 109, 182, 229],
    nota: 'Verão chuvoso e inverno muito seco: de maio a setembro são menos de 50 mm por mês.' },
  { id: 'pt', nome: 'Pantanal', cor: '#824C9A', ponto: 'losango', cheio: true, traco: [],
    total: 1217, outra: 1206, meses: [210, 175, 153, 81, 60, 25, 17, 23, 49, 97, 144, 182],
    nota: 'Verão chuvoso e inverno seco. As cheias dependem também da chuva que cai em volta, na Bacia do Alto Paraguai.' },
  { id: 'pp', nome: 'Pampa', cor: '#587226', ponto: 'circulo', cheio: false, traco: [7, 4],
    total: 1694, outra: 1513, meses: [144, 132, 129, 158, 142, 130, 134, 117, 163, 176, 138, 132],
    nota: 'O único sem época seca: em todos os meses são mais de 100 mm.' },
  { id: 'ca', nome: 'Caatinga', cor: '#A63A2B', ponto: 'invertido', cheio: false, traco: [2, 3],
    total: 754, outra: 675, meses: [103, 103, 131, 104, 53, 35, 26, 14, 11, 27, 65, 82],
    nota: 'O bioma mais seco. Mais da metade da chuva do ano cai de janeiro a abril.' },
];
export const bioma = (id) => BIOMAS.find((b) => b.id === id);

export const n = (v) => v.toLocaleString('pt-BR');
const lista = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);

/** Do mais chuvoso ao mais seco, pelo total do ano. */
export const ordem = () => [...BIOMAS].sort((a, b) => b.total - a.total);

/** Mês mais chuvoso e mais seco. Havendo empate, vêm os dois. */
export function extremos(b) {
  const quais = (v) => lista(MESES_NOME.filter((_, i) => b.meses[i] === v));
  const max = Math.max(...b.meses), min = Math.min(...b.meses);
  return { max, min, chuvoso: quais(max), seco: quais(min) };
}

/** O texto de cada bioma, na aba do total anual. */
export function descreve(b) {
  const x = extremos(b);
  return `${b.nota} Vai de ${n(x.min)} mm em ${x.seco} a ${n(x.max)} mm em ${x.chuvoso}.`;
}

/** Abertura da página: dois totais parecidos, distribuídos de modos bem diferentes. */
export function abertura() {
  const a = bioma('ce'), b = bioma('ma'), jul = 6;
  return `Compare o ${a.nome} com a ${b.nome}: os totais do ano são parecidos (${n(a.total)} e ${n(b.total)} mm), mas em ${MESES_NOME[jul]} caem ${n(a.meses[jul])} mm em um e ${n(b.meses[jul])} mm na outra.`;
}

/* ---------- o que está à mostra ---------- */
export const ABAS = ['mensal', 'anual'];
export const novo = () => ({ aba: 'mensal', ver: BIOMAS.map((b) => b.id) });
export const todos = (e) => e.ver.length === BIOMAS.length;
const emOrdem = (ids) => BIOMAS.map((b) => b.id).filter((id) => ids.includes(id));

/** Com todos à mostra, clicar em um deixa só ele; depois, cada clique põe ou tira. Tirar o último traz todos de volta. */
export function clica(e, id) {
  if (todos(e)) return { ...e, ver: [id] };
  const ver = emOrdem(e.ver.includes(id) ? e.ver.filter((x) => x !== id) : [...e.ver, id]);
  return { ...e, ver: ver.length ? ver : novo().ver };
}

/** O que o leitor de tela diz no lugar de cada gráfico. */
export function falado(e) {
  const nomes = lista(BIOMAS.filter((b) => e.ver.includes(b.id)).map((b) => b.nome));
  return {
    mensal: `Gráfico de linhas: chuva média de cada mês, em milímetros. À mostra: ${nomes}. Os valores estão na tabela abaixo.`,
    anual: `Gráfico de barras: chuva média do ano, em milímetros. ${ordem().map((b) => `${b.nome}, ${n(b.total)}`).join('; ')}.`,
  };
}

/* ---------- link: só o que difere do início ---------- */
export function paraLink(e) {
  const q = new URLSearchParams();
  if (e.aba !== 'mensal') q.set('v', e.aba);
  if (!todos(e)) q.set('b', e.ver.join('-'));
  return q.toString();
}
/** O que vier errado no link fica como no início. */
export function doLink(texto) {
  const q = new URLSearchParams(texto), e = novo();
  if (ABAS.includes(q.get('v'))) e.aba = q.get('v');
  const ver = emOrdem((q.get('b') ?? '').split('-'));
  if (ver.length) e.ver = ver;
  return e;
}

/* ---------- amostra do traço, nos botões ---------- */
const FORMAS = {
  circulo: '<circle cx="12" cy="6" r="3.4"/>',
  triangulo: '<path d="M12 1.8 16 9.2H8Z"/>',
  invertido: '<path d="M12 10.2 16 2.8H8Z"/>',
  quadrado: '<path d="M8.8 2.8h6.4v6.4H8.8Z"/>',
  losango: '<path d="M12 1.6 16.2 6 12 10.4 7.8 6Z"/>',
};
export const amostra = (b) =>
  `<svg viewBox="0 0 24 12" width="24" height="12" aria-hidden="true" fill="${b.cheio ? 'currentColor' : 'none'}" stroke="currentColor" stroke-width="1.6"><path d="M0 6h7M17 6h7" stroke-dasharray="${b.traco.length ? (b.traco[0] > 3 ? '3 1.5' : '1.4 1.4') : 'none'}"/>${FORMAS[b.ponto]}</svg>`;
