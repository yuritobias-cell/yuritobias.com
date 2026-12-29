/* Média, mediana e desvio: refaz as medidas por outro caminho (a variância sai das diferenças entre
   os pares, sem passar pela média; a mediana sai de contar quantos ficam de cada lado) e resolve cada
   questão a partir do enunciado que o aluno lê. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';

const E = await import(U + 'estatistica.js');
const Q = await import(U + 'estatistica-questoes.js');
const D = await import(U + 'estatistica-figuras.js');
const { semear } = await import(U + 'matematica.js');
const R = relato('Média, mediana e desvio');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const perto = (a, b, tol = 1e-7) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const V = (f) => Number(f.n) / Number(f.d);

// ---- as medidas, de novo, com os números em unidades comuns
function refaz(l) {
  const n = l.length;
  let pares = 0;
  for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) pares += (l[i] - l[j]) ** 2;
  const media = l.reduce((a, x) => a + (x - l[0]) / n, l[0]);
  // Mediana: o ponto médio do intervalo em que tantos ficam abaixo quanto acima.
  const abaixo = (x) => l.filter((y) => y < x).length,
    acima = (x) => l.filter((y) => y > x).length;
  const meio = l.filter((x) => abaixo(x) <= n / 2 && acima(x) <= n / 2);
  const mediana = (Math.min(...meio) + Math.max(...meio)) / 2;
  const vezes = (x) => l.filter((y) => y === x).length;
  const topo = Math.max(...l.map(vezes)),
    unicos = [...new Set(l)].sort((a, b) => a - b);
  const modas = unicos.length > 1 && unicos.every((x) => vezes(x) === topo) ? [] : unicos.filter((x) => vezes(x) === topo);
  return {
    n,
    media,
    mediana,
    modas,
    unicos,
    vezes,
    vari: pares / n ** 2,
    amostral: n > 1 ? pares / n / (n - 1) : null,
    dm: l.reduce((a, x) => a + Math.abs(x - media), 0) / n,
  };
}

// ---- do HTML para texto e do texto para número
const texto = (h) =>
  h
    .replace(/<span class="fr"><span class="fr-n">(.*?)<\/span><span class="fr-d">(.*?)<\/span><\/span>/g, '{$1¦$2}')
    .replace(/<\/(?:p|tr|li)>/g, '\n')
    .replace(/<\/t[dh]>/g, ' | ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/−/g, '-');
const NUM = /-?\d+(?:\.\d{3})*(?:,\d+)?/g;
const num = (s) => Number(s.replace(/\./g, '').replace(',', '.'));
const nums = (s) => (texto(s).match(NUM) ?? []).map(num);
const casasDe = (s) => (s.split(',')[1] ?? '').length;
/** O que está escrito bate com o valor: exato, ou arredondado quando vem com ≈. */
function escrito(s, v) {
  const t = s.replace(/−/g, '-').trim(),
    ap = t.startsWith('≈'),
    n = t.match(NUM)?.[0];
  if (n === undefined) return false;
  return ap
    ? Math.abs(num(n) - v) <= 0.5 * 10 ** -casasDe(n) + 1e-7 * Math.max(1, Math.abs(v)) &&
        (Math.abs(v) > 1e5 || Math.abs(num(n) - v) > 1e-9)
    : perto(num(n), v, 1e-10);
}

