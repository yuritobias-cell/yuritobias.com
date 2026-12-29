/* Princípio de Cavalieri: seções, áreas, volumes, fatias, vista de cima, gráfico, frases e endereço.
   Cada sólido é conferido pela sua equação, escrita aqui à mão; as áreas, pelo contorno desenhado. */
import { readFileSync } from 'node:fs';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';

const C = await import(U + 'cavalieri.js');
const R = relato('Princípio de Cavalieri');
let feitas = 0;
const confere = (certo, oque, ...onde) => {
  feitas++;
  if (!certo) R.falha(oque, ...onde);
};
const perto = (a, b, e = 1e-9) => Math.abs(a - b) <= e;
const PI = Math.PI,
  H = 2;
const num = (t) => Number(t.replace(',', '.'));
const texto = (h) => h.replace(/<[^>]+>/g, '');
const lugar = (p) =>
  p.reduce((s, [x, y], i) => {
    const [u, v] = p[(i + 1) % p.length];
    return s + x * v - u * y;
  }, 0) / 2; // área com sinal
const redondo = (k) => (k * Math.sin((2 * PI) / k)) / (2 * PI); // polígono de k lados ÷ círculo

// ---- a tabela: volume em múltiplos de π, área/π na altura z, e a equação de cada ponto do contorno
const TABELA = {
  cilindro: [2, () => 1, (x, y) => perto(x * x + y * y, 1)],
  moedas: [2, () => 1, null],
  prismaReto: [2, () => 1, null],
  prismaObliquo: [2, () => 1, null],
  prismaTorcido: [2, () => 1, null],
  cone: [2 / 3, (z) => (1 - z / 2) ** 2, (x, y, z) => perto(Math.hypot(x, y), 1 - z / 2)],
  piramide: [2 / 3, (z) => (1 - z / 2) ** 2, null],
  esfera: [4 / 3, (z) => 1 - (z - 1) ** 2, (x, y, z) => perto(x * x + y * y + (z - 1) ** 2, 1)],
  anticlepsidra: [4 / 3, (z) => 1 - (z - 1) ** 2, (x, y) => perto(x * x + y * y, 1)],
};
confere(C.H === H && C.R === 1 && perto(C.AB, PI), 'medidas da cena');
const lados = C.CENARIOS.flatMap((c) => ['A', 'B'].map((l) => c[l]));
confere(Object.keys(TABELA).every((k) => lados.includes(k)) && lados.every((k) => TABELA[k]), 'sólido fora da tabela', lados);
const deformas = (chave) => {
  const c = C.CENARIOS.find((x) => x.B === chave && x.deforma);
  return c
    ? [
        c.deforma.min,
        c.deforma.padrao,
        c.deforma.max,
        ...Array.from({ length: casos(4) }, () => c.deforma.min + Math.random() * (c.deforma.max - c.deforma.min)),
      ]
    : [0];
};

