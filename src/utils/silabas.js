/* Separação silábica do português, para o cifrador. Sem DOM: dá para testar no Node.

   A palavra vira uma fila de consoantes (com os dígrafos já juntos) e de núcleos de
   vogais; depois as consoantes entre dois núcleos são repartidas. Quase todo o trabalho
   está nas vogais: decidir se duas vizinhas ficam na mesma sílaba (ditongo) ou não (hiato).

   Segue a divisão que se ensina na escola: his-tó-ria e á-gua, com o ditongo final junto.
   Nenhuma regra acerta tudo sem dicionário — na página, "|" corrige o que escapar. */

const VOGAIS = 'aeiouyáàâãéèêíìîóòôõúùûäëïöü';
const FORTES = 'aeoáàâãéèêóòôõäëö';
const FRACAS = 'iuyü';                       // sem acento: podem ser semivogal
const TONICAS = 'áâéêíóôú';
const ehVogal = (c) => !!c && VOGAIS.includes(c);
const ehConsoante = (c) => !!c && !VOGAIS.includes(c);

/* O que as regras não alcançam, já dividido. */
const EXCECOES = new Map(['ao', 'aos', 'io-iô', 'io-iôs', 'ia-iá', 'air-ton'].map((s) => [s.replace(/-/g, ''), s.split('-')]));
/* Hiatos que a escrita não mostra: o "·" marca onde a vogal se separa da anterior. */
const HIATOS = [
  'pro·ib', 'co·ib', '^re·un', '^re·util', '^re·us', '^re·inic', '^re·idrat', '^re·iter', '^ve·icul', 'fe·icult',
  'su·icid', 'su·icíd', 'u·idor', 'u·idade', 'ru·idos', '^ga·uch', 'u·içã', 'u·içõ', 'ra·içã', 'ra·içõ', 'a·iz', 'u·iz',
].map((s) => { const p = s.replace('^', ''); return { re: new RegExp((s[0] === '^' ? '^' : '') + p.replace('·', ''), 'g'), em: p.indexOf('·') }; });
const SUB = /^subl(?=inh|ing|oc|eg|ev|un)/;  // sub-li-nhar, mas su-bli-me

/* Posições (na palavra) das vogais que começam sílaba apesar de parecerem ditongo. */
function hiatosMarcados(w) {
  const s = new Set();
  for (const { re, em } of HIATOS) for (const m of w.matchAll(re)) s.add(m.index + em);
  return s;
}

/* A semivogal na posição p se separa da vogal anterior? */
function separa(w, p) {
  const x = w[p + 1], y = w[p + 2];
  if (w[p] === 'y') return false;
  if (x === 'n' && y === 'h') return true;                                         // ra-i-nha
  return !!x && 'lrzmn'.includes(x) && (!y || ehConsoante(y));                     // ra-iz, sa-ir, a-in-da
}

/* Divide uma sequência de vogais w[ini..fim) em núcleos. */
function nucleos(w, ini, fim, marcados) {
  const out = [];
  const final = fim === w.length || (fim === w.length - 1 && w[fim] === 's');
  let i = ini;
  while (i < fim) {
    let b = i;
    // o "u" de água e quatro só acompanha a vogal seguinte
    if (i === ini && (w[i] === 'u' || w[i] === 'ü') && 'gq'.includes(w[i - 1] || '-') && i + 1 < fim) b = i + 1;
    let f = b + 1;
    if (f < fim && !marcados.has(f)) {
      const a = w[b], c = w[f], iuFinal = final && w[f] === 'i' && w[f + 1] === 'u' && f + 2 === fim;   // ca-iu
      const nasal = (a === 'ã' && 'eoi'.includes(c)) || (a === 'õ' && c === 'e' && w[f + 1] !== 'm');
      const fraca = FRACAS.includes(c) && !iuFinal && !separa(w, f);
      if (nasal || (fraca && FORTES.includes(a)) || (fraca && a === 'u' && c === 'i') || (a === 'i' && c === 'u' && final && f + 1 === fim)) f++;
    }
    out.push([i, f]);
    i = f;
  }
  return out;
}

/** Sílabas de uma palavra (só letras), com a caixa e os acentos originais. */
export function silabar(palavra) {
  const orig = palavra.normalize('NFC'), w = orig.toLowerCase(), n = w.length;
  if (!n) return [];
  const pronta = EXCECOES.get(w);
  if (pronta) { let p = 0; return pronta.map((s) => orig.slice(p, (p += s.length))); }

  const marcados = hiatosMarcados(w), partes = [];     // { v: é núcleo?, ini, fim }
  for (let i = 0; i < n;) {
    const c = w[i], d = w[i + 1];
    // Yuri, Maya: no começo ou entre vogais, o y faz papel de consoante
    const yConsoante = c === 'y' && ehVogal(d) && (i === 0 || ehVogal(w[i - 1]));
    if (ehVogal(c) && !yConsoante) {
      let j = i;
      while (j < n && ehVogal(w[j]) && !(j > i && w[j] === 'y' && ehVogal(w[j + 1]))) j++;
      for (const [a, b] of nucleos(w, i, j, marcados)) partes.push({ v: true, ini: a, fim: b });
      i = j;
    } else {
      const digrafo = (d === 'h' && c !== 'h') || ('qg'.includes(c) && d === 'u' && 'eiéêí'.includes(w[i + 2] || '-'));
      const fim = i + (digrafo ? 2 : 1);
      partes.push({ v: false, ini: i, fim });
      i = fim;
    }
  }

  // his-tó-ria, á-rea, má-goa: depois da sílaba acentuada, as duas vogais finais ficam juntas
  const nuc = partes.map((p, i) => (p.v ? i : -1)).filter((i) => i >= 0);
  if (nuc.length >= 3) {
    const [p, q, r] = nuc.slice(-3).map((i) => partes[i]);
    const resto = w.slice(r.fim);
    if (q.fim === r.ini && q.fim - q.ini === 1 && r.fim - r.ini === 1 && 'iueo'.includes(w[q.ini]) && 'aeo'.includes(w[r.ini])
      && (resto === '' || resto === 's') && p.fim < q.ini && [...w.slice(p.ini, p.fim)].some((c) => TONICAS.includes(c))) {
      q.fim = r.fim;
      partes.splice(partes.indexOf(r), 1);
    }
  }

  // consoantes entre dois núcleos: a última abre a sílaba seguinte, ou as duas últimas em pr, bl, dr…
  const cortes = [0];
  let ant = -1;
  partes.forEach((p, i) => {
    if (!p.v) return;
    if (ant >= 0) {
      const m = i - ant - 1;
      let ataque = Math.min(m, 1);
      if (m >= 2) {
        const [a, b] = [partes[i - 2], partes[i - 1]].map((t) => w.slice(t.ini, t.fim));
        if (a.length === 1 && b.length === 1 && 'pbtdcgfv'.includes(a) && 'lr'.includes(b) && !(a === 'b' && SUB.test(w) && partes[i - 1].ini === 3)) ataque = 2;
      }
      cortes.push(partes[i - ataque].ini);
    }
    ant = i;
  });
  return cortes.map((c, i) => orig.slice(c, cortes[i + 1] ?? n));
}
