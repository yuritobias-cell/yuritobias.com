/* Separação de sílabas contra uma lista separada à mão (apoio/silabas.txt).
   Achou palavra errada no cifrador? Acrescente-a à lista, com os hifens certos. */
import { U, relato, mil } from './apoio/ambiente.mjs';
import fs from 'node:fs';
const { silabar } = await import(U + 'silabas.js');
const R = relato('sílabas');
const palavras = fs
  .readFileSync(new URL('./apoio/silabas.txt', import.meta.url), 'utf8')
  .split(/\s+/)
  .filter(Boolean);
for (const certa of palavras) {
  const saiu = silabar(certa.replace(/-/g, '')).join('-');
  if (saiu !== certa) R.falha('separou errado', `${certa} saiu ${saiu}`);
}
R.fim(`${mil(palavras.length)} palavras`);