for (const [chave, [vol, area, noContorno]] of Object.entries(TABELA)) {
  const s = C.solido(chave);
  for (const d of deformas(chave)) {
    let soma = 0;
    const N = 400,
      base = s.secao(0, d).ext;
    for (let i = 0; i < N; i++) {
      const z = ((i + 0.5) * H) / N,
        q = s.secao(z, d),
        f = s.liso ? redondo(q.ext.length) : 1;
      const a = (Math.abs(lugar(q.ext)) - Math.abs(lugar(q.int))) / f;
      confere(
        perto(a, PI * area(z), 1e-9) && perto(s.area(z, d), PI * area(z), 1e-9),
        'área da seção',
        chave,
        z,
        d,
        a,
        s.area(z, d),
      );
      confere(q.ext.length === base.length && q.int.length === base.length, 'seções com números de pontos diferentes', chave, z);
      if (noContorno)
        confere(
          q.ext.every(([x, y]) => noContorno(x, y, z)),
          'contorno fora do sólido',
          chave,
          z,
        );
      if (chave === 'anticlepsidra')
        confere(
          q.int.every(([x, y]) => perto(Math.hypot(x, y), Math.abs(z - 1))),
          'furo da anticlepsidra',
          z,
        );
      soma += (a * H) / N;
      // a deformação só empurra, inclina, torce ou encolhe a base
      const u = z / H,
        g = (d * PI) / 180;
      const espera = {
        moedas: () => base.map(([x, y]) => [x + q.cx, y + q.cy]),
        prismaObliquo: () => base.map(([x, y]) => [x + z * Math.tan(g), y]),
        prismaTorcido: () =>
          base.map(([x, y]) => [x * Math.cos(g * u) - y * Math.sin(g * u), x * Math.sin(g * u) + y * Math.cos(g * u)]),
        piramide: () => base.map(([x, y]) => [x + (d - x) * u, y - y * u]), // reta da base ao vértice
      }[chave]?.();
      if (espera)
        confere(
          espera.every(([x, y], k) => perto(x, q.ext[k][0]) && perto(y, q.ext[k][1])),
          'deformação',
          chave,
          z,
          d,
        );
    }
    confere(perto(soma, vol * PI, 1e-4) && perto(s.V, vol * PI, 1e-12), 'volume', chave, soma / PI, s.V / PI);
  }
  // o volume escrito
  const m = s.volume.match(/(?:= |: )(\d?)π(?:\/(\d))?$/);
  confere(m && perto((Number(m[1] || 1) / Number(m[2] || 1)) * PI, s.V, 1e-12), 'volume escrito', chave, s.volume);
  confere(!/_/.test(s.volume), 'índice sem formatação', chave, s.volume);
  // as fatias: pelas seções do meio, e pela fórmula do erro de cada família
  let antes = Infinity;
  for (let n = C.FATIAS.min; n <= C.FATIAS.max; n++) {
    let v = 0;
    for (let i = 0; i < n; i++) v += (PI * area(((i + 0.5) * H) / n) * H) / n;
    const erro = { [2 / 3]: -1 / (6 * n * n), [4 / 3]: 2 / (3 * n * n) }[vol] ?? 0,
      dito = C.somaFatias(chave, n);
    confere(perto(dito, v, 1e-9) && perto(dito, PI * (vol + erro), 1e-9), 'soma das fatias', chave, n, dito);
    confere(!erro || Math.abs(dito - s.V) < antes, 'mais fatias teriam de aproximar', chave, n);
    antes = Math.abs(dito - s.V);
  }
  // os anéis da malha
  const an = C.aneis(chave);
  confere(perto(an[0], 0) && perto(an.at(-1), H) && an.every((z, i) => !i || z > an[i - 1]), 'anéis fora de ordem', chave);
  if (chave === 'anticlepsidra')
    confere(
      an.some((z) => perto(z, 1)),
      'falta o anel do vértice dos cones',
    );
  if (s.torcido || chave === 'moedas') confere(an.length > 60, 'poucos anéis na curva', chave);
}
{
  const r = (z) => Math.sqrt(Math.max(0, 1 - (z - 1) ** 2)),
    an = C.aneis('esfera');
  for (let i = 1; i < an.length; i++) {
    const x = (r(an[i]) + r(an[i - 1])) / 2,
      z = (an[i] + an[i - 1]) / 2;
    confere(1 - Math.hypot(x, z - 1) < 0.001, 'esfera achatada', an[i]);
  }
}

