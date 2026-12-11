/* ==========================================================================
   VISTO POR QR — os formatos dos dois códigos, num lugar só.

   Dois QR fazem o visto (ver /visto/ e /visto/etiquetas/):
   - o da ATIVIDADE, no cabeçalho da lista impressa: um link para
     /visto/?a=<CÓDIGO>. Lido pela página, escolhe a atividade; lido pela
     câmera comum do celular, abre a página já nela.
   - o do ALUNO, no adesivo colado no caderno: ALUNO/<TURMA>/<NÚMERO>.
     Só turma e número de chamada — nenhum nome sai do aparelho do professor
     nem entra neste repositório. O nome é ligado ao número na própria página,
     e fica guardado só no navegador.

   O código do aluno usa apenas maiúsculas, dígitos e "/" de propósito: cabe no
   modo alfanumérico do QR, que gera o menor código possível (versão 1, 21×21
   módulos) — no adesivo isso vira módulos de mais de 1 mm, lidos de longe e
   com o caderno torto.

   Vanilla JS de navegador (ver o cabeçalho de matematica.js).
   ========================================================================== */

export const TURMA_RE = /^[A-Z0-9][A-Z0-9-]{0,7}$/;
export const ATIV_RE = /^[A-Z0-9][A-Z0-9._-]{0,23}$/;
export const MAX_ALUNOS = 99;

const ORIGEM = 'https://yuritobias.com';

/* "l07 pc" → "L07-PC"; "2º a" → "2A". Maiúsculas, sem acento e sem espaço:
   o mesmo código digitado de jeitos diferentes tem de cair no mesmo lugar. */
export function normaliza(texto) {
  return String(texto ?? '')
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[ºª°]/g, '')
    .trim()
    .toUpperCase()
    .replace(/\s+/g, '-');
}

export const codigoAluno = (turma, n) => `ALUNO/${turma}/${n}`;
export const linkAtividade = (cod) => `${ORIGEM}/visto/?a=${encodeURIComponent(cod)}`;

/* O que um QR lido significa: { tipo: 'aluno', turma, n }, { tipo: 'atividade', a }
   ou null (QR que não é do visto — o link de uma lista do site, por exemplo). */
export function lerCodigo(texto) {
  const t = String(texto ?? '').trim();

  const aluno = t.match(/^ALUNO\/([A-Z0-9][A-Z0-9-]{0,7})\/(\d{1,2})$/i);
  if (aluno) {
    const n = Number(aluno[2]);
    if (n >= 1 && n <= MAX_ALUNOS) return { tipo: 'aluno', turma: aluno[1].toUpperCase(), n };
    return null;
  }

  // Forma curta, para quem quiser um QR de atividade sem link.
  const curta = t.match(/^ATIV\/(.+)$/i);
  if (curta) {
    const a = normaliza(curta[1]);
    return ATIV_RE.test(a) ? { tipo: 'atividade', a } : null;
  }

  try {
    const url = new URL(t);
    const a = normaliza(url.searchParams.get('a'));
    if (/^\/visto\/?$/.test(url.pathname) && ATIV_RE.test(a)) return { tipo: 'atividade', a };
  } catch { /* não é URL */ }
  return null;
}
