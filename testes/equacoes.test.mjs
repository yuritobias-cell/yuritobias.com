/* Gerador de equações: relê o enunciado e cada passo do gabarito como expressão,
   testa as raízes, procura raiz esquecida e confere o conjunto das inequações. */
import { U, SEMENTE, casos, relato, mil } from './apoio/ambiente.mjs';
const M = await import(U + 'matematica.js');
const { FAMILIAS } = await import(U + 'equacoes.js');
const N = casos(60),
  R = relato('equações');
const LG = {
  LGa: (x) => Math.log(x) / Math.log(2),
  LGb: (x) => Math.log(x) / Math.log(3),
  LGc: (x) => Math.log(x) / Math.log(5),
  LGd: (x) => Math.log10(x),
};
function js(h, v = 'x') {
  h = h
    .replace(/&nbsp;/g, ' ')
    .replace(/−/g, '-')
    .replace(/·/g, '*')
    .replace(/²/g, '<sup>2</sup>');
  h = h
    .replace(/log(?:<sub>(\d+)<\/sub>)?/g, (_, b) => ({ 2: 'LGa', 3: 'LGb', 5: 'LGc' })[b] ?? 'LGd')
    .replace(/(LG[abcd]) <i>\w<\/i>/g, '$1(X)');
  h = h.replace(new RegExp(`<i>${v}</i>`, 'g'), 'X');
  let a;
  do {
    a = h;
    h = h.replace(/<span class="rad">√<span class="rad-b">((?:(?!<span).)*?)<\/span><\/span>/g, '(Math.sqrt($1))');
    h = h.replace(
      /<span class="fr"><span class="fr-n">((?:(?!<span).)*?)<\/span><span class="fr-d">((?:(?!<span).)*?)<\/span><\/span>/g,
      '(($1)/($2))',
    );
    h = h.replace(/(X|\d+)<sup>((?:(?!<sup>).)*?)<\/sup>/g, '(Math.pow($1,($2)))');
  } while (h !== a);
  h = h
    .replace(/\|([^|]+)\|/g, '(Math.abs($1))')
    .replace(/\s+/g, '')
    .replace(/(\d|\)|X)(?=X|\(|Math|LG)/g, '$1*');
  if (/[<>|√]|<i/.test(h)) throw new Error('sobrou ' + h);
  return h;
}
const memo = new Map();
const fn = (e) => {
  let f = memo.get(e);
  if (!f) {
    f = Function('X', 'LGa', 'LGb', 'LGc', 'LGd', `return ${e}`);
    if (memo.size > 5000) memo.clear();
    memo.set(e, f);
  }
  return (x) => f(x, LG.LGa, LG.LGb, LG.LGc, LG.LGd);
};
const RL = [
  [' ≤ ', 'le'],
  [' ≥ ', 'ge'],
  [' = ', 'eq'],
  [' &lt; ', 'lt'],
  [' &gt; ', 'gt'],
];
const parte = (h) => {
  const ac = RL.flatMap(([s, r]) => {
    const i = h.indexOf(s);
    return i < 0 ? [] : [[i, s, r]];
  }).sort((a, b) => a[0] - b[0]);
  if (ac.length !== 1 || h.indexOf(ac[0][1], ac[0][0] + 1) >= 0) return null;
  return [h.slice(0, ac[0][0]), ac[0][2], h.slice(ac[0][0] + ac[0][1].length)];
};
const ok = {
  eq: (a, t) => Math.abs(a) <= t,
  lt: (a, t) => a < -t,
  gt: (a, t) => a > t,
  le: (a, t) => a <= t,
  ge: (a, t) => a >= -t,
};
const dentro = (sol, x) =>
  sol.some((I) => {
    const a = I.ini === null ? -Infinity : M.numVal(I.ini),
      b = I.fim === null ? Infinity : M.numVal(I.fim);
    return (x > a + 1e-9 || (Math.abs(x - a) < 1e-9 && I.iniFec)) && (x < b - 1e-9 || (Math.abs(x - b) < 1e-9 && I.fimFec));
  });