// ---- os pares: mesma área em toda altura (ou, no contraexemplo, só no chão)
for (const c of C.CENARIOS) {
  const A = C.solido(c.A),
    B = C.solido(c.B),
    html = [c.resumo, c.porque].join(' ');
  confere(c.iguais === (c.id !== 'contra') && perto(A.V, B.V) === c.iguais, 'volumes do par', c.id);
  confere(!/_/.test(texto(html)) && !/undefined|NaN/.test(html), 'texto do par', c.id);
  if (c.deforma)
    confere(
      c.deforma.padrao >= c.deforma.min && c.deforma.padrao <= c.deforma.max && !/\./.test(c.deforma.fmt(c.deforma.padrao)),
      'deformação',
      c.id,
      c.deforma.fmt(c.deforma.padrao),
    );
  for (const d of c.deforma ? [c.deforma.min, c.deforma.padrao, c.deforma.max] : [0])
    for (const n of [0, 2, 5, 12, 40])
      for (let pct = 0; pct <= 100; pct++) {
        // a altura que vale, refeita com frações inteiras
        let i = 0;
        while (i < n - 1 && 100 * (i + 1) <= pct * n) i++;
        const z = n ? ((2 * i + 1) * H) / (2 * n) : (pct * H) / 100;
        confere(perto(C.alturaDaSecao(pct, n), z, 1e-12), 'altura da seção', pct, n);
        confere(
          C.textoAltura(pct, n) ===
            `z = ${(pct / 50).toFixed(2).replace('.', ',')} · ${n ? `fatia ${i + 1} de ${n}` : `${pct}% da altura`}`,
          'altura escrita',
          pct,
          n,
          C.textoAltura(pct, n),
        );
        const [a, b] = [c.A, c.B].map((k) => TABELA[k][1](z)),
          iguais = perto(a, b, 1e-9),
          v = C.veredito(c, d, pct, n),
          t = texto(v);
        confere(iguais === (c.iguais || (pct === 0 && !n)), 'áreas do par', c.id, pct, n);
        // a conta escrita fecha: o número antes do π, vezes π, dá o número depois
        for (const k of [a, b]) {
          const s = C.textoArea(k * PI),
            m = s.match(/^(≈ )?([\d,]*)π ≈ (\d+,\d\d)$/);
          confere(
            perto(k, 0)
              ? s === '0'
              : m && perto(num(m[2] || '1') * PI, num(m[3]), 0.005001) && perto(num(m[2] || '1'), k, 5.001e-5),
            'área escrita',
            k,
            s,
          );
          confere(perto(k, 0) || Boolean(m[1]) === !perto(num(m[2] || '1'), k, 1e-9), 'sinal ≈ na área', k, s);
          confere(n || !/^≈/.test(s), 'sem fatias, a área é exata', c.id, pct, s);
        }
        if (c.iguais)
          confere(
            /^Áreas iguais/.test(t) && !/diferentes/.test(t) && /deformação/.test(t) === Boolean(c.deforma && d),
            'frase do par',
            c.id,
            d,
            t,
          );
        else if (iguais) confere(/^No chão as duas/.test(t), 'frase no chão', t);
        else {
          const p = (100 * b) / a,
            dito = t.match(/tem (menos de 1|\d+)% da área/);
          confere(
            /^Áreas diferentes/.test(t) &&
              /class="nao"/.test(v) &&
              (perto(p, 0)
                ? /virou um ponto/.test(t)
                : dito && (p < 1 ? dito[1] === 'menos de 1' : perto(Number(dito[1]), p, 0.5001))),
            'frase do contraexemplo',
            pct,
            n,
            t,
            p,
          );
        }
        confere(/meio da fatia/.test(t) === (n > 0 && ['cone', 'esfera', 'contra'].includes(c.id)), 'aviso da fatia', c.id, n, t);
      }
}
confere(C.porcento(0.8) === 40 && C.porcento(-1) === 0 && C.porcento(9) === 100 && C.porcento(0.813) === 41, 'altura arrastada');

// ---- a página
const pag = readFileSync(new URL('src/pages/ferramentas/principio-de-cavalieri.astro', RAIZ), 'utf8'),
  script = pag.slice(pag.indexOf('<script>')),
  html = pag.slice(0, pag.indexOf('<style'));
