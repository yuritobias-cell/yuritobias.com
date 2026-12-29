/* Gabaritos das listas em HTML (src/content/listas): toda questão tem resposta,
   na ordem, e toda letra pedida no enunciado aparece no gabarito. Não refaz as
   contas; pega o esquecimento — a questão nova que ficou sem resposta. Lista
   sem gabarito não é erro, só entra na contagem do fim. */
import fs from 'node:fs';
import { RAIZ, mil, relato } from './apoio/ambiente.mjs';

const R = relato('gabaritos');
const pasta = new URL('src/content/listas/', RAIZ);
const letras = (n) => Array.from({ length: n }, (_, i) => String.fromCharCode(97 + i));

/** As letras que o enunciado pede: subitens, alternativas em grade e figuras. */
const pedidas = (enunciado) => {
  const achadas = new Set(letras(enunciado.match(/^ {3}1\. /gm)?.length ?? 0));
  const grade = enunciado.match(/<Alt[\s\S]*?<\/Alt>/g) ?? [];
  for (const g of grade) letras(g.match(/<li>/g)?.length ?? 0).forEach((l) => achadas.add(l));
  for (const m of enunciado.matchAll(/rotulo="\(?([a-z])\)/g)) achadas.add(m[1]);
  for (const m of enunciado.matchAll(/\*\*([a-z])\)\*\*/g)) achadas.add(m[1]);
  return [...achadas].sort();
};

let com = 0;
let sem = 0;
let respostas = 0;
for (const arq of fs.readdirSync(pasta).filter((f) => f.endsWith('.mdx'))) {
  const fonte = fs.readFileSync(new URL(arq, pasta), 'utf8');
  const partes = fonte.split(/^<Gabarito>$/m);
  if (partes.length === 1) {
    sem++;
    continue;
  }
  com++;
  if (partes.length > 2) R.falha('mais de um gabarito', arq);
  const [lista, resto] = partes;
  const [corpo, depois] = resto.split(/^<\/Gabarito>$/m);
  if (depois === undefined) R.falha('gabarito sem fechar', arq);
  else if (depois.trim()) R.falha('texto depois do gabarito', arq, depois.trim().slice(0, 60));

  const questoes = lista.split(/^1\. /m).slice(1);
  const chave = [...corpo.matchAll(/^ *\*\*(\d+)\.\*\* ([\s\S]*?)(?=^ *\*\*\d+\.\*\* |^ *<Figuras>|(?![\s\S]))/gm)];
  const numeros = chave.map((c) => +c[1]);
  if (numeros.join() !== questoes.map((_, i) => i + 1).join())
    R.falha('numeração do gabarito diferente da lista', arq, `${questoes.length} questões`, numeros.join(' '));

  for (const [, n, bruto] of chave) {
    const enunciado = questoes[n - 1];
    if (!enunciado) continue;
    respostas++;
    const texto = bruto.replace(/<(Frac|Raiz|Soma)/g, '#$&').replace(/<[^>]*>/g, '');
    if (!bruto.trim()) R.falha('questão sem resposta', arq, n);
    const quer = pedidas(enunciado);
    const alternativa = texto.match(/\b[Aa]lternativa ([a-z])\)/);
    if (alternativa) {
      if (!letras(9).includes(alternativa[1]) || !/^ {3}(1\. |<Alt)/m.test(enunciado)) R.falha('alternativa sem opções', arq, n);
      else if (!quer.includes(alternativa[1])) R.falha('alternativa que não existe', arq, n, alternativa[1]);
      continue;
    }
    const tem = [...texto.matchAll(/(?:^|[;.] |\n *)\(?([a-z])\)[\s\u00a0]/g)].map((m) => m[1]);
    if (tem.join() !== quer.join())
      R.falha(
        'letras do gabarito diferentes do enunciado',
        arq,
        `questão ${n}`,
        `pede ${quer.join(' ') || 'nenhuma'}`,
        `tem ${tem.join(' ') || 'nenhuma'}`,
      );
  }
}
if (com === 0) R.falha('nenhuma lista com gabarito encontrada');
R.fim(`${mil(respostas)} respostas em ${com} listas${sem ? `; ${sem} ainda sem gabarito` : ''}`);
