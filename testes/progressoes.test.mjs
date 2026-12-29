/* Gerador de progressões: refaz cada questão termo a termo — inclusive os problemas,
   relidos do enunciado — e confere as igualdades do gabarito comentado. */
import { U, SEMENTE, casos, relato, mil } from './apoio/ambiente.mjs';
import { semNw, T, ev, perto, progressao, linhaOk } from './apoio/ler-progressoes.mjs';
const M = await import(U + 'matematica.js');
const { FAMILIAS } = await import(U + 'progressoes.js');
const N = casos(120),
  Rel = relato('progressões');
const reg = (k, q, x = '') => Rel.falha(k, T(q.html).slice(0, 260) + ' → ' + T(q.resposta) + ' [' + x + ']');
let tot = 0,
  lin = 0;
const seq = (h) => {
  const i = h.indexOf('<span class="seq">');
  if (i < 0) return null;
  let j = i + 18,
    n = 1;
  const k = j;
  while (n) {
    const a = h.indexOf('<span', j),
      b = h.indexOf('</span>', j);
    if (a >= 0 && a < b) {
      n++;
      j = a + 5;
    } else {
      n--;
      j = b + 7;
    }
  }
  return h
    .slice(k + 1, j - 8)
    .split(', ')
    .filter((t) => t !== '…');
};
const nums = (t) =>
  [...t.matchAll(/\[(\d+)\/(\d+)\]|\d{1,3}(?:\.\d{3})+(?:,\d+)?|\d+(?:,\d+)?/g)].map((m) =>
    m[1] ? m[1] / m[2] : +m[0].replace(/\./g, '').replace(',', '.'),
  );
