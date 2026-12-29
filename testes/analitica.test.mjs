/* Reta e circunferência: refaz as contas só com decimais e com o que está escrito na tela. As equações são
   lidas do HTML e testadas em pontos; a distância até a reta sai de procurar o ponto mais próximo; os
   pontos comuns saem de percorrer a circunferência; e cada questão é resolvida pelo enunciado. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';

const A = await import(U + 'analitica.js');
const C = await import(U + 'analitica-cenas.js');
const G = await import(U + 'analitica-figuras.js');
const Q = await import(U + 'analitica-questoes.js');
const { semear } = await import(U + 'matematica.js');
const R = relato('Reta e circunferência');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo)
    R.falha(
      oque,
      ...onde.map((x) => (typeof x === 'string' ? x : JSON.stringify(x, (_, v) => (typeof v === 'bigint' ? String(v) : v)))),
    );
};
const sorte = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const perto = (a, b, tol = 1e-6) => Math.abs(a - b) <= tol * Math.max(1, Math.abs(a), Math.abs(b));
const dd = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);

// ---- do HTML para uma linha de texto: {a¦b} é fração, √[a] é raiz
function texto(h) {
  let antes;
  do {
    antes = h;
    h = h
      .replace(
        /<span class="fr"><span class="fr-n">((?:(?!<span).)*?)<\/span><span class="fr-d">((?:(?!<span).)*?)<\/span><\/span>/g,
        '{$1¦$2}',
      )
      .replace(/<span class="rad">√<span class="rad-b">((?:(?!<span).)*?)<\/span><\/span>/g, '√[$1]')
      .replace(/<span class="nw">((?:(?!<span).)*?)<\/span>/g, '$1');
  } while (h !== antes);
  return h
    .replace(/<sup>2<\/sup>/g, '²')
    .replace(/<sup>(.*?)<\/sup>/g, '^$1')
    .replace(/<\/(?:p|tr|li|span)>|<br>/g, '\n')
    .replace(/<\/td>/g, ' ')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/−/g, '-');
}
/* Calcula um trecho de conta como o aluno leria: 3√[5]/2, (-2)² + 4 · 3, |…|, 2x com x dado. */
function calcula(t, x = NaN, y = NaN, k = NaN) {
  const s = t
    .replace(/\{/g, '((')
    .replace(/¦/g, ')/(')
    .replace(/\}/g, '))')
    .replace(/√\[([^\]]*)\]/g, 'R($1)')
    .replace(/√(\d+)/g, 'R($1)')
    .replace(/\|([^|]*)\|/g, 'M($1)')
    .replace(/(\d),(\d)/g, '$1.$2')
    .replace(/ ?· ?/g, '*')
    .replace(/²/g, '**2')
    .replace(/(\d|\)|[xyk])(?=\s*(?:[xyk(]|R\(|M\())/g, '$1*')
    .replace(/(\d|\)|[xyk])(?=\s*(?:[xyk(]|R\(|M\())/g, '$1*')
    .replace(/(?<![\w)])-\s*([\d.]+|\([^()]*\))\*\*2/g, '-1*$1**2');
  if (!/^[\d\s.()+\-*/xykRM]*$/.test(s) || !s.trim()) return NaN;
  try {
    return new Function('x', 'y', 'k', 'R', 'M', `return (${s})`)(x, y, k, Math.sqrt, Math.abs);
  } catch {
    return NaN;
  }
}
/** Uma igualdade "a = b" vale no ponto? Devolve a diferença entre os lados. */
const sobra = (eq, [x, y]) => {
  const [a, b] = eq.split('=');
  return calcula(a, x, y) - calcula(b, x, y);
};
const PAR = /\((-?[^;(){}]*?(?:\{[^}]*\})?),\s*(-?[^;(){}]*?(?:\{[^}]*\})?)\)/;
const leParTxt = (t) => {
  const m = t.match(PAR);
  return m && [calcula(m[1]), calcula(m[2])];
};
/* As contas escritas: cada linha encadeia igualdades, e todo trecho só de números tem de dar o mesmo. */
function linhas(h, onde) {
  const nomes = {}; // d, D e m valem o mesmo em todas as linhas da conta
  for (const l of texto(h).split('\n')) {
    const t = l
      .trim()
      .replace(/^Centro .*?, r/, 'r')
      .replace(/^M = .*$/, '')
      .replace(/^C = \(\{.*$/, '');
    for (const pedaco of t.split(/, (?=[xy] =|m′ =|m)|: /)) {
      const partes = pedaco.split(/ ?(=|≈) ?/).filter((_, i) => i % 2 === 0),
        op = [...pedaco.matchAll(/[=≈]/g)].map((m) => m[0]);
      if (partes.length < 2 || /[<>]/.test(pedaco)) continue;
      let v = null;
      partes.forEach((p, i) => {
        const w = /[a-zA-ZΔ′₀]/.test(p) ? NaN : calcula(p);
        if (Number.isNaN(w)) return;
        if (v !== null)
          confere(op[i - 1] === '≈' ? Math.abs(v - w) <= 0.0051 : perto(v, w), 'linha da conta não fecha', pedaco, onde);
        const nome = pedaco.match(/^([dDm]) = /)?.[1];
        if (nome && op[i - 1] !== '≈')
          confere(perto((nomes[nome] ??= w), w), 'a conta muda de valor entre as linhas', pedaco, onde);
        v = w;
      });
    }
  }
}

// ---- equações e distâncias, em pontos sorteados
const fr = () => {
  const d = [1, 1, 1, 2, 3, 4][sorte(0, 5)];
  return A.F(sorte(-12 * d, 12 * d), d);
};
const ponto = (int) => (int ? A.pt(sorte(-9, 9), sorte(-9, 9)) : A.pt(fr(), fr()));
const n = (P) => [A.fVal(P.x), A.fVal(P.y)];
const naReta = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
/** Menor distância de p à reta ab, por busca ternária: sem fórmula. */
function maisPerto(p, a, b) {
  let lo = -1e3,
    hi = 1e3;
  const f = (t) => dd(p, naReta(a, b, t));
  for (let i = 0; i < 200; i++) {
    const u = lo + (hi - lo) / 3,
      v = hi - (hi - lo) / 3;
    f(u) < f(v) ? (hi = v) : (lo = u);
  }
  return { d: f((lo + hi) / 2), H: naReta(a, b, (lo + hi) / 2) };
}
const fato = (r, nome) => {
  const f = r.fatos.find((x) => x[0] === nome);
  return f && texto(f[1]).trim();
};
const valor = (t) => calcula(t.split('=').at(-1).split('≈')[0]); // "m = 4/3 ≈ 1,33" → 4/3
/** Um valor escrito bate com o medido? Só o que está depois de ≈ pode estar arredondado. */
const bate = (t, v) => {
  const x = t.split('=').at(-1).trim();
  return x.startsWith('≈')
    ? Math.abs(calcula(x.slice(1)) - v) <= 0.0051
    : Math.abs(valor(t) - v) < 1e-5 * Math.max(1, Math.abs(v));
};
const tem = (h, oque, ...onde) => {
  confere(!/undefined|NaN|null|\[object/.test(h), `texto estragado em ${oque}`, h.slice(0, 200), ...onde);
};
const todos = (id) => new Set(C.CENAS[id].ver.map((v) => v[0]));

function umaCena(id, e) {
  const r = C.CENAS[id].faz(e),
    p = Object.fromEntries(C.CENAS[id].pts.map((k) => [k, n(e[k])])),
    onde = [id, p];
  const jan = G.janelaPara(C.aMostrar(id, e), 520, 440),
    svg = G.plano({ W: 520, H: 440, jan, itens: r.itens });
  tem(svg, 'desenho', ...onde);
  for (const [x, y] of C.aMostrar(id, e))
    confere(Math.abs(x - jan.cx) <= jan.rx && Math.abs(y - jan.cy) <= jan.ry, 'ponto fora do enquadramento', ...onde);
  confere(perto(jan.rx / jan.ry, 520 / 440), 'escalas diferentes nos eixos', ...onde);
  const mesmoP = (a, b) => dd(p[a], p[b]) < 1e-12;
  if (r.vazio) {
    confere((p.A && mesmoP('A', 'B')) || (p.C && mesmoP('C', 'D')), 'sem reta com pontos diferentes', ...onde);
    return;
  }
  r.fatos.forEach(([k, h]) => tem(h, k, ...onde));
  r.contas.forEach(([k, h]) => {
    tem(h, k, ...onde);
    linhas(h, [k, p]);
  });
  const reta = (nome, a, b) => {
    const t = fato(r, nome);
    for (const s of [0, 1, -2.7])
      confere(Math.abs(sobra(t, naReta(a, b, s))) < 1e-6, 'equação da reta não vale nos pontos', t, ...onde);
    const m = t.match(/-?\d+/g).map(Number),
      fora = [a[0] + (b[1] - a[1]), a[1] - (b[0] - a[0])];
    confere(Math.abs(sobra(t, fora)) > 1e-9 && m.every(Number.isInteger), 'equação vale fora da reta', t, ...onde);
  };
  // Toda equação em x e y escrita nas contas vale nos pontos da figura a que ela se refere.
  const valem = (titulo, pts) => {
    const c = r.contas.find((k) => k[0] === titulo);
    if (!c) return;
    const l = texto(c[1])
      .split('\n')
      .map((x) => x.trim())
      .filter((x) => /^[-\dxy()²+{}¦√[\]. ]+=[-\dxy()²+{}¦√[\]. ]+$/.test(x) && x.includes('x') && x.includes('y'));
    for (const q of l)
      for (const P of pts)
        confere(Math.abs(sobra(q, P)) < 1e-5 * Math.max(1, P[0] ** 2 + P[1] ** 2), 'equação errada na conta', titulo, q, ...onde);
    return l.length;
  };
  const inclina = (a, b) => ((Math.atan2(b[1] - a[1], b[0] - a[0]) * 180) / Math.PI + 360) % 180,
    graus = (t) => Number(t.replace('≈ ', '').replace('°', '').replace(',', '.'));
  if (p.A) reta('Equação geral de r', p.A, p.B);
  if (id === 'reta') {
    if (p.A[0] !== p.B[0] && p.A[1] !== p.B[1])
      confere(valem('Equação da reta', [p.A, p.B]) >= 2, 'conta da reta sem equação', ...onde);
    const red = fato(r, 'Equação reduzida'),
      vert = p.A[0] === p.B[0];
    confere(
      vert ? red.includes('não existe') : Math.abs(sobra(red, p.A)) + Math.abs(sobra(red, p.B)) < 1e-6 && red.startsWith('y ='),
      'forma reduzida',
      red,
      ...onde,
    );
    const seg = fato(r, 'Equação segmentária');
    if (seg)
      confere(
        Math.abs(sobra(seg, p.A)) + Math.abs(sobra(seg, p.B)) < 1e-6 && seg.endsWith('= 1'),
        'forma segmentária',
        seg,
        ...onde,
      );
    const par = fato(r, 'Equações paramétricas')
      .split(' e ')
      .map((x) => x.split('=')[1].replace(/t/g, 'x'));
    for (const t of [0, 1, 2.5])
      confere(
        par.every((x, i) => perto(calcula(x, t), naReta(p.A, p.B, t)[i])),
        'paramétricas',
        par,
        ...onde,
      );
    const m = fato(r, 'Coeficiente angular');
    confere(
      vert ? m === 'não existe' : perto(valor(m), (p.B[1] - p.A[1]) / (p.B[0] - p.A[0])),
      'coeficiente angular',
      m,
      ...onde,
    );
    confere(Math.abs(graus(fato(r, 'Inclinação')) - inclina(p.A, p.B)) < 0.051, 'inclinação', fato(r, 'Inclinação'), ...onde);
    confere(bate(fato(r, 'Distância de A até B'), dd(p.A, p.B)), 'distância AB', fato(r, 'Distância de A até B'), ...onde);
    const M = leParTxt(fato(r, 'Ponto médio de AB'));
    confere(perto(dd(M, p.A), dd(M, p.B)) && perto(dd(M, p.A) * 2, dd(p.A, p.B)), 'ponto médio', M, ...onde);
    const t = fato(r, 'Mediatriz de AB');
    for (const s of [1, -2])
      confere(Math.abs(sobra(t, [M[0] - (p.B[1] - p.A[1]) * s, M[1] + (p.B[0] - p.A[0]) * s])) < 1e-6, 'mediatriz', t, ...onde);
  } else if (id === 'ponto') {
    const q = maisPerto(p.P, p.A, p.B);
    confere(
      bate(fato(r, 'Distância de P até r'), q.d),
      'distância de ponto a reta',
      fato(r, 'Distância de P até r'),
      q.d,
      ...onde,
    );
    confere(dd(leParTxt(fato(r, 'Ponto de r mais perto de P')), q.H) < 1e-3, 'pé da perpendicular', ...onde);
    const v = [p.B[0] - p.A[0], p.B[1] - p.A[1]],
      s = fato(r, 'Paralela a r por P'),
      t = fato(r, 'Perpendicular a r por P');
    if (q.d > 1e-5)
      for (const k of [0, 1.5])
        confere(Math.abs(sobra(s, [p.P[0] + v[0] * k, p.P[1] + v[1] * k])) < 1e-6, 'paralela', s, ...onde);
    else confere(s === 'é a própria r', 'paralela com P em r', s, ...onde);
    for (const k of [0, 1.5])
      confere(Math.abs(sobra(t, [p.P[0] - v[1] * k, p.P[1] + v[0] * k])) < 1e-6, 'perpendicular', t, ...onde);
    valem('Paralela por P', [p.P, [p.P[0] + v[0], p.P[1] + v[1]]]);
    valem('Perpendicular por P', [p.P, [p.P[0] - v[1], p.P[1] + v[0]]]);
    const [a, b, c] = [dd(p.A, p.B), dd(p.B, p.P), dd(p.P, p.A)],
      h = (a + b + c) / 2,
      heron = Math.sqrt(Math.max(0, h * (h - a) * (h - b) * (h - c))),
      ar = fato(r, 'Área do triângulo ABP');
    confere(
      q.d < 1e-5 ? ar.includes('alinhados') : Math.abs(calcula(ar) - heron) < 1e-4 * Math.max(1, heron),
      'área',
      ar,
      heron,
      ...onde,
    );
  } else if (id === 'duas') {
    reta('Equação geral de s', p.C, p.D);
    let g = Math.abs(inclina(p.A, p.B) - inclina(p.C, p.D));
    g = Math.min(g, 180 - g);
    const pos = fato(r, 'Posição relativa'),
      par = g < 1e-7,
      longe = maisPerto(p.C, p.A, p.B).d;
    confere(
      pos ===
        (par
          ? longe < 1e-5
            ? 'coincidentes'
            : 'paralelas'
          : Math.abs(g - 90) < 1e-7
            ? 'concorrentes e perpendiculares'
            : 'concorrentes'),
      'posição de duas retas',
      pos,
      g,
      ...onde,
    );
    if (!par) {
      const I = leParTxt(fato(r, 'Ponto comum'));
      confere(
        ['r', 's'].every(
          (k) => Math.abs(sobra(fato(r, `Equação geral de ${k}`), I)) < 1e-5 * Math.max(1, ...I.map(Math.abs)) * 100,
        ),
        'ponto comum',
        I,
        ...onde,
      );
      confere(
        Math.abs(graus(fato(r, 'Ângulo entre elas')) - g) < 0.051,
        'ângulo entre retas',
        fato(r, 'Ângulo entre elas'),
        g,
        ...onde,
      );
    } else if (pos === 'paralelas') confere(bate(fato(r, 'Distância entre elas'), longe), 'distância entre paralelas', ...onde);
  } else {
    const r2 = A.fVal(e.R2),
      raio = Math.sqrt(r2),
      red = fato(r, id === 'circ' ? 'Equação reduzida' : 'Circunferência'),
      roda = (g) => [p.O[0] + raio * Math.cos(g), p.O[1] + raio * Math.sin(g)];
    for (const g of [0.3, 2, 4.4])
      confere(Math.abs(sobra(red, roda(g))) < 1e-6 * Math.max(1, r2), 'equação reduzida da circunferência', red, ...onde);
    confere(bate(fato(r, 'Raio'), raio), 'raio', fato(r, 'Raio'), ...onde);
    if (id === 'circ') {
      for (const c of ['Da forma reduzida à geral', 'Da forma geral ao centro e ao raio'])
        confere(valem(c, [0.3, 2, 4.4].map(roda)) >= 2, 'conta da circunferência sem equação', c, ...onde);
      const ger = fato(r, 'Equação geral');
      for (const g of [0.3, 2, 4.4])
        confere(Math.abs(sobra(ger, roda(g))) < 1e-6 * Math.max(1, r2), 'equação geral da circunferência', ger, ...onde);
      const d = dd(p.P, p.O),
        onde2 = perto(d, raio, 1e-9) ? 'pertence à circunferência' : d < raio ? 'interno' : 'externo';
      confere(fato(r, 'Posição de P') === onde2, 'posição do ponto', fato(r, 'Posição de P'), onde2, ...onde);
      const t = fato(r, 'Tangente em P');
      confere(!!t === (onde2[0] === 'p'), 'tangente fora da hora', ...onde);
      if (t) {
        confere(Math.abs(sobra(t, p.P)) < 1e-6, 'tangente não passa em P', t, ...onde);
        const u = [p.P[1] - p.O[1], p.O[0] - p.P[0]];
        confere(Math.abs(sobra(t, [p.P[0] + u[0], p.P[1] + u[1]])) < 1e-6, 'tangente torta', t, ...onde);
      }
    } else {
      const q = maisPerto(p.O, p.A, p.B);
      confere(bate(fato(r, 'Distância do centro até r'), q.d), 'distância do centro', ...onde);
      const pos = Math.abs(q.d - raio) < 1e-6 ? 'tangente' : q.d < raio ? 'secante' : 'externa';
      confere(
        fato(r, 'Posição relativa') === `r é ${pos}`,
        'posição de reta e circunferência',
        fato(r, 'Posição relativa'),
        pos,
        ...onde,
      );
      const l = r.itens.filter((i) => i.t === 'pt' && 'EFT'.includes(i.nome)).map((i) => [i.P.x, i.P.y]);
      confere(l.length === { secante: 2, tangente: 1, externa: 0 }[pos], 'quantos pontos comuns', ...onde);
      for (const c of l)
        confere(Math.abs(dd(c, p.O) - raio) < 1e-5 && maisPerto(c, p.A, p.B).d < 1e-5, 'ponto comum fora do lugar', c, ...onde);
      const txt = (fato(r, 'Pontos comuns') ?? fato(r, 'Ponto de tangência') ?? '').split('\n').filter(Boolean);
      txt.forEach((t, i) => {
        const P =
          leParTxt(t.split('≈')[0]) ??
          leParTxt(
            t
              .replace('≈', '')
              .replace(';', ', ')
              .replace(/(\d),(\d)/g, '$1.$2'),
          );
        confere(
          P && dd(P, l[i]) < 0.008 && (t.includes('≈') || dd(P, l[i]) < 1e-6),
          'ponto comum escrito errado',
          t,
          l[i],
          ...onde,
        );
      });
      if (pos === 'secante') confere(bate(fato(r, 'Comprimento da corda'), dd(...l)), 'corda', ...onde);
    }
  }
}
for (const [id, c] of Object.entries(C.CENAS)) {
  for (const x of c.exemplos) umaCena(id, { ...x, ver: todos(id) });
  for (let i = 0; i < casos(700); i++) {
    const int = Math.random() < 0.7,
      e = { ver: todos(id) };
    for (const k of c.pts) e[k] = ponto(int);
    if (c.eqs.includes('c'))
      e.R2 =
        Math.random() < 0.4
          ? A.dist2(e.O, e.P ?? e.B)
          : Math.random() < 0.6
            ? A.F(sorte(1, 7) ** 2)
            : A.F(sorte(1, 60), sorte(1, 3));
    if (!e.R2?.n && c.eqs.includes('c')) e.R2 = A.F(4);
    if (id === 'duas' && Math.random() < 0.4) {
      const v = [A.fSub(e.B.x, e.A.x), A.fSub(e.B.y, e.A.y)],
        m = Math.random();
      e.D = m < 0.5 ? A.pt(A.fSoma(e.C.x, v[0]), A.fSoma(e.C.y, v[1])) : A.pt(A.fSub(e.C.x, v[1]), A.fSoma(e.C.y, v[0]));
      if (m < 0.15) {
        e.C = e.B;
        e.D = A.pt(A.fSoma(e.B.x, v[0]), A.fSoma(e.B.y, v[1]));
      }
    }
    if (id === 'ponto' && Math.random() < 0.15) e.P = A.medio(e.A, e.B);
    if (id === 'retacirc' && Math.random() < 0.3) {
      const v = [A.fSub(e.A.y, e.O.y), A.fSub(e.O.x, e.A.x)];
      if (A.dist2(e.A, e.O).n) {
        e.R2 = A.dist2(e.A, e.O);
        e.B = A.pt(A.fSoma(e.A.x, v[0]), A.fSoma(e.A.y, v[1]));
      }
    }
    umaCena(id, e);
  }
}

// ---- leitura do que se digita: a mesma reta ou circunferência escrita de muitos jeitos
const sinal = (v) => (v < 0 ? `- ${-v}` : `+ ${v}`);
for (let i = 0; i < casos(3000); i++) {
  const a = sorte(-9, 9),
    b = sorte(-9, 9),
    c = sorte(-20, 20),
    k = sorte(1, 4);
  if (!a && !b) continue;
  const jeitos = [
    `${a}x ${sinal(b)}y ${sinal(c)} = 0`,
    `${a * k}*x${sinal(b * k)}y = ${-c * k}`,
    `${c} = ${-a}x ${sinal(-b)}y`,
    `${a}(x + 1) ${sinal(b)}y ${sinal(c)} = ${a}`,
    `r: ${a}x/2 ${sinal(b)}y/2 = ${-c}/2`,
    ...(b ? [`y = ${-a}/${Math.abs(b)}x*${Math.sign(b)} ${sinal(-c * Math.sign(b))}/${Math.abs(b)}`] : []),
  ];
  const l = jeitos.map((t) => A.leEquacao(t.replace(/-/g, i % 2 ? '−' : '-')));
  confere(
    l.every((x) => x.tipo === 'reta'),
    'reta não lida',
    jeitos,
    l,
  );
  if (!l.every((x) => x.tipo === 'reta')) continue;
  for (let j = 0; j < 3; j++) {
    const [x, y] = b ? [j, (-c - a * j) / b] : [-c / a, j];
    confere(
      l.every(({ r }) => Math.abs(Number(r.a) * x + Number(r.b) * y + Number(r.c)) < 1e-7) &&
        l.every(({ r }) => r.a === l[0].r.a && r.b === l[0].r.b && r.c === l[0].r.c),
      'reta lida errada',
      jeitos,
      l,
    );
  }
  const [P, S] = A.doisPontos(l[0].r).map(n);
  confere(dd(P, S) > 0.5 && [P, S].every(([x, y]) => Math.abs(a * x + b * y + c) < 1e-6), 'dois pontos da reta', jeitos[0], P, S);
  const longe = Math.max(12, Math.abs(c) / Math.hypot(a, b) + 4);
  confere(
    [...P, ...S].every((x) => Math.abs(x) <= longe),
    'pontos longe demais',
    jeitos[0],
    P,
    S,
  );
  const u = sorte(-8, 8),
    v = sorte(-8, 8),
    q = sorte(1, 80),
    w = [
      `(x ${sinal(-u)})² + (y ${sinal(-v)})^2 = ${q}`,
      `x² + y² ${sinal(-2 * u)}x ${sinal(-2 * v)}y ${sinal(u * u + v * v - q)} = 0`,
      `${k}x^2 + ${k}y^2 ${sinal(-2 * u * k)}x = ${2 * v * k}y ${sinal((q - u * u - v * v) * k)}`,
    ].map(A.leEquacao);
  confere(
    w.every((x) => x.tipo === 'circ' && perto(n(x.C)[0], u) && perto(n(x.C)[1], v) && A.fVal(x.R2) === q),
    'circunferência lida errada',
    u,
    v,
    q,
    w,
  );
}
for (const t of [
  '',
  'x + y',
  'x = = 2',
  '2x + = 3',
  'x² + y² + 1 = 0',
  'x² + 2y² = 4',
  'xy = 2',
  'x³ + y = 1',
  'y = 2^x',
  '(x + 1 = 0',
  'x/0 = y',
  'x/y = 1',
  '3 = 3',
  'x = x',
  'x² + y² = 0',
  'z = 1',
  'x)²=1',
])
  confere(!!A.leEquacao(t).erro, 'aceitou equação que não serve', t);
for (const [t, v] of [
  ['3', 3],
  ['-2', -2],
  ['−1,5', -1.5],
  ['3/4', 0.75],
  ['-7/2', -3.5],
  ['0,125', 0.125],
  ['x', null],
  ['101', null],
  ['1/0', null],
  ['', null],
  ['2..5', null],
]) {
  const f = A.leCoord(t);
  confere(v === null ? f === null : f && A.fVal(f) === v, 'coordenada lida errada', t);
}
for (const [t, v] of [
  ['5', 25],
  ['2,5', 6.25],
  ['√7', 7],
  ['2√3', 12],
  ['raiz(10)', 10],
  ['3/2', 2.25],
  ['0', null],
  ['-3', null],
  ['', null],
  ['101', null],
]) {
  const f = A.leRaio(t);
  confere(v === null ? f === null : f && perto(A.fVal(f), v), 'raio lido errado', t);
}

// ---- as questões, resolvidas pelo enunciado
const pares = (t) => [...t.matchAll(new RegExp(PAR, 'g'))].map((m) => [calcula(m[1]), calcula(m[2])]);
const eqs = (t) => (t.match(/[\dxy()²+\-{}¦ ]*=[\dxy()²+\-{}¦ ]*/g) ?? []).map((e) => e.trim());
/** Coeficientes de uma reta escrita, medidos na própria equação. */
const coefs = (eq) => {
  const c = sobra(eq, [0, 0]);
  return [sobra(eq, [1, 0]) - c, sobra(eq, [0, 1]) - c, c];
};
const pontosDe = (eq) => {
  const [a, b, c] = coefs(eq),
    k = a * a + b * b,
    P = [(-a * c) / k, (-b * c) / k];
  return [P, [P[0] + b, P[1] - a]];
};
/** Centro e raio de uma circunferência escrita: x² − 2ax + a² medido em três pontos. */
const centroDe = (eq) => {
  const f = (x, y) => sobra(eq, [x, y]),
    c = f(0, 0),
    a = -(f(1, 0) - c - 1) / 2,
    b = -(f(0, 1) - c - 1) / 2;
  return { C: [a, b], r: Math.sqrt(a * a + b * b - c) };
};
const passa = (v, pts) => v.r && pts.every(([x, y]) => Math.abs(Number(v.r.a) * x + Number(v.r.b) * y + Number(v.r.c)) < 1e-6);
const circIgual = (v, c, r) => v.C && dd(n(v.C), c) < 1e-6 && perto(A.fVal(v.R2), r * r);
const parV = (it) => [A.sVal(it.v.x), A.sVal(it.v.y)];
const FRASE = {
  paralelas: true,
  perp: false,
  vertical: false,
  geral: true,
  origem: true,
  raio: false,
  centro: false,
  vazia: false,
  tangente: true,
  distcentro: true,
  medio: true,
  dist: false,
  coef: false,
};
const RESOLVE = {
  distancia: (q, t) => {
    const [a, b] = pares(t),
      m = parV(q.itens[1]);
    return perto(A.sVal(q.itens[0].v), dd(a, b)) && perto(m[0] * 2, a[0] + b[0]) && perto(m[1] * 2, a[1] + b[1]);
  },
  equacao: (q, t) => passa(q.itens[0].v, pares(t)) && dd(...pares(t)) > 0,
  paralela: (q, t) => {
    const [P] = pares(t),
      [a, b] = coefs(eqs(t).at(-1)),
      u = t.includes('perpendicular') ? [a, b] : [b, -a];
    return passa(q.itens[0].v, [P, [P[0] + u[0], P[1] + u[1]]]);
  },
  pontoreta: (q, t) => Math.abs(A.sVal(q.itens[0].v) - maisPerto(pares(t)[0], ...pontosDe(eqs(t).at(-1))).d) < 1e-5,
  duas: (q, t) => {
    const [r, s] = eqs(t).map(coefs),
      D = r[0] * s[1] - r[1] * s[0],
      k = r[0] ? s[0] / r[0] : s[1] / r[1];
    return (
      q.itens[0].v ===
      (Math.abs(D) > 1e-9
        ? Math.abs(r[0] * s[0] + r[1] * s[1]) < 1e-9
          ? 'perpendiculares'
          : 'concorrentes, sem formar 90°'
        : perto(s[2], r[2] * k)
          ? 'coincidentes'
          : 'paralelas')
    );
  },
  cruza: (q, t) => eqs(t).length === 2 && eqs(t).every((e) => Math.abs(sobra(e, parV(q.itens[0]))) < 1e-9),
  area: (q, t) => {
    const v = A.sVal(q.itens[0].v),
      det = ([a, b, c]) => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
    if (t.includes('alinhados')) {
      const l = [...t.matchAll(/\(([^,()]+), ([^,()]+)\)/g)].map((m) => [m[1], m[2]].map((x) => calcula(x, 0, 0, v)));
      return l.length === 3 && Math.abs(det(l)) < 1e-9;
    }
    return perto(v * 2, Math.abs(det(pares(t)))) && v > 0;
  },
  circ: (q, t) => {
    const p = pares(t),
      v = q.itens[0].v;
    return t.includes('diâmetro')
      ? circIgual(v, [(p[0][0] + p[1][0]) / 2, (p[0][1] + p[1][1]) / 2], dd(...p) / 2)
      : t.includes('passa')
        ? circIgual(v, p[0], dd(...p))
        : circIgual(v, p[0], calcula(t.match(/raio (.*?)\.\s*$/)[1]));
  },
  centro: (q, t) => {
    const c = centroDe(eqs(t)[0]);
    return dd(parV(q.itens[0]), c.C) < 1e-6 && perto(A.sVal(q.itens[1].v), c.r);
  },
  lugar: (q, t) => {
    const c = centroDe(eqs(t)[0]),
      d = dd(pares(t)[0], c.C);
    return q.itens[0].v === (Math.abs(d - c.r) < 1e-7 ? 'na circunferência' : d < c.r ? 'interno' : 'externo');
  },
  tangente: (q, t) => {
    const c = centroDe(eqs(t)[0]),
      T = pares(t).at(-1),
      v = q.itens[0].v;
    return perto(dd(T, c.C), c.r) && passa(v, [T, [T[0] - (T[1] - c.C[1]), T[1] + (T[0] - c.C[0])]]);
  },
  retacirc: (q, t) => {
    const [e1, e2] = eqs(t),
      c = centroDe(e1),
      d = maisPerto(c.C, ...pontosDe(e2)).d;
    return (
      Math.abs(A.sVal(q.itens[0].v) - d) < 1e-5 &&
      q.itens[1].v === (Math.abs(d - c.r) < 1e-5 ? 'tangente' : d < c.r ? 'secante' : 'externa')
    );
  },
  pontos: (q, t) => {
    const [r, c] = eqs(t),
      [a, b] = q.itens.map(parV);
    return a[0] < b[0] && [a, b].every((p) => Math.abs(sobra(r, p)) < 1e-7 && Math.abs(sobra(c, p)) < 1e-6);
  },
  grafico: (q) => {
    const v = q.itens[0].v,
      pts = q.fig.filter((i) => i.t === 'pt').map((i) => n(i.P)),
      c = q.fig.find((i) => i.t === 'circ');
    return c ? circIgual(v, pts[0], Math.sqrt(A.fVal(c.R2))) : pts.length === 2 && passa(v, pts);
  },
  desenhar: (q, t) => {
    const e = eqs(t)[0];
    if (q.alvo.r) {
      const pts = q.resposta.filter((i) => i.t === 'pt').map((i) => n(i.P));
      return pts.length === 2 && dd(...pts) > 1 && pts.every((p) => Math.abs(sobra(e, p)) < 1e-7) && passa(q.alvo, pts);
    }
    const c = centroDe(e);
    return circIgual(q.alvo, c.C, c.r);
  },
  vf: (q) =>
    new Set(q.itens.map((i) => i.v)).size === 2 &&
    q.itens.length === 4 &&
    q.itens.every((i) => i.v === (FRASE[i.id] ? 'verdadeira' : 'falsa')),
};
confere(
  Object.keys(Q.TIPOS).every((k) => RESOLVE[k]),
  'tipo de questão sem conferência',
  Object.keys(Q.TIPOS).filter((k) => !RESOLVE[k]),
);
confere(
  Q.FRASES.every((f) => f.v === FRASE[f.id]),
  'frase sem par no teste',
);
const escreve = (it) => {
  const t = texto(Q.respostaDe(it)).trim();
  return it.tipo === 'par' ? { x: t.match(PAR)[1], y: t.match(PAR)[2] } : t;
};
const digitado = (s) => s.replace(/\{([^¦]*)¦([^}]*)\}/g, '$1/$2').replace(/√\[(\d+)\]/g, '√$1');
semear('teste');
for (const k of Object.keys(Q.TIPOS)) {
  const vistas = new Set(),
    opcoes = {};
  for (let i = 0; i < casos(600); i++) {
    const q = Q.questao(k),
      t = texto(q.html).trim(),
      tudo = q.html + q.gab;
    vistas.add(t + JSON.stringify(q.fig ?? '', (_, v) => (typeof v === 'bigint' ? String(v) : v)) + q.itens.map((x) => x.rot));
    tem(tudo, k);
    let ok = false,
      erro = '';
    try {
      ok = RESOLVE[k](q, t);
    } catch (e) {
      erro = e.message;
    }
    confere(ok, `resposta errada em ${k}`, t, q.itens.map((x) => texto(Q.respostaDe(x))).join(' | '), eqs(t), erro);
    if (k !== 'vf') linhas(q.gab, [k, t]);
    for (const it of q.itens) {
      const r = escreve(it),
        certa = typeof r === 'string' ? digitado(r) : { x: digitado(r.x), y: digitado(r.y) };
      confere(Q.confereItem(it, it.tipo === 'esc' ? it.v : certa).certo, 'recusou a resposta certa', k, certa, t);
      if (it.tipo === 'num') {
        const v = A.sVal(it.v);
        confere(
          Q.confereItem(it, v.toFixed(2).replace('.', ',')).certo &&
            !Q.confereItem(it, (v + 0.1).toFixed(2)).certo &&
            !Q.confereItem(it, String(-v - 1)).certo,
          'número arredondado ou errado',
          k,
          v,
        );
      }
      if (it.tipo === 'num' && Math.abs(A.sVal(it.v) % 1) > 1e-6)
        confere(!Q.confereItem(it, String(Math.round(A.sVal(it.v)))).certo, 'aceitou arredondar para inteiro', k, A.sVal(it.v));
      if (it.tipo === 'par')
        confere(!Q.confereItem(it, { x: certa.y, y: `${A.sVal(it.v.x) + 1}` }).certo, 'aceitou par errado', k);
      if (it.tipo === 'esc' && k !== 'vf') (opcoes[it.id] ??= new Set(it.op)).delete(it.v);
      if (it.tipo === 'esc')
        confere(it.op.includes(it.v) && it.op.filter((o) => Q.confereItem(it, o).certo).length === 1, 'opções', k);
      if (it.tipo === 'eq') {
        const outra = certa.replace(/= (.*)$/, (_, d) => `= ${d} + 1`),
          dobro = `2(${certa.split('=')[0]}) = 2(${certa.split('=')[1]})`;
        confere(
          !Q.confereItem(it, outra).certo && Q.confereItem(it, dobro).certo && Q.confereItem(it, 'x +').erro,
          'equação equivalente ou errada',
          certa,
        );
      }
    }
    if (q.alvo) {
      const a = q.alvo;
      confere(
        Q.confereAlvo(a, a) &&
          !Q.confereAlvo(a, a.r ? { r: { ...a.r, c: a.r.c + 1n } } : { C: a.C, R2: A.F(99) }) &&
          !(a.r && Q.confereAlvo(a, { r: null })),
        'desenho conferido errado',
        t,
      );
    }
    const desenho = q.fig ?? q.resposta;
    if (desenho)
      for (const p of desenho.filter((x) => x.t === 'pt'))
        confere(Math.max(...n(p.P).map(Math.abs)) <= 6, 'ponto fora do plano da questão', t);
  }
  confere(
    Object.values(opcoes).every((o) => !o.size),
    'opção que nunca é a certa',
    k,
    Object.values(opcoes).map((o) => [...o]),
  );
  confere(vistas.size >= Math.min(150, casos(600) / 4), 'pouca variedade', k, vistas.size);
}
semear('lista');
const lista = JSON.stringify(Q.listaDe(Object.keys(Q.TIPOS), 20).map((q) => q.html));
semear('lista');
confere(lista === JSON.stringify(Q.listaDe(Object.keys(Q.TIPOS), 20).map((q) => q.html)), 'a mesma semente deu outra lista');
confere(new Set(JSON.parse(lista)).size >= 16, 'lista com questões repetidas');

// ---- o trecho da reta que aparece no plano
for (let i = 0; i < casos(2000); i++) {
  const a = ponto(true),
    b = ponto(true),
    r = A.retaPor(a, b);
  if (!r) continue;
  const jan = { cx: sorte(-5, 5), cy: sorte(-5, 5), rx: sorte(2, 12), ry: sorte(2, 12) },
    t = G.trecho(r, jan),
    dentro = ([x, y], e = 1e-6) => Math.abs(x - jan.cx) <= jan.rx + e && Math.abs(y - jan.cy) <= jan.ry + e;
  let cruza = false;
  for (let s = -30; s <= 30 && !cruza; s += 0.01) cruza = dentro(naReta(n(a), n(b), s), -0.02);
  confere(
    t
      ? t.every(
          (p) =>
            dentro(p) &&
            maisPerto(p, n(a), n(b)).d < 1e-6 &&
            [jan.rx - Math.abs(p[0] - jan.cx), jan.ry - Math.abs(p[1] - jan.cy)].some((x) => Math.abs(x) < 1e-6),
        )
      : !cruza,
    'trecho da reta no quadro',
    r,
    jan,
    t,
  );
}
R.fim(`${mil(feitas)} conferências`);
