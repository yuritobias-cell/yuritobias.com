/* Gerador de fatoração: compara as expressões por valor, confere se a resposta não
   fatora mais, as condições de existência, as lacunas e cada linha do gabarito. */
import { U, SEMENTE, casos, relato, mil } from './apoio/ambiente.mjs';
import { T, semTag, ev, PTS, perto, porFatorar, coefs } from './apoio/ler-fatoracao.mjs';
const M = await import(U + 'matematica.js');
const { FAMILIAS, sorteiaVars } = await import(U + 'fatoracao.js');
const N = casos(60),
  R = relato('fatoração');
let tot = 0,
  lin = 0,
  conf = 0;
const reg = (k, q, x = '') =>
  R.falha(k, T(q.html).slice(0, 230) + ' → ' + T(q.resposta).slice(0, 160) + ' [' + String(x).slice(0, 260) + ']');
const SP = / ?&nbsp;(?:⟹|&nbsp;) ?&nbsp; ?| ?&nbsp;&nbsp; ?| ?&nbsp;⟹&nbsp; ?/;
const mdc = (a, b) => (b ? mdc(b, a % b) : Math.abs(a));
const letras = (h) => [...new Set([...h.matchAll(/<i>(\w)<\/i>/g)].map((m) => m[1]))];
const densDe = (h) => [...h.matchAll(/<span class="fr-d">((?:(?!<span).)*?)<\/span>/g)].map((m) => m[1]);
const numsDe = (h) => [...h.matchAll(/<span class="fr-n">((?:(?!<span).)*?)<\/span>/g)].map((m) => m[1]);
const grau = (h, l) =>
  Math.max(0, ...[...h.matchAll(new RegExp('<i>' + l + '</i>(?:<sup>(\\d)</sup>)?', 'g'))].map((m) => +(m[1] ?? 1)));
