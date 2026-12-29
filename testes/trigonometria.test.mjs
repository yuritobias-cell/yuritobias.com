/* Circunferência trigonométrica, as contas: valores, reduções, voltas, soluções na
   1ª volta e gerais, e os desafios. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';
import { inteiro, V, perto } from './apoio/ler-formulas.mjs';
const M = await import(U + 'trigonometria.js');
const NC = casos(1500),
  R = relato('trigonometria');
const cont = {};
const f = (onde, oque, ...x) => R.falha(oque, onde, ...x);
const ok = (k) => (cont[k] = (cont[k] ?? 0) + 1);
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1)),
  esc = (l) => l[ri(0, l.length - 1)];
const PI = Math.PI;
// graus viram múltiplos: "30°" → 30; a seguir tudo é lido pelo leitor de fórmulas, na unidade da tela
const lerAng = (h, un) => {
  h = h.replace(/^≈ /, '');
  if (un === 'g') return (V(h.replace(/°/g, '')) * PI) / 180;
  return V(h.replace(/ rad$/, ''));
};
const G = {
  sen: Math.sin,
  cos: Math.cos,
  tg: (x) => Math.sin(x) / Math.cos(x),
  cotg: (x) => Math.cos(x) / Math.sin(x),
  sec: (x) => 1 / Math.cos(x),
  cossec: (x) => 1 / Math.sin(x),
};
const existe = { tg: 'cos', sec: 'cos', cotg: 'sen', cossec: 'sen' };
const semTag = (h) => h.replace(/<\/?i>/g, '');
function angulo() {
  const z = Math.random();
  const n = z < 0.45 ? 15 * ri(-48, 48) : z < 0.75 ? ri(-1080, 1080) : 0;
  if (z < 0.75) return [n + '°', (n * PI) / 180];
  if (z < 0.85) {
    const a = ri(-90, 90),
      b = ri(1, 18);
    return [`${a}π/${b}`, (a * PI) / b];
  }
  if (z < 0.93) {
    const a = ri(-200, 200),
      b = esc([1, 2, 3, 10]);
    return [`${a}/${b} rad`, a / b];
  }
  const a = ri(0, 700),
    m = ri(0, 59);
  return [`${a}°${String(m).padStart(2, '0')}'`, ((a + m / 60) * PI) / 180];
}
for (let c = 0; c < NC; c++) {
  const [txt, x] = angulo();
  if (Math.abs(x) > 62) continue;
  const un = esc(['g', 'r']);
  const a = M.leAngulo(txt, un);
  if (!a) {
    R.falha('não leu', txt);
    continue;
  }
  ok('ângulos');
  const q = txt + ' ' + un;
  try {
    if (!perto(M.radDe(a), x, 1e-12)) f(q, 'leitura', M.radDe(a), x);
    const e = M.escreve(a, un),
      u = lerAng(e.h, un);
    if (e.ap ? Math.abs(u - x) > (un === 'g' ? (0.0051 * PI) / 180 : 0.0051) : !perto(u, x, 1e-10)) f(q, 'escrita', e.h, u, x);
    if (/undefined|NaN|null/.test(JSON.stringify(M.analisa(a, un), (k, v) => (v === null ? undefined : v)))) f(q, 'texto');
    const r = M.analisa(a, un),
      volta = M.leAngulo(M.paraTexto(a, un), un);
    if (Math.abs(M.radDe(volta) - x) > 1e-9) f(q, 'ida e volta', M.paraTexto(a, un));
    const p = ((x % (2 * PI)) + 2 * PI) % (2 * PI),
      noEixo = Math.abs(p / (PI / 2) - Math.round(p / (PI / 2))) < 1e-10,
      quad = noEixo ? 0 : Math.floor(p / (PI / 2)) + 1;
    if (r.quad !== quad) f(q, 'quadrante', r.quad, quad);
    if (quad && !r.onde.startsWith(String(quad))) f(q, 'onde', r.onde);
    for (const fn in G) {
      const v = r.valores[fn],
        zero = existe[fn] && Math.abs(G[existe[fn]](x)) < 1e-10;
      if (zero) {
        if (v) f(q, fn, 'não devia existir', v.h);
        ok('não existem');
        continue;
      }
      if (!v) {
        f(q, fn, 'sumiu');
        continue;
      }
      const y = G[fn](x),
        l = V(v.h);
      if (v.ap ? Math.abs(l - y) > 5.01e-5 + Math.abs(y) * 1e-9 : !(Math.abs(l - y) <= 1e-9 * Math.max(1, Math.abs(y))))
        f(q, fn, v.h, l, y);
      if (!v.ap && !(Math.abs(v.v - y) < 1e-9 * Math.max(1, Math.abs(y)))) f(q, fn, 'v', v.v, y);
      const m15 = Math.abs((p * 12) / PI - Math.round((p * 12) / PI)) < 1e-9;
      if (m15 && v.ap && a.u === 'g') f(q, fn, 'devia ser exato');
      ok(v.ap ? 'aproximados' : 'exatos');
    }
    // voltas: A = B ± n · volta
    const T = 2 * PI,
      k = Math.floor(x / T + 1e-12);
    if ((k !== 0) !== !!r.voltas) f(q, 'voltas', r.voltas);
    if (r.voltas) {
      const m = r.voltas.match(/^(.*?) (=|≈) (.*) ([+−]) (?:(\d+) · )?(360°|2π)$/);
      if (!m) f(q, 'voltas ilegível', r.voltas);
      else {
        const s = lerAng(m[3], un) + (m[4] === '+' ? 1 : -1) * +(m[5] ?? 1) * T,
          tol = m[2] === '=' ? 1e-9 * Math.max(1, Math.abs(x)) : 0.0051;
        if (Math.abs(s - x) > tol) f(q, 'voltas', r.voltas);
        const b = lerAng(m[3], un);
        if (b < -1e-9 || (b >= T - 1e-9 && m[2] === '=')) f(q, 'determinação fora da volta', r.voltas);
      }
      ok('voltas');
    }
    if (r.conta) {
      const m = r.conta.match(/^(.*) − (.*) (=|≈) (.*)$/);
      const tol = m[3] === '=' ? 1e-9 : 0.0051;
      const d = lerAng(m[1], un) - lerAng(m[2], un),
        R = lerAng(m[4], un);
      if (Math.abs(d - R) > 2 * tol || R <= 0 || R >= PI / 2 + 1e-9) f(q, 'conta', r.conta);
      ok('contas');
    }
    for (const l of r.reducao ?? []) {
      const m = l.match(/^(sen|cos|tg) (.*?) (=|≈) (−?)(sen|cos|tg) (.*?) (=|≈) (.*)$/);
      if (!m) {
        f(q, 'redução ilegível', l);
        continue;
      }
      const [, a1, x1, s1, neg, a2, x2, s2, v] = m,
        tira = (z) => z.replace(/^\((.*)\)$/, '$1');
      const y1 = G[a1](x),
        y2 = (neg ? -1 : 1) * G[a2](lerAng(tira(x2), un)),
        vv = V(v);
      const w = lerAng(tira(x1), un);
      if (Math.abs(w - x) > 0.0051) f(q, 'redução ângulo', l);
      const inc = Math.max(1, Math.abs(1 / Math.cos(x) ** 2));
      if (Math.abs(y1 - y2) > (s1 === '=' ? 1e-8 * inc : 1.2e-4 * inc) || Math.abs(vv - y1) > (s2 === '=' ? 1e-9 * inc : 5.1e-5))
        f(q, 'redução', l, y1, y2, vv);
      if (a1 !== a2) f(q, 'troca de função');
      ok('reduções');
    }
    {
      const l = r.pitagoras;
      const pt = l.split(/ [=≈] /);
      const v = pt.map((z) => V(z));
      if (v.some((z) => Math.abs(z - 1) > (l.includes('≈') ? 3e-4 : 1e-9))) f(q, 'pitágoras', l);
    }
    const s = M.simetricos(a);
    if (quad) {
      const g = s.map(M.radDe),
        R = g[0];
      if (Math.abs(g[quad - 1] - p) > 1e-9 || [PI - R, PI + R, 2 * PI - R].some((z, i) => Math.abs(z - g[i + 1]) > 1e-9))
        f(q, 'simétricos', g.join());
    } else if (s.length) f(q, 'simétricos no eixo');
  } catch (e) {
    f(q, 'erro', e.message);
  }
}
// ---- equações e inequações
const REL = {
  eq: (a, b) => Math.abs(a - b) < 1e-9,
  gt: (a, b) => a > b + 1e-12,
  ge: (a, b) => a >= b - 1e-12,
  lt: (a, b) => a < b - 1e-12,
  le: (a, b) => a <= b + 1e-12,
};
const condic = (h, un, per) => {
  // devolve teste(x) e as fronteiras; per: null na 1ª volta
  h = semTag(h).replace(/, com k inteiro$/, '');
  if (h.startsWith('todo')) return { t: () => true, b: [] };
  if (h === 'S = ∅' || h.startsWith('não tem')) return { t: () => false, b: [] };
  const num = (z, k) => {
    let ap = z.includes('≈');
    z = z.replace(/≈ /g, '');
    if (un === 'g') z = z.replace(/k · (\d+)°/g, 'k·$1').replace(/°/g, '');
    inteiro.k = k;
    const v = V(z);
    return { v: un === 'g' ? (v * PI) / 180 : v, ap };
  };
  const cj = h.match(/^S = \{ (.*) \}$/);
  const partes = cj ? cj[1].split(' ; ').map((z) => 'x = ' + z) : h.split(' ou ');
  const ks = per === null ? [0] : Array.from({ length: 9 }, (_, i) => i - 4);
  const it = [],
    b = [];
  for (const p of partes)
    for (const k of ks) {
      if (p.includes('≠')) {
        const n = num(p.split(' ≠ ')[1], k);
        it.push({ ne: n });
        b.push(n);
        continue;
      }
      const pm = p.match(/^x = ±(.*)$/);
      if (pm) {
        const z = pm[1].replace(/^\((≈ .*?)\)/, '$1');
        const [al, pe] = [z.replace(/ \+ [^+]*$/, ''), z.match(/ \+ ([^+]*)$/)[1]];
        for (const s of [1, -1]) {
          const A = num(al, k),
            P = num(pe, k);
          const n = { v: s * A.v + P.v, ap: A.ap };
          it.push({ eq: n });
          b.push(n);
        }
        continue;
      }
      const m1 = p.match(/^x (=|≈) (.*)$/);
      if (m1) {
        const n = num(m1[2], k);
        n.ap ||= m1[1] === '≈';
        it.push({ eq: n });
        b.push(n);
        continue;
      }
      const m = p.match(/^(.*) (&lt;|≤) x (&lt;|≤) (.*)$/);
      if (!m) throw Error('condição ' + p);
      const A = num(m[1], k),
        B = num(m[4], k);
      if (B.v < A.v) throw Error('intervalo invertido ' + p);
      it.push({ A, B, i: m[2] === '≤', j: m[3] === '≤' });
      b.push(A, B);
    }
  const nes = it.filter((z) => z.ne);
  if (nes.length) return { t: (x) => nes.every((z) => Math.abs(z.ne.v - x) > 1e-9), b };
  return {
    t: (x) =>
      it.some((z) =>
        z.eq
          ? Math.abs(z.eq.v - x) < (z.eq.ap ? 0.0052 : 1e-9)
          : (z.i ? x >= z.A.v - 1e-9 : x > z.A.v + 1e-9) && (z.j ? x <= z.B.v + 1e-9 : x < z.B.v - 1e-9),
      ),
    b,
  };
};
const VK = { sen: ['0', '1/2', '√2/2', '√3/2', '1'], tg: ['0', '√3/3', '1', '√3'] };
VK.cos = VK.sen;
for (let c = 0; c < NC; c++)
  for (const fn of ['sen', 'cos', 'tg'])
    for (const rel in REL) {
      const un = esc(['g', 'r']);
      let t =
        Math.random() < 0.7
          ? esc(VK[fn])
          : esc([
              `${ri(0, 20)}/${ri(1, 12)}`,
              `0,${ri(1, 99)}`,
              `√${ri(2, 9)}/${ri(1, 9)}`,
              `${ri(2, 5)}√${ri(2, 7)}/${ri(2, 20)}`,
              String(ri(0, 12)),
            ]);
      if (Math.random() < 0.5) t = '-' + t;
      const k = M.leValor(t);
      const kv = (() => {
        const m = t.match(/^(-?)(\d*(?:,\d+)?)(?:√(\d+))?(?:\/(\d+))?$/);
        return ((m[1] ? -1 : 1) * (m[2] === '' ? 1 : +m[2].replace(',', '.')) * Math.sqrt(+(m[3] ?? 1))) / +(m[4] ?? 1);
      })();
      const q = `${fn} ${rel} ${t} ${un}`;
      if (!k) {
        f(q, 'não leu k');
        continue;
      }
      ok('equações');
      try {
        const e = M.exK(k);
        if (!perto(V(e.h), kv, 1e-9) || !perto(M.numK(M.leValor(M.textoK(k))), kv, 1e-9)) f(q, 'k escrito', e.h, M.textoK(k));
        const r = M.resolve(fn, rel, k, un);
        if (/undefined|NaN|null/.test(r.volta1 + r.geral)) f(q, 'texto', r.volta1, r.geral);
        if (/= ≈/.test(r.geral)) f(q, '= ≈', r.geral);
        const C1 = condic(r.volta1, un, null),
          CG = condic(r.geral, un, 1);
        const y = G[fn];
        // pontos ao acaso, longe das fronteiras aproximadas; mais os críticos exatos
        const xs = Array.from({ length: 60 }, () => Math.random() * 2 * PI);
        for (let i = 0; i < 24; i++) xs.push((i * PI) / 12);
        const inv =
          fn === 'tg'
            ? [Math.atan(kv), Math.atan(kv) + PI, Math.atan(kv) + 2 * PI]
            : Math.abs(kv) <= 1
              ? fn === 'sen'
                ? [Math.asin(kv), PI - Math.asin(kv), 2 * PI + Math.asin(kv)]
                : [Math.acos(kv), 2 * PI - Math.acos(kv)]
              : [];
        for (const z of inv) if (z >= -1e-12 && z < 2 * PI - 1e-9) xs.push(Math.max(0, z));
        for (const x of xs) {
          const ass = fn === 'tg' && Math.abs(Math.cos(x)) < 1e-10;
          let v = y(x);
          const na = inv.some(
            (z) => Math.abs(z - x) < 1e-9 || Math.abs(z - x - 2 * PI) < 1e-9 || Math.abs(z - x + 2 * PI) < 1e-9,
          );
          if (!na && Math.abs(v - kv) < 1e-8) continue;
          const alvo = ass ? false : rel === 'eq' ? na : na ? rel === 'ge' || rel === 'le' : REL[rel](v, kv);
          for (const [nome, C, d] of [
            ['volta 1', C1, 0],
            ['geral', CG, 0],
            ['geral, outra volta', CG, 2 * PI * esc([-1, 1])],
          ]) {
            if (C.b.some((b) => b.ap && Math.abs(b.v - x - d) < 0.0053) && rel !== 'eq') continue;
            if (rel === 'eq' && !alvo && C.b.some((b) => b.ap && Math.abs(b.v - x - d) < 0.0053)) continue;
            if (C.t(x + d) !== alvo) {
              f(q, nome, r[nome === 'volta 1' ? 'volta1' : 'geral'], x + d, alvo);
            }
          }
        }
        if (
          rel === 'eq' &&
          C1.b.length !== new Set(inv.filter((z) => z >= -1e-9 && z < 2 * PI - 1e-9).map((z) => Math.abs(z).toFixed(6))).size
        )
          f(q, 'quantas raízes', r.volta1, inv.join());
        const ex =
          inv.length &&
          [...Array(24).keys()].some((i) =>
            i % 6
              ? [2, 3, 4].includes(i % 12 > 6 ? 12 - (i % 12) : i % 12) && Math.abs(y((i * PI) / 12) - kv) < 1e-12
              : fn !== 'tg' || i % 12 === 0
                ? Math.abs(y((i * PI) / 12) - kv) < 1e-12
                : false,
          );
        if (ex && rel === 'eq' && r.volta1.includes('≈')) f(q, 'devia ser exata', r.volta1);
        ok(r.volta1.includes('≈') ? 'soluções aproximadas' : 'soluções exatas');
        if (!M.porque(fn, k, un)) R.falha('porque');
      } catch (e) {
        f(q, 'erro', e.message);
      }
    }
// ---- desafios: a resposta serve, e na maioria dos outros lugares não
for (let i = 0; i < NC * 4; i++) {
  const un = esc(['g', 'r']),
    d = M.desafio(un);
  if (!d.confere(M.graus(d.resposta))) R.falha('desafio não aceita a resposta', d.html);
  const n = Array.from({ length: 360 }, (_, g) => g).filter((g) => d.confere(M.graus(g))).length;
  if (n !== (d.tipo === 'sinais' ? 89 : 1)) R.falha('desafio com', n, 'respostas', d.html);
  if (/undefined|NaN/.test(d.html + d.porque)) R.falha('desafio texto', d.html);
  const L = (h) => lerAng(h, h.includes('°') ? 'g' : 'r'),
    R = (d.resposta * PI) / 180,
    b = [...d.html.matchAll(/<b>(.*?)<\/b>/g)].map((m) => m[1]);
  const mesmo = (a, z) => Math.abs(Math.cos(a) - Math.cos(z)) < 1e-9 && Math.abs(Math.sin(a) - Math.sin(z)) < 1e-9;
  if ((d.tipo === 'lugar' && !mesmo(L(b[0]), R)) || (d.tipo === 'voltas' && !mesmo(L(b[0]), R)))
    R.falha('desafio', d.html, d.resposta);
  if (d.tipo === 'simetrico') {
    const a = L(b[0]);
    const z = b[1].includes('senos') && !b[1].includes('cos') ? PI - a : b[1].includes('cossenos') ? -a : PI + a;
    if (!mesmo(z, R)) R.falha('simétrico', d.html, d.resposta);
  }
  if (d.tipo === 'valor') {
    const m = b[1].match(/^(\w+) θ = (.*)$/);
    if (Math.abs(G[m[1]](R) - V(m[2])) > 1e-9 || Math.floor(d.resposta / 90) + 1 !== +b[0][0]) R.falha('valor', d.html);
  }
  if (d.tipo === 'sinais')
    for (const s of b) {
      const m = s.match(/^(\w+) θ (&gt;|&lt;) 0$/);
      if (G[m[1]](R) > 0 !== (m[2] === '&gt;')) R.falha('sinais', d.html);
    }
  ok('desafios');
}
for (const [t, un, g] of [
  ['30', 'g', 30],
  ['2', 'r', 360 / PI],
  ['0', 'r', 0],
  ['π', 'g', 180],
  ['90°', 'r', 90],
  ['1,5', 'g', 1.5],
  ['abc', 'g', null],
  ['', 'g', null],
  ['1/0', 'g', null],
  ['99999', 'g', null],
  ["30°75'", 'g', null],
  ['2 rad', 'g', 360 / PI],
  ['150 graus', 'r', 150],
  ['3π/2 rad', 'g', 270],
  ['π/0', 'r', null],
]) {
  const a = M.leAngulo(t, un),
    v = a && M.gDe(a);
  if (v !== g && !(a && g !== null && perto(v, g))) R.falha('digitado', t, un, v, g);
}
for (const [t, v] of [
  ['0,5', 0.5],
  ['√3/2', Math.sqrt(3) / 2],
  ['raiz(2)/2', Math.SQRT2 / 2],
  ['√8', Math.sqrt(8)],
  ['√0', null],
  ['√3/0', null],
  ['x', null],
  ['101', null],
  ['-2√3/3', (-2 * Math.sqrt(3)) / 3],
]) {
  const k = M.leValor(t);
  if ((k ? M.numK(k) : null) !== v && !(k && v !== null && perto(M.numK(k), v))) R.falha('valor digitado', t, k && M.numK(k), v);
}
R.fim(`${mil(cont['ângulos'])} ângulos, ${mil(cont['equações'])} equações e inequações e ${mil(cont.desafios)} desafios`);