const T = (h) =>
  h
    .replace(/<span class="fr"><span class="fr-n">/g, '[')
    .replace(/<\/span><span class="fr-d">/g, ' / ')
    .replace(/<\/span><\/span>/g, ']')
    .replace(/<sup>(.*?)<\/sup>/g, '^{$1}')
    .replace(/<sub>(.*?)<\/sub>/g, '_$1')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
const reg = (m, q, x = '') => R.falha(m, T(q.html) + '  →  ' + T(q.resposta) + (x ? '   [' + x + ']' : ''));
let tot = 0,
  passosLidos = 0;
for (const [fam, f] of Object.entries(FAMILIAS)) {
  for (const nat of f.nats)
    for (const basico of [true, false])
      for (const pos of [false, true])
        for (const dupla of [false, true]) {
          if (dupla && !/2|2i/.test(fam)) continue;
          M.semear([fam, nat, basico, pos, dupla].join() + SEMENTE);
          const id = `${fam}/${nat}${basico ? '/intro' : ''}`;
          for (let i = 0; i < N; i++) {
            let q;
            const v = M.escolhe(['x', 'y', 't', 'm']);
            try {
              q = f.gerar(nat, { basico, soPositivas: pos, raizDupla: dupla, varDe: () => v });
            } catch (e) {
              reg(id + ' EXCEÇÃO ' + e.message, { html: '', resposta: '' });
              continue;
            }
            if (!q) continue;
            tot++;
            if (q.fam !== fam) reg(id + ' fam errada', q);
            if (/NaN|undefined|null|--|−−|\+ −|− −|\b-\d/.test(T(q.html + q.resposta + q.passos.map((p) => p.html).join('#'))))
              reg(id + ' texto estranho', q, T(q.passos.map((p) => p.html).join(' # ')).slice(0, 300));
            const [e, r, d] = parte(q.html);
            let g;
            try {
              const E = fn(js(e, v)),
                D = fn(js(d, v));
              g = (x) => E(x) - D(x);
              g(1);
            } catch (z) {
              reg(id + ' não li ' + z.message, q);
              continue;
            }
            const tol = (x) => 1e-7 * (1 + Math.abs(fn(js(d, v))(x)) + x * x);
            if (r === 'eq') {
              const m = q.resposta.match(/^S = \{(.*)\}$/);
              const rs = q.resposta === 'S = ∅' ? [] : m[1].split(', ').map((t) => fn(js(t, v))(0));
              if (rs.some((x, k) => k && x <= rs[k - 1])) reg(id + ' raízes fora de ordem', q);
              for (const x of rs) if (!(Math.abs(g(x)) <= tol(x))) reg(id + ' RAIZ ERRADA', q, String(g(x)));
              if (nat === 'vazio' && rs.length) reg(id + ' devia ser vazio', q);
              if (nat !== 'vazio' && !rs.length) reg(id + ' ficou vazio', q);
              if (nat === 'inteira' && rs.some((x) => Math.abs(x - Math.round(x)) > 1e-9)) reg(id + ' raiz não inteira', q);
              // procura raiz esquecida: troca de sinal e toque no zero
              const achou = [];
              let a = null;
              const h = 0.0137;
              for (let x = -45.003; x < 45; x += h) {
                const y = g(x);
                if (Number.isFinite(y) && a !== null && Number.isFinite(a) && a * y < 0) {
                  let lo = x - h,
                    hi = x,
                    fl = a;
                  for (let k = 0; k < 60; k++) {
                    const mi = (lo + hi) / 2,
                      fm = g(mi);
                    if (fl * fm <= 0) hi = mi;
                    else {
                      lo = mi;
                      fl = fm;
                    }
                  }
                  if (Math.abs(g((lo + hi) / 2)) < 1e-3) achou.push((lo + hi) / 2);
                }
                a = y;
              }
              for (const z of achou) if (!rs.some((x) => Math.abs(x - z) < 1e-5)) reg(id + ' RAIZ ESQUECIDA', q, z.toFixed(4));
            } else {
              const { sol, marcas } = q.reta;
              for (let x = -40 + Math.SQRT2 / 100; x <= 40; x += Math.PI / 8.3) {
                const y = g(x);
                if (Number.isFinite(y) && ok[r](y, 1e-9) !== dentro(sol, x)) {
                  reg(id + ' CONJUNTO ERRADO', q, 'x=' + x);
                  break;
                }
              }
              for (const k of marcas) {
                const x = M.numVal(k),
                  y = g(x);
                const esp = Number.isFinite(y) && Math.abs(y) < 1e7 ? ok[r](y, tol(x)) : false;
                if (esp !== dentro(sol, x)) reg(id + ' EXTREMO ERRADO', q);
              }
            }
            // cada linha de conta do gabarito precisa ser verdadeira nas raízes (equações) — inclusive "ou", "→" e linhas na incógnita auxiliar
            let ant = null;
            for (const p of q.passos) {
              if (p.tipo !== 'mat') {
                continue;
              }
              if (p.html === ant) reg(id + ' passo repetido', q, T(p.html));
              ant = p.html;
              if (p.final) continue;
              if (r === 'eq' && !/±|<sub>[12]<\/sub> =|Δ|→/.test(p.html)) {
                const alts = p.html.split(' &nbsp;ou&nbsp; ').map(parte);
                if (alts.some((z) => !z)) continue;
                try {
                  const fs = alts.map(([a, , b]) => {
                    const A = fn(js(a, v)),
                      B = fn(js(b, v));
                    return (x) => A(x) - B(x);
                  });
                  passosLidos++;
                  const rs =
                    q.resposta === 'S = ∅'
                      ? []
                      : q.resposta
                          .slice(5, -1)
                          .split(', ')
                          .map((t) => fn(js(t, v))(0));
                  for (const x of rs)
                    if (!fs.some((F) => Math.abs(F(x)) <= 1e-6 * (1 + x * x * 30)))
                      reg(id + ' PASSO FALSO NA RAIZ', q, T(p.html));
                } catch (z) {}
              }
              if ((fam === 'inmod' || fam === 'in1') && !/Δ/.test(p.html)) {
                // cada linha da inequação tem de ter o mesmo conjunto solução
                const conds = p.html.split(' &nbsp;ou&nbsp; ').map((c) => {
                  const pts = c.split(/ (≤|≥|&lt;|&gt;) /);
                  const es = pts.filter((_, k) => k % 2 === 0).map((z) => fn(js(z, v))),
                    rs = pts.filter((_, k) => k % 2).map((z) => ({ '≤': 'le', '≥': 'ge', '&lt;': 'lt', '&gt;': 'gt' })[z]);
                  return (x) => rs.every((R, k) => ok[R](es[k](x) - es[k + 1](x), 1e-9));
                });
                passosLidos++;
                for (let x = -30 + Math.SQRT2 / 100; x <= 30; x += Math.PI / 5)
                  if (conds.some((c) => c(x)) !== dentro(q.reta.sol, x)) {
                    reg(id + ' PASSO COM OUTRO CONJUNTO', q, T(p.html));
                    break;
                  }
              }
            }
            const nua = T(q.html);
            if (/^−?\w [=<>≤≥] /.test(nua) && !/\w [=<>≤≥] .*[a-z]/.test(nua)) reg(id + ' já resolvida', q);
            if (/^0 /.test(nua)) reg(id + ' lado esquerdo 0', q);
            if (basico) {
              if (/^−/.test(nua)) reg(id + ' intro começa com menos', q);
            }
          }
        }
}
R.fim(`${mil(tot)} questões e ${mil(passosLidos)} linhas de gabarito`);