const nT = (t) => [...t.matchAll(/\d+/g)].map(Number);
for (const [d, f] of Object.entries(FAMILIAS))
  for (const caso of f.casos ?? ['livre'])
    for (const modo of ['', 'intro', 'semlider', 'umaletra', 'duas']) {
      const id = d + '/' + caso + (modo ? '/' + modo : '');
      M.semear('v' + id + SEMENTE);
      for (let i = 0; i < N; i++) {
        const cfg = {
          letras: modo === 'umaletra' ? 'uma' : modo === 'duas' ? 'duas' : 'sorteadas',
          lider: modo !== 'semlider',
          cubo: i % 2 === 0,
          nomeCaso: false,
          basico: modo === 'intro',
        };
        let q;
        try {
          q = f.gerar(caso, sorteiaVars(cfg), cfg);
        } catch (e) {
          reg(id + ' EXCEÇÃO ' + e.message, { html: '', resposta: '' }, e.stack);
          break;
        }
        if (!q) continue;
        q.html = semTag(q.html, 'nw');
        q.resposta = semTag(q.resposta, 'nw');
        q.passos.forEach((p) => (p.html = semTag(p.html, 'nw')));
        tot++;
        const h = q.html,
          e = semTag(h, 'ordem').trim(),
          r = semTag(q.resposta, 'pergunta').trim();
        let pts = PTS,
          partes = null;
        try {
          const eq = (a, b) => pts.every((p) => perto(ev(a, p), ev(b, p)));
          if (d === 'fatorar') {
            const ls = r.split(' = ');
            for (const z of ls) if (!eq(e, z)) reg(id + ' ERRADA', q);
            const p = porFatorar(ls.at(-1));
            if (p) reg(id + ' AINDA FATORA', q, T(p));
            if (ls.length > 1 && modo === 'intro') reg(id + ' duas formas no introdutório', q);
          } else if (d === 'desenvolver') {
            if (!eq(e, r) || /\(/.test(r)) reg(id + ' ERRADA', q);
          } else if (d === 'fracao' || d === 'opera') {
            if (!eq(e, r)) reg(id + ' ERRADA', q);
            const l = letras(e)[0];
            const zeros = new Set();
            const ds = densDe(e);
            if (/÷/.test(e)) ds.push(numsDe(e)[1]);
            for (let v = -60; v <= 60; v++) if (ds.some((z) => perto(ev(z, { [l]: v }), 0))) zeros.add(v);
            const ce = [
              ...T(q.resposta)
                .split('Com ')[1]
                .matchAll(/≠ (−?)(\d+)/g),
            ].map((m) => (m[1] ? -1 : 1) * m[2]);
            if (ce.length !== zeros.size || new Set(ce).size !== ce.length || ce.some((z) => !zeros.has(z)))
              reg(id + ' CONDIÇÃO', q, [...zeros]);
            const nd = r.match(/^<span class="fr"><span class="fr-n">(.*)<\/span><span class="fr-d">(.*)<\/span><\/span>$/);
            if (nd) {
              const [a, b] = nd.slice(1);
              for (let v = -60; v <= 60; v++)
                if (perto(ev(a, { [l]: v }), 0) && perto(ev(b, { [l]: v }), 0)) reg(id + ' DÁ PARA CORTAR MAIS', q, v);
              const ct = (z) => coefs(z, l, {}, 6).reduce(mdc, 0);
              if (mdc(ct(a), ct(b)) > 1) reg(id + ' NÚMEROS PARA CORTAR', q);
            }
          } else if (d === 'completar') {
            const v = r.split(/ ?&nbsp;·&nbsp; ?/).map((z) => z.replace(/^\d+ª: /, ''));
            let k = 0;
            const c = e.replace(/<span class="lacuna"><\/span>/g, () => '(' + v[k++] + ')');
            if (k !== v.length || v.length > 1 !== /1ª/.test(r)) reg(id + ' nº de lacunas', q);
            const [a, b] = c.split(' = ');
            if (!eq(a, b)) reg(id + ' LACUNA ERRADA', q);
            if (v.some((z) => /^−/.test(z)) && !/fator|comum/.test(caso)) reg(id + ' lacuna negativa', q);
          } else if (d === 'vf') {
            const [a, b] = e.split(' = ');
            const vale = eq(a, b);
            if (vale !== (r === 'Verdadeira')) reg(id + ' ERRADA', q);
            if (!vale) {
              const c = r.replace('Falsa. O certo é ', '');
              const [x, y] = c.split(' = ');
              if (!eq(x, y)) reg(id + ' CORREÇÃO ERRADA', q);
              if (![a, b].includes(x) && ![a, b].includes(y)) reg(id + ' correção sem ligação', q);
              const tn = q.passos.find((p) => /^Teste/.test(p.html));
              if (!tn) reg(id + ' sem teste', q);
              else {
                const env = {};
                [...tn.html.split(':')[0].matchAll(/<i>(\w)<\/i> = (\d+)/g)].forEach((m) => (env[m[1]] = +m[2]));
                const [u, w] = tn.html
                  .split(':')[1]
                  .match(/−?[\d.]+(?=,|\.$)/g)
                  .map((z) => +z.replace(/\./g, '').replace('−', '-'));
                const pr = /\(/.test(a) ? a : b,
                  ot = pr === a ? b : a;
                if (!perto(ev(pr, env), u) || !perto(ev(ot, env), w) || u === w) reg(id + ' TESTE ERRADO', q, T(tn.html));
              }
            }
          } else if (d === 'numerico') {
            if (!perto(ev(e, {}), ev(r, {}))) reg(id + ' ERRADA', q);
            if (nT(T(e).replace(/\^2/g, '')).some((z) => z === 0 || z === 1)) reg(id + ' trivial', q);
          } else if (d === 'valor') {
            const [ds, alvo] = e.replace(/^Se /, '').replace(/\.$/, '').split(', calcule ');
            const ls = letras(e);
            const eqs = ds.split(' e ').map((z) => z.split(' = '));
            const sol = [];
            if (ls.length === 1) {
              const k = ev(eqs[0][1], {});
              sol.push({ [ls[0]]: (k + Math.sqrt(k * k - 4)) / 2 }, { [ls[0]]: (k - Math.sqrt(k * k - 4)) / 2 });
            } else {
              const [X, Y] = ls,
                reta = eqs.find(([a]) => !/<sup>/.test(a) && / [+−] /.test(a));
              const testa = (x, y) => {
                const env = { [X]: x, [Y]: y };
                if (Number.isInteger(y) && eqs.every(([a, b]) => perto(ev(a, env), ev(b, env)))) sol.push(env);
              };
              for (let x = -45; x <= 45; x++)
                if (reta) {
                  const g = (y) => ev(reta[0], { [X]: x, [Y]: y }) - ev(reta[1], {});
                  testa(x, -g(0) / (g(1) - g(0)));
                } else {
                  const pr = eqs.find(([a]) => !/ /.test(a));
                  const k = ev(pr[1], {});
                  if (x) testa(x, k / x);
                }
            }
            if (!sol.length) reg(id + ' sem solução', q);
            for (const s of sol) if (!perto(ev(alvo, s), ev(r, {}))) reg(id + ' ERRADA', q, JSON.stringify(s));
            pts = sol.slice(0, 1);
          } else if (d === 'area') {
            const t = T(e).replace(/&gt;/g, '>');
            const l = letras(e)[0];
            const X = `<i>${l}</i>`;
            const E2 = e.replace(/<\/?span[^>]*>/g, '');
            let m, certo;
            if ((m = E2.match(/^Um retângulo tem área (.*) e um dos lados mede (.*)\. Quanto/)))
              certo = (p) => ev(m[1], p) / ev(m[2], p);
            else if ((m = E2.match(/^Um terreno retangular tem área (.*) e um dos lados mede (.*)\. Quanto/)))
              certo = (p) => ev(m[1], p) / ev(m[2], p);
            else if ((m = t.match(/^Um painel .* largura (\d+)\./))) certo = (p) => p[l] ** 2 + p[l] * m[1];
            else if ((m = E2.match(/^De uma chapa quadrada de lado (.*), recorta-se um quadrado menor, de lado (\d+)\./)))
              certo = (p) => ev(m[1], p) ** 2 - m[2] ** 2;
            else if ((m = t.match(/^O lado de um quadrado .* aumentado em (\d+)\./)))
              certo = (p) => (p[l] + +m[1]) ** 2 - p[l] ** 2;
            else if ((m = t.match(/^Um canteiro .* largura (\d+)\./))) certo = (p) => (p[l] + 2 * m[1]) ** 2 - p[l] ** 2;
            if (certo) {
              if (!PTS.every((p) => perto(ev(r, p), certo(p)))) reg(id + ' ERRADA', q);
              if (/forma fatorada/.test(t) && porFatorar(r)) reg(id + ' não fatorada', q);
            } else if ((m = E2.match(/^A área de um quadrado é (.*), com/))) {
              const [L, P] = r.match(/^Lado (.*) e perímetro (.*)$/).slice(1);
              if (!PTS.every((p) => perto(ev(L, p) ** 2, ev(m[1], p)) && perto(4 * ev(L, p), ev(P, p)))) reg(id + ' ERRADA', q);
            } else if ((m = t.match(/^Num terreno .* em (\d+) metros e diminui-se o outro em (\d+) metros/))) {
              if (m[1] !== m[2] || nT(T(r))[0] !== m[1] ** 2) reg(id + ' ERRADA', q);
            } else reg(id + ' molde sem leitor', q);
          }
          // linhas do gabarito
          if (q.passos.filter((p) => p.final).length !== 1 || !q.passos.at(-1).final) reg(id + ' linha final', q);
          let ant = null;
          const defs = {};
          const ls0 = letras(e);
          for (const p of q.passos) {
            let z = p.html;
            if (p.tipo === 'mat') {
              if (z === ant) reg(id + ' linha repetida', q, T(z));
              ant = z;
            }
            if (p.tipo === 'nota') {
              const m = z.match(/(?:^|: |Compare com )((?:\(|<i>|3|2)[^:]*? = [^:.,]*?)(?:\.$|:|, porque|$)/);
              if (!m || /dá |Teste/.test(z)) continue;
              z = m[1];
              const a = z.split(' = ');
              if (
                !a.every((w) =>
                  PTS.every((o) => {
                    try {
                      const env = d === 'valor' ? pts[0] : o;
                      return perto(ev(w, env), ev(a[0], env));
                    } catch {
                      return false;
                    }
                  }),
                )
              )
                reg(id + ' FÓRMULA FALSA', q, T(z));
              else conf++;
              continue;
            }
            if (/ª: |Lado|Diminui|Verdadeira|Falsa/.test(z)) continue;
            z = z.replace(' ✓', '');
            for (const w of z.split(SP).filter(Boolean)) {
              const k = w.split(' = ');
              lin++;
              const dm = w.match(/^<i>([abpq])<\/i> = (.*)$/);
              if (dm && !ls0.includes(dm[1])) {
                defs[dm[1]] = dm[2];
                continue;
              }
              if (Object.keys(defs).length && letras(k[0]).some((c) => c in defs) && k.length > 1) {
                if (
                  !PTS.every((o) => {
                    const env = { ...o };
                    for (const [c, x] of Object.entries(defs)) env[c] = ev(x, o);
                    return perto(ev(k[0], env), ev(k[1], o));
                  })
                )
                  reg(id + ' PASSO FALSO', q, T(w));
                continue;
              }
              if (k.length === 1) {
                if (['fatorar', 'desenvolver', 'fracao', 'opera'].includes(d) || d === 'numerico') {
                  if (!eq(k[0], e)) reg(id + ' PASSO FALSO', q, T(w));
                } else if (d === 'area' && !p.final && /chapa|painel/.test(e)) {
                  if (!eq(k[0], r)) reg(id + ' PASSO FALSO', q, T(w));
                }
                continue;
              }
              if (!k.every((x) => eq(x, k[0]))) reg(id + ' PASSO FALSO', q, T(w));
            }
          }
          if (d === 'fatorar' && caso !== 'comum' && Object.keys(defs).length === 0 && /difq|tqp|cubos/.test(caso))
            reg(id + ' sem a e b', q);
        } catch (x) {
          reg(id + ' não li: ' + x.message.slice(0, 90), q);
        }
        const tx = T(h + ' # ' + q.passos.map((p) => p.html).join(' # ') + ' # ' + q.resposta);
        if (/NaN|undefined|null|\[object|−−|\+ −|-\d|(^|[^\d.])1[a-z](?![a-zà-ú])|\^1(?!\d)|\+ 0(?!\d)|\$\{| ,|\(\)/.test(tx))
          reg(id + ' texto estranho', q, tx.slice(0, 400));
      }
    }
R.fim(`${mil(tot)} questões, ${mil(lin)} linhas de gabarito e ${mil(conf)} fórmulas`);