const caixas = [...html.matchAll(/id="svg[AB]" viewBox="(-[\d.]+) (-[\d.]+) ([\d.]+) ([\d.]+)"/g)].map((m) =>
  m.slice(1).map(Number),
);
confere(
  caixas.length === 2 && caixas.every(([x, y, w, h]) => x === -C.MOLDURA && y === x && perto(w, 2 * C.MOLDURA) && h === w),
  'na página: moldura da vista de cima',
  caixas,
);

// ---- a vista de cima: inteira na moldura (com o traço) e do mesmo lado que no 3D
for (const chave of Object.keys(TABELA))
  for (const d of deformas(chave))
    for (let pct = 0; pct < 100; pct += 3) {
      const z = pct / 50,
        q = C.solido(chave).secao(z, d),
        voltas = C.vistaDeCima(chave, z, d)
          .split('Z')
          .filter(Boolean)
          .map((v) =>
            v
              .slice(1)
              .split(' ')
              .map((p) => p.split(',').map(Number)),
          );
      confere(voltas.length === (chave === 'anticlepsidra' ? 2 : 1), 'contornos da vista de cima', chave, voltas.length);
      confere(
        voltas.flat().every((p) => p.every((v) => Math.abs(v) + 0.0175 < C.MOLDURA)),
        'vista de cima cortada pela moldura',
        chave,
        z,
        d,
      );
      confere(
        voltas[0].every(([x, y], k) => perto(x, q.ext[k][0] - q.cx, 6e-4) && perto(y, q.ext[k][1] - q.cy, 6e-4)),
        'vista de cima espelhada ou deslocada',
        chave,
        z,
        d,
      );
    }
confere(
  /const p3 = \(\[x, y\], z, ox\) => \[x \+ ox, z, y\];/.test(script),
  'na página: o y da seção vem para quem olha, como na vista de cima',
);

// ---- o gráfico: pontos na curva; fatiado, degraus retos cuja área é a soma das fatias
for (const chave of Object.keys(TABELA))
  for (const n of [0, 2, 7, 40]) {
    const p = C.curvaDaArea(chave, 0.5, n);
    confere(perto(p[0][1], 0) && perto(p.at(-1)[1], H), 'curva incompleta', chave, n);
    if (!n) {
      confere(
        p.every(([a, z]) => perto(a, PI * TABELA[chave][1](z))),
        'curva da área',
        chave,
      );
      continue;
    }
    confere(
      p.length === 2 * n && p.every(([a, z], i) => !i || perto(a, p[i - 1][0]) || perto(z, p[i - 1][1])),
      'degraus tortos',
      chave,
      n,
    );
    confere(
      perto(
        p.reduce((v, [a, z], i) => v + (i ? a * (z - p[i - 1][1]) : 0), 0),
        C.somaFatias(chave, n),
      ),
      'área dos degraus',
      chave,
      n,
    );
  }

// ---- arrastar o plano: projeta o ponto antes e depois numa câmera em perspectiva
for (let i = 0; i < casos(3000); i++) {
  const phi = (30 + Math.random() * 80) * (PI / 180),
    distancia = 6 + Math.random() * 10,
    fov = 32,
    px = 300 + Math.random() * 300,
    dz = Math.random() - 0.5;
  // a câmera olha para o ponto; subir dz anda sen(phi) na tela e cos(phi) em direção a ela
  const y = (dz * Math.sin(phi)) / (distancia - dz * Math.cos(phi)),
    dy = (-y / Math.tan((fov / 2) * (PI / 180))) * (px / 2);
  confere(
    perto(C.subida(dy, { px, distancia, fov, phi }), dz, Math.abs(dz) * 0.12 + 1e-9),
    'o plano não segue o ponteiro',
    phi,
    dz,
    C.subida(dy, { px, distancia, fov, phi }),
  );
}
confere(
  Math.abs(C.subida(6, { px: 500, distancia: 11, fov: 32, phi: 0.05 })) < 0.2 &&
    C.subida(-6, { px: 500, distancia: 11, fov: 32, phi: 0 }) > 0,
  'visto de cima, o plano salta',
);