// ---- 1. medidas e contas escritas, com inteiros, decimais, negativos e repetidos
for (let k = 0; k < casos(3000); k++) {
  const casas = sorte(0, 3),
    p = 10 ** casas,
    alto = [5, 12, 100, 9000][sorte(0, 3)],
    n = sorte(1, k % 9 ? 14 : 80);
  const l = Array.from({ length: n }, () => sorte(k % 3 ? 0 : -alto * p, alto * p) / p);
  if (k % 4 === 0) for (let i = 1; i < n; i++) if (Math.random() < 0.5) l[i] = l[sorte(0, i - 1)];
  const vs = l.map((x) => Math.round(x * 1000)),
    r = refaz(l),
    m = E.paraContas(vs),
    am = E.medidas(vs, true);
  const onde = l.join(' ');
  confere(perto(V(m.media), r.media), 'média', V(m.media), r.media, onde);
  confere(perto(V(m.mediana), r.mediana), 'mediana', V(m.mediana), r.mediana, onde);
  confere(m.moda.map((v) => v / 1000).join() === r.modas.join(), 'moda', m.moda, r.modas, onde);
  confere(perto(V(m.variancia), r.vari, 1e-6), 'variância', V(m.variancia), r.vari, onde);
  confere(n === 1 ? am.variancia === null : perto(V(am.variancia), r.amostral, 1e-6), 'variância da amostra', onde);
  confere(perto(m.desvio.v ** 2, r.vari, 1e-6), 'desvio-padrão', m.desvio.v, onde);
  confere(!m.desvio.exata || perto(V(m.desvio.exata), m.desvio.v), 'raiz exata', onde);
  confere(perto(V(m.dm), r.dm, 1e-6), 'desvio médio', V(m.dm), r.dm, onde);
  confere(perto(m.amplitude / 1000, Math.max(...l) - Math.min(...l)), 'amplitude', onde);
  const naFaixa = l.filter((x) => (x - r.media) ** 2 <= r.vari * (1 + 1e-9) + 1e-12).length;
  confere(E.dentroDaFaixa(m) === naFaixa, 'quantos na faixa', E.dentroDaFaixa(m), naFaixa, onde);

  const tm = texto(E.contaModa(m)),
    lidas = nums(tm);
  const dita =
    r.unicos.length === 1
      ? lidas[0] === l[0]
      : !r.modas.length
        ? /não há moda/.test(tm)
        : r.modas.every((x) => lidas.includes(x)) && lidas.includes(r.vezes(r.modas[0]));
  confere(dita, 'frase da moda', tm, r.modas, onde);

  const c = E.casasPara(vs);
  for (const tab of [false, true]) {
    const cm = texto(E.contaMedia(m, tab, c))
      .trim()
      .split('\n')
      .pop();
    confere(escrito(cm.match(/(?:= |(?=≈ ))([^={}]*)$/)[1], r.media), 'fim da conta da média', cm, r.media);
    const fr = [...cm.matchAll(/\{([^{}¦]*)¦([^{}¦]*)\}/g)].at(-1);
    confere(perto(num(fr[1]) / num(fr[2]), r.media, 1e-6) && num(fr[2]) === n, 'fração da média', cm);
    const cd = texto(E.contaMediana(m, tab, c));
    confere(escrito(cd.trim().match(/= ([^=]*)$/)[1], r.mediana), 'fim da conta da mediana', cd, r.mediana);
    const t = E.linhasDesvio(m, tab, c, true),
      base = tab ? r.unicos : [...l].sort((a, b) => a - b);
    confere(t.linhas.length === base.length, 'linhas da tabela', t.linhas.length, base.length, onde);
    confere(
      t.linhas.every((x) => x.length === t.colunas.length) && t.soma.length === t.colunas.length,
      'colunas da tabela',
      onde,
    );
    t.linhas.forEach((x, i) => {
      const f = tab ? r.vezes(base[i]) : 1,
        d = base[i] - r.media,
        esperado = tab ? [base[i], f, d, f * Math.abs(d), d * d, f * d * d] : [base[i], d, Math.abs(d), d * d];
      confere(
        x.every((s, j) => escrito(s, esperado[j])),
        'linha da tabela',
        x,
        esperado,
        onde,
      );
    });
    confere(escrito(t.soma.at(-1), r.vari * n), 'soma dos quadrados', t.soma, r.vari * n, onde);
  }
  const dp = texto(E.contaDesvio(m, c)).trim().split('\n');
  confere(escrito(dp[0].match(/(?:= |(?=≈ ))([^={}]*)$/)[1], r.vari), 'variância escrita', dp[0], r.vari);
  confere(escrito(dp[1].match(/(?:= |(?=≈ ))([^=√]*)$/)[1], Math.sqrt(r.vari)), 'desvio escrito', dp[1], Math.sqrt(r.vari));

  // Ida e volta: a caixa de texto e o link devolvem o mesmo conjunto.
  const igual = (a, b) => a.length === b.length && a.every((v, i) => v === b[i]);
  confere(igual(E.leDados(E.escreveDados(vs)).vs, vs), 'texto de ida e volta', onde);
  confere(igual(E.leDados(E.escreveDados(vs, true)).vs, m.rol), 'texto com frequências', onde);
  confere(igual(E.doLink(E.paraLink(vs)), vs), 'link de ida e volta', onde);
}

