/* Gerador de sistemas: monta o sistema a partir do HTML, classifica pelo posto,
   testa a solução em cada equação e confere todas as linhas do gabarito. */
import { U, SEMENTE, casos, relato, mil } from './apoio/ambiente.mjs';
import { T, fn, js, eqs, lado, linear, classifica } from './apoio/ler-sistemas.mjs';
const M = await import(U + 'matematica.js');
const { FAMILIAS, graficoDe } = await import(U + 'sistemas.js');
const N = casos(12),
  R = relato('sistemas');
const reg = (k, q, x = '') => R.falha(k, T(q.html).slice(0, 260) + '  →  ' + T(q.resposta) + (x !== '' ? '  [' + x + ']' : ''));
let tot = 0,
  linhas = 0;
const corta = (h) => h.replace(/<span class="classif">.*$/, '').replace(/<span class="pergunta">.*$/, '');
const V = (h) => fn(h)(0, 0, 0, 0, 0);
const tupla = (h) => {
  const out = [];
  let n = 0,
    a = '';
  for (const ch of h) {
    if (ch === '(') {
      if (n++ === 0) {
        a = '';
        continue;
      }
    }
    if (ch === ')' && --n === 0) {
      out.push(a);
      continue;
    }
    a += ch;
  }
  return out.map((z) => z.split(', '));
};
const num = (s) => [...s.replace(/(\d)\.(\d{3})/g, '$1$2').matchAll(/\d+/g)].map((z) => +z[0]);
// relê o enunciado do problema e testa a resposta escrita por extenso
const texto = [
  [/^Um cinema/, (n, [x, y]) => x + y === n[0] && x * n[1] + y * n[3] === n[5]],
  [/^Um caixa tem \d+ cédulas/, (n, r) => r[0] + r[2] === n[0] && 10 * r[0] + 20 * r[2] === n[3]],
  [/^Hoje, a idade/, (n, [x, y], s) => x === (/dobro/.test(s) ? 2 : 3) * y && x + y + 2 * n[0] === n[1]],
  [/^Um terreno/, (n, [x, y]) => 2 * (x + y) === n[0] && x - y === n[1]],
  [/^Numa prova/, (n, [x, y]) => x + y === n[0] && 4 * x - y === n[3]],
  [/^Na papelaria/, (n, [x, , y]) => n[0] * x + n[1] * y === n[2] && n[4] * x + n[5] * y === n[6]],
  [/^Num sítio/, (n, [x, y]) => x + y === n[0] && 2 * x + 4 * y === n[1]],
  [/^A soma de dois/, (n, [x, y], s) => x + y === n[0] && (/dobro/.test(s) ? 2 : 3) * x - y === n[1] && x > y],
  [
    /^Um número tem/,
    (n, [z]) => {
      const a = Math.floor(z / 10),
        b = z % 10;
      return a + b === n[0] && 10 * b + a - z === n[1];
    },
  ],
  [/^A favor/, (n, [x, y]) => (x + y) * n[1] === n[0] && (x - y) * n[3] === n[2] && x > y],
  [
    /^Uma loja/,
    (n, [x, y]) => n[0] < n[2] && x + y === n[4] && x * n[0] + y * n[2] === n[4] * n[5] && n[5] > n[0] && n[5] < n[2],
  ],
  [/^Uma corrida/, (n, [f, , k]) => f + k * n[0] === n[1] && f + k * n[3] === n[4]],
  [/^Num auditório/, (n, [x, y]) => x === n[0] * y + n[1] && x === n[2] * y - n[3]],
  [
    /^Numa lanchonete/,
    (n, r) => {
      const v = [r[0], r[2], r[4]];
      return [0, 1, 2].every((i) => {
        const k = n.slice(i * 5, i * 5 + 5);
        return k[0] * v[0] + k[1] * v[1] + k[2] * v[2] === k[3];
      });
    },
  ],
  [
    /^Um caixa tem \d+ notas/,
    (n, r) => r[0] + r[2] + r[4] === n[0] && 5 * r[0] + 10 * r[2] + 20 * r[4] === n[4] && r[2] === 2 * r[4],
  ],
  [/^Três caixas/, (n, [x, y, z]) => x + y === n[0] && y + z === n[1] && x + z === n[2]],
  [/^As idades/, (n, [x, y, z]) => x + y + z === n[0] && x - y === n[1] && y - z === n[2]],
];
for (const [fam, f] of Object.entries(FAMILIAS))
  for (const nat of f.nats)
    for (const caso of f.casos ?? ['livre'])
      for (const basico of [true, false])
        for (const metodo of ['adicao', 'substituicao', 'comparacao', 'cramer']) {
          const id = [fam, nat, caso].join('/') + (basico ? '/intro' : '');
          const im = id + '/' + metodo;
          M.semear(im + SEMENTE);
          for (let i = 0; i < N; i++) {
            let q;
            try {
              q = f.gerar(nat, caso, { metodo, grafica: true, basico });
            } catch (e) {
              reg(im + ' EXCEÇÃO ' + e.message, { html: '', resposta: '' });
              break;
            }
            if (!q) continue;
            tot++;
            if (q.fam !== fam) reg('fam', q);
            if (
              /NaN|undefined|null|−−|\+ −|− −|·1(?!\d|·|\/)/.test(
                T((q.html + ' ' + q.passos.map((p) => p.html).join(' # ')).replace(/<svg.*?<\/svg>/g, ''))
                  .replace(/2·1\]|·1·|D(_.)? = .*?#/g, '')
                  .replace(/ − −\d/g, ' − −'),
              ) &&
              metodo !== 'cramer'
            ) {
              const z = T(q.passos.map((p) => p.html).join(' # '));
              if (/NaN|undefined|null|−−|\+ −|[^(]− −/.test(z.replace(/2·1\]/g, '')))
                reg(im + ' TEXTO ESTRANHO', q, z.slice(0, 400));
            }
            const Rs = corta(q.resposta);
            let sols = null;
            const n = /^(s3|s3e|prob3)$/.test(fam) ? 3 : 2;
            try {
              if (/^(s2|s2r|graf|s3|s3e)$/.test(fam)) {
                const L = eqs(q.html).map((e) => linear(lado(e), n));
                if (fam !== 's3e' && L.length !== n) reg(im + ' nº de equações', q);
                const c = classifica(L);
                if (c !== caso) reg(im + ' CLASSE ERRADA', q, c);
                if (T(q.resposta).slice(-3).trim() !== caso.toUpperCase() && !(caso === 'si' && /SI$/.test(T(q.resposta))))
                  reg(im + ' SELO', q);
                if (caso === 'spd') {
                  const v = tupla(Rs)[0].map(V);
                  while (v.length < 3) v.push(0);
                  sols = [v];
                  L.forEach((l) => {
                    if (Math.abs(l.c.reduce((s, k, j) => s + k * v[j], 0) - l.t) > 1e-7) reg(im + ' SOLUÇÃO ERRADA', q);
                  });
                  if (nat === 'inteira' && !v.every((x) => Math.abs(x - Math.round(x)) < 1e-9)) reg(im + ' não inteira', q);
                } else if (caso === 'spi') {
                  if (n === 3) {
                    const pt = tupla(Rs)[0].map((h) => fn(h));
                    for (const t of [-1.3, 0, 2.7])
                      L.forEach((l) => {
                        if (Math.abs(l.c.reduce((s, k, j) => s + k * pt[j](0, 0, 0, t, 0), 0) - l.t) > 1e-7)
                          reg(im + ' FAMÍLIA ERRADA', q);
                      });
                  } else {
                    const e = linear(lado(Rs.split(' | ')[1].replace(/\}$/, '')), 2);
                    if (L.some((l) => classifica([l, e]) !== 'spi')) reg(im + ' CONDIÇÃO ERRADA', q);
                    if (e.c[0] <= 0) reg(im + ' condição começa com menos', q);
                  }
                } else if (!/∅/.test(Rs)) reg(im + ' devia ser vazio', q);
                if (basico) {
                  if (/^(\{ ; )?−/.test(T(q.html))) reg(im + ' intro começa com menos', q);
                }
                if (q.graf) {
                  const g = graficoDe(q.graf);
                  if (/NaN|undefined|Infinity/.test(g)) reg(im + ' SVG', q);
                  const ls = [...g.matchAll(/stroke-linecap/g)].length;
                  if (ls !== 2) reg(im + ' SVG sem as 2 retas', q, ls);
                  if (fam === 'graf') {
                    for (const p of q.passos
                      .filter((p) => /reta passa/.test(p.html))
                      .map((p, i) => [i, tupla(T(p.html)).map((z) => z.map((k) => +k.replace('−', '-')))]))
                      for (const [x, y] of p[1])
                        if (L[p[0]].c[0] * x + L[p[0]].c[1] * y !== L[p[0]].t || p[1][0][0] === p[1][1][0])
                          reg(im + ' PONTO FORA DA RETA', q);
                  }
                }
              } else if (fam === 'nl') {
                const E = eqs(q.html).map(lado);
                sols = tupla(Rs).map((z) => [...z.map(V), 0]);
                for (const s of sols) for (const e of E) if (Math.abs(e(...s, 0, 0)) > 1e-7) reg(im + ' SOLUÇÃO ERRADA', q);
                // procura soluções esquecidas: a equação do 1º grau dá y(x)
                const li = E.findIndex((e) => {
                  const g = (a, b) => e(a, b, 0, 0, 0);
                  return (
                    Math.abs(g(0, 0) - 2 * g(1, 0) + g(2, 0)) < 1e-9 && Math.abs(g(1, 0) + g(0, 1) - g(1, 1) - g(0, 0)) < 1e-9
                  );
                });
                const l = linear(E[li], 2);
                const h = (x) => E[1 - li](x, (l.t - l.c[0] * x) / l.c[1], 0, 0, 0);
                let a = h(-40.005),
                  ac = [];
                for (let x = -39.995; x < 40; x += 0.01) {
                  const b = h(x);
                  if (a * b < 0) ac.push(x);
                  a = b;
                }
                if (ac.length !== sols.length) reg(im + ' Nº DE SOLUÇÕES', q, ac.length);
              } else if (fam === 'param' || fam === 'disc') {
                const E = eqs(q.html).map(lado);
                const cl = (m) => classifica(E.map((e) => linear(e, 2, m)));
                const nome = (z) => ({ SPD: 'spd', SPI: 'spi', SI: 'si' })[z];
                if (fam === 'param') {
                  const x = V(Rs.split(/ = | ≠ /)[1]);
                  if (
                    caso === 'spd'
                      ? !/≠/.test(Rs) || cl(x) === 'spd' || cl(x + 1) !== 'spd' || cl(x - 1) !== 'spd'
                      : /≠/.test(Rs) || cl(x) !== caso
                  )
                    reg(im + ' PARÂMETRO ERRADO', q, cl(x));
                } else {
                  const ram = [...q.resposta.matchAll(/<span class="ramo">(.*?)<span class="classif">(\w+)<\/span><\/span>/g)];
                  const crit = [];
                  for (const [, c, s] of ram.slice(1)) {
                    const x = V(c.split(' = ')[1]);
                    crit.push(x);
                    if (cl(x) !== nome(s)) reg(im + ' DISCUSSÃO ERRADA', q, c + cl(x));
                  }
                  const ne = ram[0][1].split(' e ').map((z) => V(z.split(' ≠ ')[1]));
                  if (JSON.stringify([...ne].sort()) !== JSON.stringify([...crit].sort()) || ram[0][2] !== 'SPD')
                    reg(im + ' RAMO SPD', q);
                  for (let m = -12.5; m <= 30; m += 0.5)
                    if (!crit.includes(m) && cl(m) !== 'spd') reg(im + ' FALTOU VALOR CRÍTICO', q, m);
                }
              } else {
                const d = q.passos.find((p) => /class="sist"/.test(p.html));
                const L = eqs(d.html).map((e) => linear(lado(e), n));
                const v = tupla(Rs)[0].map(V);
                while (v.length < 3) v.push(0);
                sols = [v];
                if (classifica(L) !== 'spd') reg(im + ' não é SPD', q);
                L.forEach((l) => {
                  if (Math.abs(l.c.reduce((s, k, j) => s + k * v[j], 0) - l.t) > 1e-9) reg(im + ' PROBLEMA ERRADO', q);
                });
                const txt = T(q.html);
                const te = texto.find(([re]) => re.test(txt));
                const fim = T(q.resposta.split('class="pergunta">')[1] ?? '');
                if (!te) reg(im + ' sem leitor de texto', q);
                else {
                  if (!te[1](num(txt), num(fim), txt)) reg(im + ' TEXTO NÃO BATE', q, num(txt).join() + ' | ' + num(fim).join());
                }
                if (!v.slice(0, n).every((x) => x > 0 && Number.isInteger(x))) reg(im + ' implausível', q);
              }
            } catch (e) {
              reg(im + ' não li: ' + e.message.slice(0, 80), q);
              continue;
            }
            let ant = null;
            for (const p of q.passos) {
              const h = p.html;
              if (p.tipo === 'nota') {
                const c = h.match(/^Conferindo na (\d)ª equação: (.*)\.$/);
                if (c) {
                  linhas++;
                  const [a, b] = c[2].split(' = ').map(V);
                  if (Math.abs(a - b) > 1e-7) reg(im + ' CONFERÊNCIA FALSA', q, T(h));
                }
                continue;
              }
              if (h === ant) reg(im + ' passo repetido', q, T(h));
              ant = h;
              if (p.final || fam === 'disc' || fam === 'param') continue;
              if (/class="det"/.test(h)) {
                const cel = [...h.matchAll(/<span>(.*?)<\/span>/g)].map((z) => V(z[1]));
                const k = Math.sqrt(cel.length),
                  m = [...Array(k)].map((_, r) => cel.slice(r * k, r * k + k));
                const dt =
                  k === 2
                    ? m[0][0] * m[1][1] - m[0][1] * m[1][0]
                    : m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) -
                      m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) +
                      m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
                const [conta_, val] = h
                  .replace(/<span class="det".*<\/span><\/span> = /, '@')
                  .split('@')[1]
                  .split(' = ');
                linhas++;
                if (V(conta_) !== dt || V(val) !== dt) reg(im + ' DETERMINANTE', q, T(h));
                continue;
              }
              if (!sols || /Δ|±|<sub>/.test(h)) continue;
              const ls = /class="eq"/.test(h)
                ? eqs(h)
                : h.split(/ &nbsp;⇒&nbsp; | &nbsp;&nbsp; e &nbsp;&nbsp; | &nbsp;&nbsp;e&nbsp;&nbsp; | &nbsp;&nbsp; /);
              if (fam === 'nl') {
                if (/⇒/.test(h)) {
                  continue;
                }
                for (const e of ls)
                  for (const s of sols) {
                    linhas++;
                    if (Math.abs(lado(e)(...s, 0, 0)) > 1e-6) reg(im + ' PASSO FALSO', q, T(e));
                  }
                continue;
              }
              for (const e of ls) {
                try {
                  const k = e.split(' = ');
                  for (let z = 1; z < k.length; z++) {
                    linhas++;
                    const s = [...sols[0], 0, 0];
                    if (Math.abs(fn(k[z - 1])(...s) - fn(k[z])(...s)) > 1e-6) reg(im + ' PASSO FALSO', q, T(e));
                  }
                } catch (z) {
                  reg(im + ' não li passo: ' + z.message.slice(0, 70), q, T(e));
                }
              }
            }
          }
        }
R.fim(`${mil(tot)} questões e ${mil(linhas)} linhas de gabarito`);