// ---- o endereço vai e volta; valor ruim volta ao inicial; os links de antes continuam valendo
for (const c of C.CENARIOS)
  for (let i = 0; i < casos(200); i++) {
    const e = C.novoEstado(c.id),
      df = c.deforma;
    if (df) e.d[c.id] = Number((Math.round((df.min + Math.random() * (df.max - df.min)) / df.passo) * df.passo).toFixed(2));
    e.corte = i % 101;
    e.fatias = i % 3 > 0;
    if (e.fatias) e.n = 2 + (i % 39);
    confere(
      JSON.stringify(C.daBusca(C.paraBusca(e))) === JSON.stringify(e),
      'endereço reaberto',
      C.paraBusca(e),
      C.daBusca(C.paraBusca(e)),
    );
  }
const le = (x) => {
  const e = C.daBusca(x);
  return [e.id, e.d[e.id] ?? '-', e.fatias ? e.n : 0, e.corte].join(' ');
};
for (const [x, espera] of [
  ['', 'moedas 0.7 18 40'],
  ['?par=nada', 'moedas 0.7 18 40'],
  ['?par=toString', 'moedas 0.7 18 40'],
  ['?par=prismas&d=20&fatias=0', 'prismas 20 0 40'],
  ['?par=esfera&fatias=9', 'esfera - 9 40'],
  ['?par=cone', 'cone 0.6 12 40'],
  ['?par=prismas&d=33.7', 'prismas 34 12 40'],
  ['?par=prismas&d=', 'prismas 30 12 40'],
  ['?par=prismas&d=51&fatias=41&corte=101', 'prismas 30 12 40'],
  ['?par=torcido&d=x&fatias=1&corte=-1', 'torcido 90 12 40'],
  ['?par=cone&d=0.337&fatias=2.6&corte=7.2', 'cone 0.34 3 7'],
  ['?par=moedas&corte=0&d=0', 'moedas 0 18 0'],
])
  confere(le(x) === espera, 'endereço', x, le(x), espera);

// ---- o que a página promete
for (const [, id] of script.matchAll(/\$\('([\w-]+)'\)/g))
  confere(html.includes(`id="${id}"`), 'na página: campo que o script procura', id);
confere(
  /a ¼ da altura a seção do primeiro tem nove\s+vezes/.test(html) && perto(TABELA.cone[1](H / 4) / TABELA.cone[1](H - H / 4), 9),
  'na página: o contraexemplo da recíproca tem a mesma altura',
);
confere(
  /tela\.style\.touchAction = 'pan-y'/.test(script) && /#tela\{[^}]*touch-action:pan-y/.test(pag),
  'na página: o dedo fora do plano rola a página',
);
confere(
  /'touchstart', \(e\) => \{ if \(arrasto && e\.cancelable\) e\.preventDefault\(\); \}, \{ passive: false \}/.test(script),
  'na página: o dedo que pega o plano fica com ele',
);
confere(/\.palco\{position:sticky/.test(pag), 'na página: no celular os sólidos ficam à vista');
confere(/\.cv-root\{[^}]*width:100%/.test(pag), 'na página: largura em telas de 320 px');
confere(/controles\.update\(dt\)/.test(script), 'na página: giro pelo relógio');
confere(
  script.indexOf('passoVarre(agora);') > 0 && script.indexOf('passoVarre(agora);') < script.indexOf('if (!renderer || !caixa'),
  'na página: varrer funciona sem WebGL',
);
confere(
  /id="z" min="0" max="100" step="1"/.test(html) && /id="tela"[^>]*tabindex="0"/.test(html),
  'na página: corte e giro pelo teclado',
);

R.fim(`${mil(feitas)} conferências, ${Object.keys(TABELA).length} sólidos, ${C.CENARIOS.length} pares`);