// ---- 2. leitura do que o professor cola
const LE = [
  ['7,5 8 6,5', [7.5, 8, 6.5]],
  ['7, 8, 9', [7, 8, 9]],
  ['7,8,9', [7, 8, 9]],
  ['7;8;9', [7, 8, 9]],
  ['7\n8\r\n9\t10', [7, 8, 9, 10]],
  ['1.62 1.70 1.625', [1.62, 1.7, 1.625]],
  ['1.500 2.300,50', [1500, 2300.5]],
  ['R$ 1.800; R$ 2000', [1800, 2000]],
  ['12% 15 %', [12, 15]],
  ['-3 −4 –5', [-3, -4, -5]],
  ['7x3 8', [7, 7, 7, 8]],
  ['7 × 3', [7, 7, 7]],
  ['0,5*2', [0.5, 0.5]],
  ['7x0 8', [8]],
  ['', []],
];
for (const [t, l] of LE) {
  const r = E.leDados(t);
  confere(r.vs.join() === l.map((x) => Math.round(x * 1000)).join() && !r.fora.length, 'leitura', JSON.stringify(t), r);
}
confere(E.leDados('8 dez 9').fora.join() === 'dez', 'palavra fica de fora');
confere(E.leDados('9999999 1').fora.length === 1, 'número grande demais fica de fora');
confere(E.leDados('5x9999').vs.length === E.MAX_N && E.leDados('5x9999').cortou, 'limite de valores');
confere(E.leDados('0,12345').arredondou, 'aviso de arredondamento');
for (const x of E.EXEMPLOS) confere(E.leDados(x.d).vs.length > 1 && !E.leDados(x.d).fora.length, 'exemplo ilegível', x.id);

// ---- 3. a comparação em palavras
for (const x of E.PARES) {
  const [a, b] = [x.a, x.b].map((t) => refaz(t.split(' ').map(num))),
    f = E.compara(E.medidas(E.leDados(x.a).vs), E.medidas(E.leDados(x.b).vs), 'AA', 'BB');
  confere(
    perto(a.media, b.media) ? /médias são iguais/.test(f) : f.includes(`Maior média: ${a.media > b.media ? 'AA' : 'BB'}`),
    'comparação das médias',
    x.id,
    f,
  );
  confere(
    perto(a.vari, b.vari) || f.includes(`Os valores de ${a.vari > b.vari ? 'BB' : 'AA'} são mais regulares`),
    'quem é mais regular',
    x.id,
    f,
  );
  confere(
    perto(a.vari, b.vari)
      ? /desvios-padrão são iguais/.test(f)
      : f.includes(`Maior desvio-padrão: ${a.vari > b.vari ? 'AA' : 'BB'}`),
    'comparação dos desvios',
    x.id,
    f,
  );
}

