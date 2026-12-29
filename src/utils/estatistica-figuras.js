/* ==========================================================================
   OS DESENHOS DE media-mediana-e-desvio: o gráfico de pontos, em texto SVG,
   sem DOM. É o mesmo desenho na tela, na imagem baixada e na folha.

   Cada valor é uma bolinha empilhada sobre a sua posição na reta. A média é o
   triângulo embaixo da reta (o ponto de equilíbrio) e a mediana é a linha
   tracejada; a faixa clara vai de um desvio abaixo a um desvio acima da média.
   ========================================================================== */
import { medidas, casasDe, escreve, comAp, casasPara, fVal, txtV, MIL } from './estatistica.js';

export const COR = { media: '#00887B', mediana: '#B5472A', ponto: '#7A716A', tinta: '#1C1917', leve: '#6B645D', eixo: '#57534E', grade: '#ECE7DF', faixa: '#DDF0ED' };
const FONTE = "font-family=\"'IBM Plex Sans',system-ui,sans-serif\"";
const MARGEM = 26;
export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/* ---------- janela e escala ---------- */
const bonito = (x) => { const p = 10 ** Math.floor(Math.log10(x) + 1e-9); return [1, 2, 5, 10].map((k) => k * p).find((k) => k >= x * (1 - 1e-9)); };
/** O pedaço da reta que mostra os conjuntos com folga, em unidades dos dados. */
export function janelaDe(...conjuntos) {
  const l = conjuntos.flat().map((v) => v / MIL);
  if (!l.length) return { a: 0, b: 10 };
  const min = Math.min(...l), max = Math.max(...l), vao = max - min || Math.max(4, Math.abs(max) * .2);
  const passo = bonito(vao / 8), folga = max === min ? vao / 2 : vao * .12;
  let a = Math.floor((min - folga) / passo) * passo;
  const b = Math.ceil((max + folga) / passo) * passo;
  if (min >= 0 && a < 0) a = 0;                                     // dados sem negativos começam no zero, não antes
  return { a: +a.toFixed(6), b: +b.toFixed(6) };
}
export const escala = (jan, W) => {
  const k = (W - 2 * MARGEM) / (jan.b - jan.a);
  return { X: (x) => MARGEM + (x - jan.a) * k, x: (px) => jan.a + (px - MARGEM) / k };
};
/** De quanto em quanto o ponto anda ao ser arrastado, em milésimos. */
export function passoDe(jan, casas) {
  return Math.max(10 ** (3 - casas), Math.round(bonito((jan.b - jan.a) / 200) * MIL), 1);
}

/* ---------- empilhar ---------- */
/** Posição de cada bolinha: sobe um nível quando encostaria na vizinha. */
export function empilha(vs, X, r) {
  const ordem = vs.map((v, i) => ({ i, x: X(v / MIL) })).sort((a, b) => a.x - b.x || a.i - b.i), fim = [];
  let topo = 0;
  for (const o of ordem) {
    let n = 0;
    while (fim[n] !== undefined && o.x - fim[n] < 2 * r + .5) n++;
    fim[n] = o.x; o.n = n; topo = Math.max(topo, n + 1);
  }
  return { pos: ordem.sort((a, b) => a.i - b.i), topo };
}

const texto = (x, y, t, { cor = COR.tinta, tam = 13, anc = 'middle', peso = 400, extra = '' } = {}) =>
  `<text x="${x.toFixed(1)}" y="${y.toFixed(1)}" font-size="${tam}" fill="${cor}" text-anchor="${anc}" font-weight="${peso}" ${extra}>${t}</text>`;
const HALO = 'paint-order="stroke" stroke="#fff" stroke-width="4" stroke-linejoin="round"';

/** O gráfico de pontos. `ver` diz o que marcar: { media, mediana, faixa }.
    `sel` é o ponto em destaque; `mexe` põe os atributos de quem se arrasta. */