const soma = (n, f) => {
  let s = 0;
  for (let i = 1; i <= n; i++) s += f(i);
  return s;
};
const PROB = [
  [/^Um capital .* juros simples/, (n, t) => n[0] * (1 + (n[1] / 100) * n[2])],
  [/^Um capital .* juros compostos/, (n) => n[0] * (1 + n[1] / 100) ** n[2]],
  [/^Latas/, (n, t) => (/há na pilha/.test(t) ? soma(n[2], (i) => n[0] - (i - 1) * n[1]) : n[0] - (n[2] - 1) * n[1])],
  [/^Uma fábrica/, (n, t) => (/ano todo/.test(t) ? soma(12, (i) => n[0] + (i - 1) * n[1]) : n[0] + 11 * n[1])],
  [/^Uma pessoa depositou/, (n) => soma(n[2], (i) => n[0] + (i - 1) * n[1])],
  [/^Uma cultura/, (n, t) => n[0] * (/triplica/.test(t) ? 3 : 2) ** n[1]],
  [
    /^Uma corrente/,
    (n, t) => {
      const q = /triplo/.test(t) ? 3 : 2;
      return /ao fim de/.test(t) ? soma(n[1], (i) => n[0] * q ** (i - 1)) : n[0] * q ** (n[1] - 1);
    },
  ],
  [/^Um equipamento/, (n) => n[0] * (1 - n[1] / 100) ** n[2]],
  [
    /^Uma bola/,
    (n) => {
      let h = n[0],
        s = 0;
      for (let i = 0; i < 4000; i++) {
        h *= n[1];
        s += h;
      }
      return s;
    },
  ],
  [
    /^Com palitos/,
    (n, t) => {
      const lados = { triângulos: 3, quadrados: 4, hexágonos: 6 }[t.match(/fileira de (\S+)/)[1]];
      if (n[0] !== lados || n[1] !== lados - 1) return NaN;
      return /dá para montar/.test(t) ? (n[2] - 1) / (lados - 1) : lados + (n[2] - 1) * (lados - 1);
    },
  ],
  [/^Um auditório/, (n) => soma(n[0], (i) => n[1] + (i - 1) * n[2])],
  [
    /^No primeiro dia de um treino/,
    (n, t) => (/ao todo/.test(t) ? soma(n[2], (i) => n[0] + (i - 1) * n[1]) : (n[2] - n[0]) / n[1] + 1),
  ],
  [/^Uma dívida/, (n, t) => (/ao todo/.test(t) ? soma(n[0], (i) => n[1] - (i - 1) * n[2]) : n[1] - (n[0] - 1) * n[2])],
  [/^Numa perfuração/, (n) => (n[2] === 100 ? n[0] + (n[1] * n[3]) / 100 : NaN)],
  [
    /^Uma leitora/,
    (n) => {
      let s = 0,
        d = 0;
      while (s < n[2]) {
        s += n[0] + d * n[1];
        d++;
      }
      return s === n[2] ? d : NaN;
    },
  ],
  [/^Uma folha de papel/, (n) => n[0] * 2 ** n[1]],
  [/^Numa fileira de caixas/, (n, t) => soma(n[1], (i) => n[0] * (/triplo/.test(t) ? 3 : 2) ** (i - 1))],
  [/^Subindo/, (n) => soma(n[3], (i) => 2 ** i)],
  [
    /^A quantidade de um remédio/,
    (n, t) => (/em quantas horas/.test(t) ? n[0] * Math.log2(n[1] / n[2]) : n[1] / 2 ** (n[2] / n[0])),
  ],
  [/^Num quadrado/, (n) => 2 * n[0] ** 2],
  [/^Num triângulo/, (n) => 6 * n[0]],
  [/^Uma cidade/, (n, t) => n[0] * (1 + ((/cresce/.test(t) ? 1 : -1) * n[1]) / 100) ** n[2]],
];
for (const [fam, f] of Object.entries(FAMILIAS))
  for (const razao of f.razoes ?? ['livre'])
    for (const basico of [false, true]) {
      const id = fam + '/' + razao + (basico ? '/intro' : '');
      M.semear('v' + id + SEMENTE);
      const pa = f.prog === 'pa';
      for (let i = 0; i < N; i++) {
        let q;
        try {
          q = f.gerar(f.prog, razao, { formula: true, basico });
        } catch (e) {
          reg(id + ' EXCEÇÃO ' + e.message, { html: '', resposta: '' });
          break;
        }
        if (!q) continue;
        q.html = semNw(q.html);
        q.resposta = semNw(q.resposta);
        q.passos.forEach((p) => (p.html = semNw(p.html)));
        tot++;
        const h = q.html,
          t = T(h),
          R = q.resposta;
        let env = null,
          m;
        const ruim = (x) => reg(id + ' RESPOSTA ERRADA', q, x);
        try {
          const s = seq(h);
          const razaoSeq = (v) => {
            const k = pa ? v[1] - v[0] : v[1] / v[0];
            for (let j = 1; j < v.length; j++)
              if (!perto(pa ? v[j] - v[j - 1] : v[j] / v[j - 1], k)) throw new Error('sequência não é ' + f.prog);
            return k;
          };
          const tipoOk = (k) =>
            razao === 'livre' ||
            (razao === 'inteira' ? perto(k, Math.round(k)) : razao === 'fracionaria' ? !perto(k, Math.round(k)) : k < 0);
          if (f.tipo === 'termo' || f.tipo === 'soma') {
            let a1, k;
            const dois = h.match(
              /^Numa P[AG]( de razão positiva)?, <i>a<\/i><sub>(\d+)<\/sub> = (.*?) e <i>a<\/i><sub>(\d+)<\/sub> = (.*)\. Determine/,
            );
            if (dois) {
              const [p, x, z, y] = [+dois[2], ev(dois[3]), +dois[4], ev(dois[5])],
                d = z - p;
              k = pa ? (y - x) / d : Math.sign(y / x) * Math.abs(y / x) ** (1 / d);
              a1 = pa ? x - (p - 1) * k : x / k ** (p - 1);
              if (!pa && d % 2 === 0 && !dois[1]) reg(id + ' AMBÍGUA', q);
              if (dois[1] && d % 2) reg(id + ' "razão positiva" à toa', q);
              const [r1, r2] = R.split(' e ').map((z) => ev(z.split(' = ')[1]));
              if (!perto(r1, k) || !perto(r2, a1)) ruim([k, a1]);
              k = r1;
              a1 = r2;
            } else if (s) {
              const v = s.map((z) => ev(z));
              a1 = v[0];
              k = razaoSeq(v.slice(0, 3));
            } else {
              m = h.match(/<i>a<\/i><sub>1<\/sub> = (.*?) e <i>[rq]<\/i> = (.*?), (?:calcule|que)/);
              a1 = ev(m[1]);
              k = ev(m[2]);
            }
            env = progressao(f.prog, a1, k);
            if (!tipoOk(k)) reg(id + ' razão fora do tipo', q, k);
            const val = () => ev(R.split(' = ')[1]);
            if (dois);
            else if ((m = t.match(/calcule a_(\d+)\./))) {
              if (!perto(val(), env.A(+m[1]))) ruim();
            } else if (/que posição/.test(t)) {
              env.n = +R.match(/= (\d+)/)[1];
              if (!perto(env.A(env.n), ev(h.match(/ocupa o termo (.*)\?/)[1]))) ruim();
            } else if (/infinitos/.test(t)) {
              if (!(Math.abs(k) < 1) || !perto(val(), a1 / (1 - k))) ruim();
            } else if ((m = t.match(/soma dos (\d+) primeiros/))) {
              if (!perto(val(), env.S(+m[1]))) ruim();
            } else if (/soma de todos/.test(t)) {
              env.n = Math.round((ev(s[3]) - a1) / k + 1);
              if (!perto(env.A(env.n), ev(s[3])) || !perto(val(), env.S(env.n)) || T(R).match(/S_(\d+)/)[1] != env.n) ruim();
            } else reg(id + ' enunciado?', q);
          } else if (f.tipo === 'lei') {
            if (s) {
              const v = s.map((z) => ev(z)),
                k = razaoSeq(v);
              env = progressao(f.prog, v[0], k);
              if (!tipoOk(k)) reg(id + ' razão fora do tipo', q, k);
              for (let n = 1; n < 7; n++) if (!perto(ev(R.split(' = ')[1], { n }), env.A(n))) ruim(n);
              env.n = 5;
            } else if (/^O termo geral/.test(t)) {
              const lei = h.match(/<i>a<\/i><sub>n<\/sub> = (.*?)\. Determine/)[1];
              const v = [1, 2, 3, 4].map((n) => ev(lei, { n })),
                k = razaoSeq(v);
              env = progressao(f.prog, v[0], k);
              if (!tipoOk(k)) reg(id + ' razão fora do tipo', q, k);
              const z = R.split(/, | e /).map((z) => ev(z.split(' = ')[1]));
              const n = +t.match(/a_(\d+)\.$/)[1];
              if (!perto(z[0], v[0]) || !perto(z[1], k) || !perto(z[2], ev(lei, { n }))) ruim();
            } else {
              const lei = h.match(/S<sub>n<\/sub> = (.*?)\. Determine/)[1];
              const S = (n) => ev(lei, { n });
              const v = [1, 2, 3, 4].map((n) => S(n) - (n > 1 ? S(n - 1) : 0)),
                k = razaoSeq(v);
              env = progressao('pa', v[0], k);
              const z = R.split(' e ').map((z) => ev(z.split(' = ')[1]));
              if (!perto(z[0], v[0]) || !perto(z[1], k)) ruim();
            }
          } else if (f.tipo === 'rec') {
            const v = s.map((z) => ev(z));
            const d = [1, 2, 3].map((j) => v[j] - v[j - 1]),
              c = [1, 2, 3].map((j) => v[j] / v[j - 1]);
            const PA = d.every((z) => perto(z, d[0])),
              PG = c.every((z) => perto(z, c[0]));
            const tr = T(R);
            const cl = (a, b) => (a < b ? 'crescente' : 'decrescente');
            if (PA && PG) {
              if (!/^PA de r = 0, constante/.test(tr)) ruim();
            } else if (PA) {
              if (!tr.startsWith('PA ' + cl(v[0], v[1]) + ', r = ') || !perto(ev(R.split(' = ')[1]), d[0])) ruim();
            } else if (PG) {
              if (
                !tr.startsWith('PG ' + (c[0] < 0 ? 'alternada' : cl(v[0], v[1])) + ', q = ') ||
                !perto(ev(R.split(' = ')[1]), c[0])
              )
                ruim();
            } else if (tr !== 'Nenhuma das duas') ruim();
            env = {};
          } else if (f.tipo === 'interp') {
            m = h.match(/^Interpole (\d+) meios (aritméticos|geométricos)( positivos)? entre (.*?) e (.*)\.$/);
            const v = [ev(m[4]), ...R.split(/, | e /).map((z) => ev(z)), ev(m[5])];
            if (v.length !== +m[1] + 2 || (m[2] === 'aritméticos') !== pa) ruim();
            const k = razaoSeq(v);
            env = progressao(f.prog, v[0], k);
            if (!tipoOk(k)) reg(id + ' razão fora do tipo', q, k);
            if (!pa && +m[1] % 2 && (!m[3] || v.some((z) => z < 0))) reg(id + ' AMBÍGUA', q);
            if (m[3] && +m[1] % 2 === 0) reg(id + ' positivos à toa', q);
          } else if (f.tipo === 'quantos') {
            const v = s.map((z) => ev(z)),
              k = razaoSeq(v);
            env = progressao(f.prog, v[0], k);
            const S = ev(h.match(/para obter (.*)\?/)[1]);
            const ok = [];
            let ac = 0;
            for (let n = 1; n <= 300; n++) {
              ac += env.A(n);
              if (perto(ac, S) && (Math.abs(k) >= 1 || pa || n < 30)) ok.push(n);
              if (!Number.isFinite(ac) || Math.abs(ac) > 1e13) break;
            }
            env.n = parseInt(R);
            if (ok.length !== 1 || ok[0] !== env.n) ruim(ok);
            if (!tipoOk(k)) reg(id + ' razão fora do tipo', q, k);
          } else if (f.tipo === 'mult') {
            m = t.match(/múltiplos de (\d+) (?:existem )?entre (\d+) e (\d+)/);
            const [k, a, b] = m.slice(1).map(Number);
            const v = [];
            for (let z = a; z <= b; z++) if (z % k === 0) v.push(z);
            if (a % k === 0 || b % k === 0) reg(id + ' limite é múltiplo', q);
            if (
              /^Quantos/.test(t)
                ? parseInt(R) !== v.length
                : !perto(
                    ev(R.split(' = ')[1]),
                    v.reduce((x, y) => x + y, 0),
                  )
            )
              ruim(v.length);
            env = progressao('pa', v[0], k);
            env.n = v.length;
          } else if (f.tipo === 'x') {
            const x = ev(R.split(' = ')[1]);
            const F = (z) => {
              const [a, b, c] = s.map((e) => ev(e, { x: z }));
              return pa ? 2 * b - a - c : b * b - a * c;
            };
            const v = s.map((e) => ev(e, { x }));
            const k = razaoSeq(v);
            if (!perto(F(x), 0)) ruim(v);
            if (!perto(F(0) - 2 * F(1) + F(2), 0) || perto(F(1), F(0))) reg(id + ' solução não é única', q);
            if (!tipoOk(k)) reg(id + ' razão fora do tipo', q, k);
            if (v.some((z) => z === 0) && !pa) reg(id + ' termo zero', q);
            env = { x };
          } else if (f.tipo === 'tres') {
            const v = R.split(/, | e /).map((z) => ev(z)),
              k = razaoSeq(v);
            const S = ev(h.match(/soma(?: deles)? é (.*?)(?: e o produto|\. Quais)/)[1]),
              P = ev(h.match(/produto(?: deles)? é (.*?)(?: e a soma|\. Quais)/)[1]);
            if (!perto(v[0] + v[1] + v[2], S) || !perto(v[0] * v[1] * v[2], P) || !(v[0] < v[1] && v[1] < v[2])) ruim();
            env = { x: v[1], r: k, q: k };
          } else if (f.tipo === 'diz') {
            const d = t.match(/de (\d+),(\d+)…/);
            let achou = null;
            for (let a = 0; a < 3 && !achou; a++)
              for (const p of [1, 2])
                if (d[2].length === a + 3 * p && d[2].slice(a) === d[2].slice(a, a + p).repeat(3)) {
                  achou = [a, p];
                  break;
                }
            const [a, p] = achou;
            const an = d[2].slice(0, a),
              pe = d[2].slice(a, a + p);
            if (a && an.at(-1) === pe.at(-1)) reg(id + ' antiperíodo mal separado', q);
            const v = +d[1] + (+an || 0) / 10 ** a + +pe / (10 ** a * (10 ** p - 1));
            if (!perto(ev(R.split(' = ')[1]), v)) ruim(v);
            const fr = T(R)
              .replace(/\.(?=\d{3})/g, '')
              .match(/\[(\d+)\/(\d+)\]/);
            if (!fr || M.mdc(+fr[1], +fr[2]) !== 1) reg(id + ' não é fração irredutível', q);
            env = {};
          } else {
            const n = nums(t);
            const e = PROB.find(([re]) => re.test(t));
            if (!e) reg(id + ' molde sem leitor', q);
            else {
              const v = e[1](n, t);
              const w = nums(T(R))[0];
              if (!Number.isFinite(v) || Math.abs(v - w) > Math.max(1e-6 * Math.abs(v), 1e-9) + (/R\$/.test(R) ? 0.005 : 0))
                ruim(v);
              if (w <= 0) reg(id + ' implausível', q);
            }
            env = null;
          }
          // gabarito comentado, linha por linha
          if (q.passos.filter((p) => p.final).length !== 1) reg(id + ' sem linha final única', q);
          let ant = null,
            quad = null;
          for (const p of q.passos) {
            let z = p.html;
            if (p.tipo === 'nota') {
              if (!/^Razão: /.test(z)) continue;
              z = z.replace(/^Razão: |\.$/g, '');
            } else {
              if (z === ant) reg(id + ' linha repetida', q, T(z));
              ant = z;
            }
            if (/class="formula"/.test(z) || (p.final && /[a-z]{3}|<b>/i.test(T(z))) || (f.tipo === 'rec' && p.final)) continue;
            z = z.replace(/ — é o .*/, '').replace(/^(S|M|V|Δ) = /, '');
            if (/ = 0$/.test(z) && /<sup>2/.test(z)) quad = z.replace(/ = 0$/, '');
            if (/±/.test(z)) continue;
            if (/,\d{3,}…|…$/.test(T(z))) {
              const e = z.split(' = ');
              const a = T(e[0]).replace('…', '').replace(',', '.');
              if (!p.final) {
                const b = ev(e[1].replace(/ \+ …$/, ''));
                if (Math.abs(+a - b) > 0.0101) reg(id + ' PASSO FALSO', q, T(z));
                lin++;
              }
              continue;
            }
            if (p.final && (/^(tres|interp)$/.test(f.tipo) || / e <i>/.test(z))) continue;
            const E2 = env ?? { A: () => NaN, S: () => NaN };
            try {
              if (/<sub>[12]<\/sub>/.test(z) && /^<i>[nqx]<\/i><sub>1/.test(z)) {
                for (const r of z.split(/&nbsp;|\s{2,}/).filter((w) => /=/.test(w))) {
                  const v = ev(r.split(' = ')[1]);
                  lin++;
                  const l = quad.match(/<i>(\w)<\/i>/)[1];
                  if (Math.abs(ev(quad, { [l]: v })) > 1e-6) reg(id + ' RAIZ FALSA', q, T(z));
                }
                continue;
              }
              if (/^prob/.test(f.tipo) && !/dias|leitora/.test(t)) {
                z = z.replace(/^(<i>\w<\/i>|[A-Z]|<i>a<\/i><sub>\d+<\/sub>|S<sub>\d+<\/sub>) = /, '');
                const n = nums(T(R))[0];
                const o = linhaOk(z, { n: q._n ?? acha(z) });
                lin += o.n;
                if (!o.ok) reg(id + ' PASSO FALSO', q, T(z) + ' ' + o.v);
              } else if (/^prob/.test(f.tipo)) {
                const w = nums(t);
                const pp = /leitora/.test(t)
                  ? progressao('pa', w[0], w[1])
                  : /treino/.test(t)
                    ? progressao('pa', w[0], w[1])
                    : progressao('pa', NaN, NaN);
                pp.n = /ao todo/.test(t) ? w[2] : nums(T(R))[0];
                const o = linhaOk(z, pp);
                lin += o.n;
                if (!o.ok) reg(id + ' PASSO FALSO', q, T(z) + ' ' + o.v);
              } else {
                const o = linhaOk(z, E2);
                lin += o.n;
                if (!o.ok) reg(id + ' PASSO FALSO', q, T(z) + ' ' + o.v);
              }
            } catch (e) {
              reg(id + ' não li passo', q, T(z) + ' ' + e.message);
            }
          }
        } catch (e) {
          reg(id + ' não li: ' + e.message.slice(0, 70), q);
        }
        const tx = T(h + ' ' + q.passos.map((p) => p.html).join(' # '));
        if (/NaN|undefined|null|−−|\+ −|[^(]− −\d|(^|[^\d.,\/])1<i>|\^1(?!\d)|Infinity/.test(tx))
          reg(id + ' texto estranho', q, tx.slice(0, 500));
        if (/(^|[^\d.,\/\]])1[rnxq](?!\w)/.test(tx)) reg(id + ' coeficiente 1', q, tx.slice(0, 400));
      }
    }
function acha(z) {
  // n que satisfaz a linha (posição de um termo)
  if (!/<i>n<\/i>/.test(z)) return 1;
  for (let n = 1; n < 400; n++)
    try {
      if (linhaOk(z, { n }).ok) return n;
    } catch {}
  return 1;
}
Rel.fim(`${mil(tot)} questões e ${mil(lin)} linhas de gabarito`);