// ---- 4. o gráfico: cada bolinha no lugar, sem encostar na outra, e dentro do quadro
for (let k = 0; k < casos(500); k++) {
  const W = [300, 347, 640, 960][k % 4],
    H = [130, 200, 240][k % 3],
    alto = [6, 40, 3000][sorte(0, 2)],
    n = sorte(1, k % 5 ? 30 : 300);
  const vs = Array.from({ length: n }, () => sorte(k % 2 ? 0 : -alto, alto) * 1000),
    jan = D.janelaDe(vs),
    s = D.pontos({ W, H, vs, jan, ver: { media: true, mediana: true, faixa: true }, nome: 'A' });
  const c = [...s.matchAll(/data-i="(\d+)" cx="([\d.-]+)" cy="([\d.-]+)" r="([\d.]+)"/g)].map((x) => x.slice(1).map(Number));
  confere(c.length === n, 'pontos no desenho', c.length, n);
  const { X } = D.escala(jan, W),
    r = c[0][3];
  for (const [i, x, y] of c)
    confere(
      Math.abs(x - X(vs[i] / 1000)) < 0.06 && x > 8 && x < W - 8 && y + r <= H - 38,
      'ponto fora do lugar',
      vs[i],
      x,
      y,
      W,
      H,
    );
  if (n <= 30)
    confere(
      c.every(([i, x, y]) => y - r > 0 && c.every(([j, u, v]) => i === j || Math.hypot(x - u, y - v) > 2 * r - 0.1)),
      'pontos encostados ou cortados',
      W,
      H,
      vs.join(' '),
    );
  const tri = s.match(/<path d="M([\d.-]+)/);
  confere(tri && Math.abs(Number(tri[1]) - X(refaz(vs.map((v) => v / 1000)).media)) < 0.06, 'triângulo da média', vs.join(' '));
}

// ---- 5. as questões, resolvidas pelo enunciado
const EXT = { quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9 };
const extenso = (t) => EXT[t.toLowerCase().match(/quatro|cinco|seis|sete|oito|nove/)[0]];
const dados = (h) => {
  const t = h.slice(h.indexOf('<span class="dados">'));
  return (t.match(/<span>(.*?)<\/span>/g) ?? []).map((x) => nums(x)[0]);
};
const muda = (a, b) => (perto(a, b) ? 'não muda' : b > a ? 'aumenta' : 'diminui');
const valorDe = (it) => (it.v.q ? it.v.v : V(it.v));
/** Conjuntos sorteados põem cada frase à prova: a verdadeira nunca falha, a falsa falha em algum. */
const FRASE = {
  entre: (l, r) => r.media <= Math.max(...l) + 1e-9,
  metade: (l, r) => l.filter((x) => x > r.media + 1e-9).length === l.length / 2,
  zero: (l, r) => r.vari > 1e-12 || new Set(l).size === 1,
  membro: (l, r) => l.some((x) => perto(x, r.mediana)),
  somar: (l, r) => perto(Math.sqrt(refaz(l.map((x) => x + 3)).vari), Math.sqrt(r.vari) + 3),
  dobrar: (l, r) => perto(refaz(l.map((x) => 2 * x)).vari, 4 * r.vari),
  desvios: (l, r) => Math.abs(l.reduce((a, x) => a + x - r.media, 0)) < 1e-7,
  mesmamedia: (l, r) => perto(refaz(l.map((x) => 2 * r.media - x).concat(r.media)).vari, r.vari),
  maior: (l) => {
    const c = l.slice(0, 5).sort((a, b) => a - b);
    return c.length < 5 || refaz(c).mediana === refaz([...c.slice(0, 4), c[4] + 50]).mediana;
  },
  negativo: (_, r) => r.vari < 0,
  extremo: () => true, // "costuma": não há como refutar com um conjunto
  mediadasmedias: (l, r) => l.length < 3 || perto((l[0] + refaz(l.slice(1)).media) / 2, r.media),
};
confere(
  Q.FRASES.every((f) => FRASE[f.id]),
  'frase sem conferência no teste',
  Q.FRASES.filter((f) => !FRASE[f.id]).map((f) => f.id),
);
for (const f of Q.FRASES) {
  if (!FRASE[f.id]) continue;
  let falhou = 0;
  for (let i = 0; i < 400; i++) {
    const l = Array.from({ length: sorte(2, 9) }, () => sorte(0, 12));
    if (!FRASE[f.id](l, refaz(l))) falhou++;
  }
  confere(f.v ? falhou === 0 : falhou > 0, 'frase com o valor trocado', f.f);
}

const RESOLVE = {
  calcular: (q) => {
    const l = dados(q.html);
    confere(l.length === extenso(texto(q.html)), 'quantidade no enunciado', texto(q.html));
    const r = refaz(l);
    confere(perto(r.vari, Math.round(r.vari)) && r.vari > 0, 'variância limpa', l);
    return [r.media, r.mediana, Math.sqrt(r.vari)];
  },
  tabela: (q) => {
    const [x, f] = q.html.match(/<tr>.*?<\/tr>/g).map((t) => (t.match(/<td>.*?<\/td>/g) ?? []).map((c) => nums(c)[0]));
    const r = refaz(x.flatMap((v, i) => Array(f[i]).fill(v)));
    confere(r.modas.length === 1, 'moda única', x, f);
    return [r.media, r.mediana, r.modas[0]];
  },
  media: (q) => {
    const t = texto(q.html);
    if (/nota que falta/.test(t)) {
      const l = dados(q.html);
      confere(l.length === extenso(t) - 1, 'notas dadas', t);
      const M = num(t.match(/é (\d+)\./)[1]);
      for (let x = 0; x <= 10; x++) if (perto(refaz([...l, x]).media, M)) return [x];
      return [NaN];
    }
    if (/Entra uma pessoa/.test(t))
      return [refaz([...Array(extenso(t)).fill(num(t.match(/é (\d+) anos/)[1])), num(t.match(/de (\d+) anos/)[1])]).media];
    const [a, ma, b, mb] = t
      .match(/os (\d+) alunos da turma A tiveram média (\d+) e os (\d+) alunos da turma B tiveram média (\d+)/)
      .slice(1)
      .map(Number);
    return [refaz([...Array(a).fill(ma), ...Array(b).fill(mb)]).media];
  },
  muda: (q) => {
    const t = texto(q.html),
      l = dados(q.html),
      max = Math.max(...l),
      sem = [...l];
    sem.splice(sem.indexOf(max), 1);
    const ACOES = [
      [/maior valor aumenta (\d+)/, (k) => [...sem, max + k]],
      [/todos os valores aumentam (\d+)/, (k) => l.map((x) => x + k)],
      [/todos os valores dobram/, () => l.map((x) => 2 * x)],
      [/igual a (\d+)/, (k) => [...l, k]],
      [/maior valor, (\d+), sai/, (k) => (k === max ? sem : null)],
    ];
    const [frase, faz] = ACOES.find(([re]) => re.test(t)) ?? [];
    const novo = faz?.(Number(t.match(frase)[1]));
    confere(novo, 'ação que o teste não conhece', t);
    const a = refaz(l),
      b = refaz(novo ?? l);
    const g = q.gab
      .match(/<tr>.*?<\/tr>/g)
      .slice(1)
      .map((x) => x.match(/<td>(.*?)<\/td>/g).map((c) => texto(c).replace(/\|/g, '')));
    [
      ['media', 0],
      ['mediana', 1],
    ].forEach(([c, i]) => confere(escrito(g[i][0], a[c]) && escrito(g[i][1], b[c]), 'antes e depois', c, g[i], a[c], b[c]));
    confere(escrito(g[2][0], Math.sqrt(a.vari)) && escrito(g[2][1], Math.sqrt(b.vari)), 'antes e depois do desvio', g[2], l);
    return [muda(a.media, b.media), muda(a.mediana, b.mediana), muda(a.vari, b.vari)];
  },
  comparar: (q) => {
    // Lê os conjuntos do próprio desenho.
    const jan = D.janelaDe(...q.figs.map((f) => f.vs)),
      X = D.escala(jan, 640).x;
    const [a, b] = q.figs.map((f) =>
      refaz([...D.pontos({ W: 640, H: 130, vs: f.vs, jan }).matchAll(/ cx="([\d.]+)"/g)].map((x) => Math.round(X(Number(x[1]))))),
    );
    confere(
      q.figs.every((f) => texto(q.html).includes(f.nome.replace(/ [AB12]$/, '')) || /turmas|trens|máquinas/.test(q.html)),
      'nome no enunciado',
      q.html,
    );
    confere(Math.abs(Math.sqrt(a.vari) - Math.sqrt(b.vari)) > 0.99, 'desvios parecidos demais para ver', texto(q.html));
    const quem = (x, y) => (perto(x, y) ? 'iguais' : x > y ? q.figs[0].nome : q.figs[1].nome);
    return [quem(a.media, b.media), quem(a.vari, b.vari)];
  },
  montar: (q) => {
    const [n, M, Md] = [
      extenso(texto(q.html)),
      ...texto(q.html)
        .match(/média (\d+) e mediana (\d+)/)
        .slice(1)
        .map(Number),
    ];
    const ex = dados(q.gab),
      r = refaz(ex);
    confere(
      ex.length === n && perto(r.media, M) && r.mediana === Md && ex.every((x) => x >= 0 && x <= 10),
      'exemplo do gabarito',
      texto(q.html),
      ex,
    );
    confere(
      Q.confereMonta(
        q,
        ex.map((x) => x * 1000),
      ).certo,
      'exemplo recusado',
      ex,
    );
    for (let i = 0; i < 6; i++) {
      const l = Array.from({ length: n }, () => sorte(0, 10)),
        s = refaz(l);
      confere(
        Q.confereMonta(
          q,
          l.map((x) => x * 1000),
        ).certo === (perto(s.media, M) && s.mediana === Md),
        'conjunto mal julgado',
        l,
        M,
        Md,
      );
    }
    confere(
      !Q.confereMonta(
        q,
        [...ex, M].map((x) => x * 1000),
      ).certo,
      'aceitou um valor a mais',
      ex,
    );
    return [];
  },
  vf: (q) => q.itens.map((it) => (Q.FRASES.find((f) => f.f === it.rot).v ? 'verdadeira' : 'falsa')),
};
confere(
  Object.keys(Q.TIPOS).every((k) => RESOLVE[k]),
  'tipo sem resolução no teste',
  Object.keys(Q.TIPOS),
);
semear(String(sorte(1, 1e9)));
for (const tipo of Object.keys(Q.TIPOS))
  for (let k = 0; RESOLVE[tipo] && k < casos(400); k++) {
    const q = Q.questao(tipo),
      certo = RESOLVE[tipo](q);
    confere(!/NaN|undefined|Infinity|null/.test(q.html + q.gab), 'texto quebrado', q.html, q.gab);
    confere(certo.length === q.itens.length, 'itens da questão', tipo, certo, q.itens.length);
    q.itens.forEach((it, i) => {
      const onde = [tipo, it.rot, texto(q.html)];
      if (it.tipo === 'esc') {
        confere(it.v === certo[i] && it.op.includes(it.v), 'resposta errada', it.v, certo[i], ...onde);
        for (const o of it.op) confere(Q.confereItem(it, o) === (o === certo[i]), 'opção mal julgada', o, ...onde);
        return;
      }
      confere(perto(valorDe(it), certo[i]), 'resposta errada', valorDe(it), certo[i], ...onde);
      const duas = certo[i].toFixed(2).replace('.', ',');
      confere(Q.confereItem(it, duas) && Q.confereItem(it, String(certo[i])), 'recusou a resposta certa', duas, ...onde);
      confere(
        !Q.confereItem(it, String(certo[i] + 0.2).replace('.', ',')) && !Q.confereItem(it, '') && !Q.confereItem(it, 'x'),
        'aceitou resposta errada',
        certo[i],
        ...onde,
      );
      const final = texto(q.gab) + texto(Q.respostaDe(it)),
        t = certo[i].toLocaleString('pt-BR', { maximumFractionDigits: 2 });
      confere(final.includes(t), 'resposta fora do gabarito', t, ...onde);
    });
  }
confere(
  Q.confereItem({ tipo: 'num', v: { q: 1, exata: null, v: Math.sqrt(8) } }, '2√2') &&
    Q.confereItem({ tipo: 'num', v: { q: 1, exata: null, v: Math.sqrt(8) } }, '√8'),
  'resposta com raiz',
);
confere(!Q.confereItem({ tipo: 'num', v: { q: 1, exata: null, v: Math.sqrt(8) } }, '3'), 'raiz arredondada para inteiro');

// ---- 6. a folha: a mesma semente dá a mesma lista, sem questão repetida e com todos os tipos
for (let k = 0; k < casos(60); k++) {
  const faz = () => (semear(`f${k}`), Q.listaDe(Object.keys(Q.TIPOS), 14).map((q) => q.html + q.gab));
  const a = faz();
  confere(a.join() === faz().join(), 'a semente não repetiu a lista', k);
  semear(`f${k}`);
  confere(
    new Set(Q.listaDe(Object.keys(Q.TIPOS), 14).map((q) => q.tipo)).size === Object.keys(Q.TIPOS).length,
    'tipo que sumiu da lista',
    k,
  );
  confere(new Set(a).size === a.length, 'questão repetida', k);
}
R.fim(`${mil(feitas)} conferências`);
