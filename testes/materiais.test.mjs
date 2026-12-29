/* PDFs dos materiais: todo arquivo citado existe, é mesmo um PDF, e o mesmo arquivo não
   está publicado com dois títulos — foi assim que uma prova saiu com o PDF de outra
   atividade. O mesmo PDF em duas séries é permitido, mas acima
   de 2 MB ele fica numa pasta só e a segunda série o cita com `pasta`. */
import fs from 'node:fs';
import { createHash } from 'node:crypto';
import { RAIZ, relato, mil } from './apoio/ambiente.mjs';

const R = relato('materiais');
const json = (caminho) => JSON.parse(fs.readFileSync(new URL(caminho, RAIZ), 'utf8'));
const porConteudo = new Map();
let total = 0;

for (const s of json('src/data/series.json')) {
  const pasta = s.pastaPdf ?? `${s.ano}/${s.slug}`;
  for (const tipo of ['', '-provas', '-formativas']) {
    const dados = `src/data/materiais/${s.ano}-${s.slug}${tipo}.json`;
    if (!fs.existsSync(new URL(dados, RAIZ))) continue;
    for (const m of json(dados)) {
      for (const [campo, arquivo, outra] of [
        ['arquivo', m.arquivo, m.pasta],
        ['gabarito', m.gabarito],
      ]) {
        if (!arquivo) continue;
        total++;
        const onde = `${s.ano} ${s.titulo}, "${m.titulo}" (${arquivo})`;
        const caminho = new URL(`public/materiais/${outra ?? pasta}/${encodeURIComponent(arquivo)}`, RAIZ);
        if (!fs.existsSync(caminho)) {
          R.falha('arquivo não existe', onde);
          continue;
        }
        const bytes = fs.readFileSync(caminho);
        if (bytes.subarray(0, 5).toString() !== '%PDF-') R.falha('não é um PDF', onde);
        const titulo = `${campo}: ${m.titulo}`;
        const chave = createHash('sha1').update(bytes).digest('hex');
        const outro = porConteudo.get(chave);
        if (outro && outro.titulo !== titulo) R.falha('mesmo PDF com títulos diferentes', `${outro.onde} e ${onde}`);
        else if (outro && outro.href !== caminho.href && bytes.length > 2e6)
          R.falha('PDF grande publicado duas vezes', `${outro.onde} e ${onde}`);
        porConteudo.set(chave, outro ?? { titulo, onde, href: caminho.href });
      }
    }
  }
}
R.fim(`${mil(total)} PDFs citados`);
