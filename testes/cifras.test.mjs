/* Cifrador: decifra cada ficha só com o que está impresso nela (figuras, chave, regra)
   e confere se a mensagem volta inteira. */
import { U, casos, relato, mil } from './apoio/ambiente.mjs';
const X = await import(U + 'cifras.js');
const R = relato('cifras'),
  erro = R.falha;
let n = 0,
  unid = 0;
const AZ = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
const limpa = (s) => s.normalize('NFD').replace(/\p{M}/gu, '').toUpperCase();
const SUP = { '²': 2, '³': 3, '⁴': 4, '⁵': 5 };
function conta(s) {
  // devolve o valor (ou x) de uma conta impressa
  let e = s
    .replace(/−/g, '-')
    .replace(/×|·/g, '*')
    .replace(/√(\d+)/g, (_, q) => {
      const r = Math.sqrt(+q);
      if (!Number.isInteger(r)) erro('raiz não exata', s);
      return r;
    })
    .replace(/(\d+)([²³⁴⁵])/g, (_, b, k) => `(${b}**${SUP[k]})`);
  const pc = e.match(/^(\d+)% de ([\d.]+)$/);
  if (pc) return (pc[1] * pc[2]) / 100;
  if (e.includes('x')) {
    const [l, r] = e.split('=');
    const f = (x) => Function('x', 'return ' + l.replace(/(\d+)x/g, '$1*x'))(x) - Number(r);
    const a = f(1) - f(0);
    return -f(0) / a;
  }
  return Function('return ' + e)();
}
const TX = [
  'O SAPO PULA NA LAGOA!',
  "TENHO 2 CÃES\nD'ÁGUA E GUARDA-CHUVA",
  'A SOMA DOS ÂNGULOS DO TRIÂNGULO É CENTO E OITENTA GRAUS',
  'VOU',
  'Pão, maçã e pêssego…\nquilo; ZEBRA waffle KIWI yoga xícara jovem',
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  'PROCURE A PRÓXIMA PISTA EMBAIXO DA MESA DO PROFESSOR DE MATEMÁTICA E NÃO CONTE PARA NINGUÉM',
];
const base = {
  unidade: 'letra',
  acentos: 'manter',
  caixa: 'alta',
  figuras: 'emoji',
  fixa: false,
  semente: 1,
  k: 3,
  a: 2,
  b: 3,
  palavra: 'SOL',
  colunas: 5,
  conta: 'soma',
  ajuda: 'toda',
  sentido: 'decifrar',
};
const fichas = [];
for (const texto of TX) {
  for (const unidade of ['silaba', 'letra'])
    for (const acentos of ['manter', 'normalizar'])
      for (const caixa of ['alta', 'baixa']) {
        for (const figuras of ['emoji', 'simbolo', 'forma'])
          for (let semente = 1; semente <= casos(2); semente++)
            for (const fixa of [false, true])
              for (const ajuda of ['toda', 'parte'])
                fichas.push({ cifra: 'figuras', texto, unidade, acentos, caixa, figuras, semente, fixa, ajuda });
        for (const c of Object.keys(X.CONTAS))
          for (let semente = 1; semente <= casos(6); semente++)
            fichas.push({ cifra: 'contas', conta: c, texto, unidade, acentos, caixa, semente });
      }
  for (let k = 1; k <= 25; k++) fichas.push({ cifra: 'cesar', texto, k, ajuda: ['toda', 'dica', 'nada'][k % 3] });
  for (let a = 2; a <= 20; a += 1)
    for (const b of [-50, -7, -1, 0, 1, 3, 50])
      fichas.push({ cifra: 'funcao', texto, a, b, ajuda: ['toda', 'dica', 'nada'][a % 3] });
  for (let s = 1; s <= casos(12); s++) fichas.push({ cifra: 'matriz', texto, semente: s });
  for (let c = 2; c <= 12; c++)
    for (const ajuda of ['toda', 'dica', 'nada']) fichas.push({ cifra: 'colunas', texto, colunas: c, ajuda });
  for (const palavra of ['SOL', 'a', 'Maçã', '', 'x1y2', 'PITAGORAS'])
    for (const ajuda of ['toda', 'dica', 'nada']) fichas.push({ cifra: 'palavra', texto, palavra, ajuda });
  for (const c of ['casinha', 'morse', 'numero', 'binario', 'quadro', 'espelho'])
    for (const sentido of ['decifrar', 'cifrar']) fichas.push({ cifra: c, texto, sentido });
}
const MORSE = {
  A: '.-',
  B: '-...',
  C: '-.-.',
  D: '-..',
  E: '.',
  F: '..-.',
  G: '--.',
  H: '....',
  I: '..',
  J: '.---',
  K: '-.-',
  L: '.-..',
  M: '--',
  N: '-.',
  O: '---',
  P: '.--.',
  Q: '--.-',
  R: '.-.',
  S: '...',
  T: '-',
  U: '..-',
  V: '...-',
  W: '.--',
  X: '-..-',
  Y: '-.--',
  Z: '--..',
};
for (const caso of fichas) {
  const o = { ...base, ...caso },
    d = JSON.stringify(caso).slice(0, 190),
    f = X.montaFicha(o);
  n++;
  const letras = limpa(o.texto).replace(/[^A-Z]/g, '');
  const us = f.blocos.flatMap((b) => b.linhas?.flat(2) ?? []);
  unid += us.length;
  // o texto original tem de reaparecer inteiro, com pontuação
  if (f.blocos[0]?.linhas) {
    const volta = f.blocos[0].linhas.map((l) => l.map((p) => p.map((u) => u.p ?? u.c).join('')).join(' ')).join('\n');
    let q = o.texto;
    if (o.unidade === 'silaba' && f.cifra.livre) q = q.replace(/(?<=\p{L})'(?=\p{L})/gu, '');
    const norm = (s) => (f.cifra.livre && o.acentos === 'manter' ? s.toUpperCase() : limpa(s));
    if (norm(volta) !== norm(q)) erro('texto não volta', d + ' ' + volta.slice(0, 60));
  }
  const cod = us.filter((u) => u.c !== undefined);
  let r = '';
  if (o.cifra === 'figuras' || o.cifra === 'contas') {
    const ficha = new Map(f.chave.pares.map(([g, c]) => [g.txt, c])),
      toda = new Map(f.chaveToda.pares.map(([g, c]) => [g.txt, c]));
    if (ficha.size !== f.chave.pares.length) erro('figura repetida na chave', d);
    if (new Set(f.chaveToda.pares.map((p) => p[1])).size !== toda.size) erro('parte repetida na chave', d);
    if (o.ajuda === 'parte') {
      const mostra = [...ficha.values()].filter((v) => v !== null).length;
      if (mostra !== Math.ceil(ficha.size / 2)) erro('metade errada', d);
      if ([...ficha].some(([g, c]) => c !== null && toda.get(g) !== c)) erro('metade contradiz a chave', d);
    }
    let faltou = 0;
    for (const u of cod) {
      if (u.f.txt === '?') {
        faltou++;
        continue;
      }
      const g = o.cifra === 'contas' ? String(conta(u.f.txt)).replace('-', '−') : u.f.txt;
      if (toda.get(g) !== u.c) erro(o.cifra + ': não decifra', d + ' ' + u.f.txt + '→' + g + ' ' + u.c);
      if (o.cifra === 'contas' && u.r !== g) erro('resultado do gabarito', d);
    }
    if (!!faltou !== f.avisos.some((a) => /partes diferentes/.test(a))) erro('aviso de falta', d + ' ' + faltou);
    continue;
  }
  const lei = f.resposta || f.regra;
  if (o.cifra === 'cesar') {
    const k = +f.resposta.match(/\d+/)[0];
    r = cod.map((u) => AZ[(AZ.indexOf(u.f.v) - k + 26) % 26]).join('');
    if (f.chave && cod.some((u) => f.chave.pares.find((p) => p[1] === u.f.v)[0] !== u.c)) erro('tabela de César', d);
  } else if (o.cifra === 'espelho') r = cod.map((u) => AZ[25 - AZ.indexOf(u.f.v)]).join('');
  else if (o.cifra === 'numero') r = cod.map((u) => AZ[u.f.v - 1]).join('');
  else if (o.cifra === 'binario')
    r = cod
      .map((u) => {
        if (!/^[01]{5}$/.test(u.f.v)) erro('binário sem 5 algarismos', d);
        return AZ[parseInt(u.f.v, 2) - 1];
      })
      .join('');
  else if (o.cifra === 'morse')
    r = cod.map((u) => Object.keys(MORSE).find((k) => MORSE[k] === u.f.v.replace(/•/g, '.').replace(/–/g, '-'))).join('');
  else if (o.cifra === 'quadro') {
    const c = cod.map((u) => f.chaveToda.casas[(u.f.v[0] - 1) * 6 + (u.f.v[1] - 1)]).join('');
    if (c !== limpa(o.texto).replace(/[^A-Z0-9]/g, '')) erro('quadro', d);
    continue;
  } else if (o.cifra === 'casinha') {
    const s = new Map(AZ.split('').map((l, i) => [X.casinha(i).v.replace(/aria-label="[^"]*"/, ''), l]));
    if (s.size !== 26) erro('casinhas iguais', d);
    r = cod.map((u) => s.get(u.f.v.replace(/aria-label="[^"]*"/, ''))).join('');
  } else if (o.cifra === 'funcao') {
    const m = f.resposta.replace(/−/g, '-').match(/^f\(x\) = (\d+)x(?: ([+-]) (\d+))?/),
      a = +m[1],
      b = m[2] ? Number(m[2] + m[3]) : 0;
    r = cod.map((u) => AZ[(Number(u.f.v.replace('−', '-')) - b) / a - 1]).join('');
    const inv = f.resposta.replace(/−/g, '-').match(/x = \(y ([+-]) (\d+)\) ÷ (\d+)/);
    if (cod.some((u) => AZ[(Number(u.f.v.replace('−', '-')) + Number(inv[1] + inv[2])) / inv[3] - 1] !== u.c))
      erro('inversa do gabarito', d);
    if (o.ajuda === 'nada') {
      const v = f.regra.replace(/−/g, '-').match(/A letra (\w) virou (-?\d+) e a letra (\w) virou (-?\d+)/),
        x1 = AZ.indexOf(v[1]) + 1,
        x2 = AZ.indexOf(v[3]) + 1;
      if ((v[4] - v[2]) / (x2 - x1) !== a || v[2] - a * x1 !== b) erro('dois pontos não dão a função', d);
    }
  } else if (o.cifra === 'palavra') {
    const P = f.resposta.split(': ')[1];
    r = cod
      .map((u, j) => {
        if (u.k !== P[j % P.length]) erro('letra da chave', d);
        return AZ[(AZ.indexOf(u.f.v) - AZ.indexOf(u.k) + 26) % 26];
      })
      .join('');
  } else if (o.cifra === 'colunas') {
    const C = f.blocos[0].cifrado,
      L = C[0].length;
    let t = '';
    for (let i = 0; i < L; i++) for (const c of C) t += c[i];
    if (!t.startsWith(letras) || /[^X]/.test(t.slice(letras.length)) || t.length - letras.length >= o.colunas) erro('colunas', d);
    if (+f.resposta.match(/por (\d+)/)[1] !== C.length || parseInt(f.resposta) !== L) erro('resposta das colunas', d);
    if (o.ajuda === 'nada' && !f.regra.includes(`tem ${t.length} letras`)) erro('desafio das colunas', d);
    continue;
  } else if (o.cifra === 'matriz') {
    const [a, b, c, e] = f.A,
      [p, q, s, t] = f.inv;
    if (a * p + b * s !== 1 || a * q + b * t !== 0 || c * p + e * s !== 0 || c * q + e * t !== 1) erro('inversa errada', d + f.A);
    r = f.blocos
      .map((B) =>
        B.c
          .flatMap(([x, y]) => [p * x + q * y, s * x + t * y])
          .map((v) => (v ? AZ[v - 1] : ' '))
          .join('')
          .trim(),
      )
      .join('\n');
    const esp = o.texto
      .split('\n')
      .map((l) =>
        limpa(l)
          .split(/\s+/)
          .map((w) => w.replace(/[^A-Z]/g, ''))
          .filter(Boolean)
          .join(' '),
      )
      .join('\n');
    if (r !== esp) erro('matriz', d + r);
    continue;
  }
  if (r !== letras) erro(o.cifra + ': não volta', d + ' ' + r.slice(0, 40));
}
R.fim(`${mil(n)} fichas decifradas, ${mil(unid)} letras e sílabas`);