export function pontos({ W, H = 240, vs, jan = janelaDe(vs), ver = {}, sel = null, mexe = false, amostra = false, nome = '', rotulos = true, mm = false }) {
  const { X } = escala(jan, W), m = medidas(vs, amostra), s = [];
  const casas = m ? casasPara(vs) : 2;
  const cab = nome ? 22 : 4, linhas = rotulos ? (ver.media ? 1 : 0) + (ver.mediana ? 1 : 0) : 0;
  const topo = cab + 18 * linhas + (sel === null && !mexe ? 4 : 18), base = H - 38;
  let r = W < 480 ? 9 : 11, pilha = empilha(vs, X, r);
  while (r > 2 && base - pilha.topo * (2 * r + 1) < topo) { r -= .5; pilha = empilha(vs, X, r); }
  const y = (n) => base - 2 - r - n * (2 * r + 1);

  if (m && ver.faixa && m.desvio) {
    const c = fVal(m.media), d = m.desvio.v, e = Math.max(MARGEM - 14, X(c - d)), f = Math.min(W - MARGEM + 14, X(c + d));
    if (f > e) s.push(`<rect class="faixa" x="${e.toFixed(1)}" y="${(cab + 18 * linhas + 2).toFixed(1)}" width="${(f - e).toFixed(1)}" height="${(base - cab - 18 * linhas - 2).toFixed(1)}" fill="${COR.faixa}"/>`);
  }
  if (nome) s.push(texto(4, 15, esc(nome), { anc: 'start', peso: 600, tam: 14 }));

  // A reta e as marcas.
  s.push(`<line x1="${MARGEM - 14}" x2="${W - MARGEM + 14}" y1="${base}" y2="${base}" stroke="${COR.eixo}" stroke-width="1.5"/>`);
  const largura = Math.max(...[jan.a, jan.b].map((v) => txtV(Math.round(v * MIL)).length)) * 7.5 + 11;
  const passo = Math.max(bonito((jan.b - jan.a) / Math.max(2, Math.min(16, Math.floor((W - 2 * MARGEM) / largura)))), 10 ** -casasDe(vs));
  const k0 = Math.ceil(jan.a / passo - 1e-6), k1 = Math.floor(jan.b / passo + 1e-6);
  for (let k = k0; k <= k1; k++) {
    const x = X(k * passo);
    s.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${base}" y2="${base + 5}" stroke="${COR.eixo}" stroke-width="1.2"/>`);
    s.push(texto(x, base + 30, txtV(Math.round(k * passo * MIL)), { cor: COR.leve, tam: 12.5 }));
  }

  // Média e mediana: a linha sobe até o rótulo, um em cada altura.
  let alt = cab + 12, outra = null;
  const marca = (rot, f, cor, traco) => {
    const v = fVal(f), x = X(v), fora = x < MARGEM - 14 || x > W - MARGEM + 14;
    if (fora) return;
    const t = `${rot} ${comAp(escreve(f, casas))}`, meia = t.length * 3.6;
    s.push(`<line x1="${x.toFixed(1)}" x2="${x.toFixed(1)}" y1="${rotulos ? alt + 4 : cab}" y2="${base}" stroke="${cor}" stroke-width="2" ${traco}/>`);
    if (rotulos) {
      let c = x;                                                    // perto da outra linha, o rótulo sai para o lado dela
      if (outra !== null && Math.abs(x - outra) < meia + 5) c = x >= outra ? outra + meia + 6 : outra - meia - 6;
      if (c > W - meia - 2 && outra !== null) c = outra - meia - 6;
      s.push(texto(Math.min(W - meia - 2, Math.max(meia + 2, c)), alt, t, { cor, peso: 600, extra: HALO })); alt += 18;
    }
    outra = x;
  };
  if (m && ver.media) marca('média', m.media, COR.media, '');
  if (m && ver.mediana) marca('mediana', m.mediana, COR.mediana, 'stroke-dasharray="6 4"');
  if (m && ver.media) {
    const x = X(fVal(m.media));
    if (x >= MARGEM - 14 && x <= W - MARGEM + 14) s.push(`<path d="M${x.toFixed(1)} ${base + 1}l8 13h-16z" fill="${COR.media}"/>`);
  }

  pilha.pos.forEach((o) => {
    const cy = y(o.n), v = vs[o.i], liga = o.i === sel;
    const at = mexe ? ` tabindex="${o.i === (sel ?? 0) ? 0 : -1}" role="slider" aria-label="Valor ${o.i + 1} de ${vs.length}" aria-valuenow="${v / MIL}" aria-valuetext="${txtV(v)}" aria-valuemin="${-MIL * MIL}" aria-valuemax="${MIL * MIL}"` : '';
    s.push(`<circle class="pt${liga ? ' sel' : ''}" data-i="${o.i}" cx="${o.x.toFixed(1)}" cy="${cy.toFixed(1)}" r="${r}" fill="${liga ? COR.tinta : COR.ponto}" stroke="#fff" stroke-width="1"${at}><title>${txtV(v)}</title></circle>`);
  });
  if (sel !== null && pilha.pos[sel]) {
    const o = pilha.pos[sel]; s.push(texto(o.x, y(o.n) - r - 5, txtV(vs[sel]), { peso: 600, extra: HALO }));
  }
  const fala = m ? `Gráfico de pontos${nome ? ` de ${esc(nome)}` : ''} com ${m.n} ${m.n === 1 ? 'valor' : 'valores'}, de ${txtV(m.min)} a ${txtV(m.max)}` : 'Gráfico de pontos vazio';
  const tam = mm ? `width="${(W / 4).toFixed(1)}mm" height="${(H / 4).toFixed(1)}mm"` : `width="${W}" height="${H}"`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" ${tam} role="${mexe ? 'group' : 'img'}" aria-label="${fala}" ${FONTE}>${s.join('')}</svg>`;
}
