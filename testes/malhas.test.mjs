/* Malhas: toda combinação de tipo e opções. Nada pode sair da margem ou do quadro,
   nem os números se encostarem. */
import { U, relato, mil } from './apoio/ambiente.mjs';
const M = await import(U + 'malhas.js'),
  P = await import(U + 'pdf.js');
const R = relato('malhas');
const PAD = {
  passo: 0.5,
  traco: 'medio',
  cor: 'cinza',
  moldura: true,
  paisagem: false,
  quadros: 1,
  letras: true,
  linhas: 0,
  quadrantes: '4',
  numeros: 'todos',
  divisoes: '1',
  escola: '',
  titulo: '',
  ident: true,
  regua: false,
};
let n = 0;
const marca = R.falha;
for (const tipo of Object.keys(M.TIPOS))
  for (const passo of [0.25, 0.35, 0.5, 0.7, 1, 1.45, 2, 2.5])
    for (const paisagem of [false, true])
      for (const quadros of [1, 2, 4, 6])
        for (const quadrantes of ['1', '4'])
          for (const numeros of ['todos', 'origem', 'nenhum'])
            for (const [linhas, escola, titulo, ident, regua] of [
              [0, '', '', false, false],
              [0, '', '', true, false],
              [
                12,
                'Escola Estadual de Nome Bastante Comprido para Testar a Quebra',
                'Título também comprido, com acentuação e mais palavras do que cabem em uma linha da folha',
                true,
                true,
              ],
            ])
              for (const divisoes of tipo === 'reta' ? ['1', '3', '10'] : ['1']) {
                const id = `${tipo} p${passo} ${paisagem ? 'pais' : 'ret'} q${quadros} quad${quadrantes} ${numeros} l${linhas} d${divisoes}`;
                n++;
                try {
                  const f = M.folhaDeMalha(tipo, {
                    ...PAD,
                    passo,
                    paisagem,
                    quadros,
                    quadrantes,
                    numeros,
                    linhas,
                    escola,
                    titulo,
                    ident,
                    regua,
                    divisoes,
                  });
                  const [W, H] = paisagem ? [297, 210] : [210, 297];
                  let x0 = 1e9,
                    y0 = 1e9,
                    x1 = -1e9,
                    y1 = -1e9,
                    nan = false;
                  const v = (x, y) => {
                    if (!Number.isFinite(x) || !Number.isFinite(y)) nan = true;
                    x0 = Math.min(x0, x);
                    x1 = Math.max(x1, x);
                    y0 = Math.min(y0, y);
                    y1 = Math.max(y1, y);
                  };
                  for (const it of f.itens) {
                    if (it.t === 'segs')
                      it.segs.forEach(([a, b, c, d]) => {
                        v(a, b);
                        v(c, d);
                      });
                    else if (it.t === 'text') {
                      const w = P.larguraTexto(it.txt, it.bold) * it.size,
                        a = it.ancora === 'middle' ? it.x - w / 2 : it.ancora === 'end' ? it.x - w : it.x;
                      v(a, it.y - it.size * 0.75);
                      v(a + w, it.y + it.size * 0.2);
                    } else if (it.fill !== '#ffffff') (it.pts || [it.a, it.b]).forEach((p) => v(...p));
                  }
                  if (nan) marca('NaN', id);
                  if (f.cabe && (x0 < 9.4 || y0 < 9.4 || x1 > W - 9.4 || y1 > H - 9.4))
                    marca('fora', `${id} [${[x0, y0, x1, y1].map((z) => z.toFixed(1))}]`);
                  if (f.cabe) {
                    const [qx, qy, qw, qh] = f.quadro;
                    const cx = [];
                    let e = [1e9, 1e9, -1e9, -1e9];
                    const u = (x, y) => {
                      e = [Math.min(e[0], x), Math.min(e[1], y), Math.max(e[2], x), Math.max(e[3], y)];
                    };
                    for (const it of f.malha) {
                      if (it.t === 'segs')
                        it.segs.forEach(([a, b, c, d]) => {
                          u(a, b);
                          u(c, d);
                        });
                      else if (it.t === 'text') {
                        const w = P.larguraTexto(it.txt, it.bold) * it.size,
                          a = it.ancora === 'middle' ? it.x - w / 2 : it.ancora === 'end' ? it.x - w : it.x;
                        const r = [a, it.y - it.size * 0.72, a + w, it.y];
                        u(r[0], r[1]);
                        u(r[2], r[3]);
                        cx.push([r, it.txt]);
                      } else if (it.fill !== '#ffffff') it.pts.forEach((p) => u(...p));
                    }
                    if (e[0] < qx - 0.6 || e[1] < qy - 0.6 || e[2] > qx + qw + 0.6 || e[3] > qy + qh + 0.6)
                      marca(
                        'sai do quadro',
                        `${id} sobra ${[qx - e[0], qy - e[1], e[2] - qx - qw, e[3] - qy - qh].map((z) => z.toFixed(1))}`,
                      );
                    cx.sort((a, b) => a[0][0] - b[0][0]);
                    let bate = null;
                    for (let i = 0; i < cx.length && !bate; i++)
                      for (let j = i + 1; j < cx.length && cx[j][0][0] < cx[i][0][2] - 0.02; j++)
                        if (cx[i][0][1] < cx[j][0][3] - 0.02 && cx[j][0][1] < cx[i][0][3] - 0.02) {
                          bate = [cx[i][1], cx[j][1]];
                          break;
                        }
                    if (bate) marca('encosta', `${id} ${bate.join('/')}`);
                  }
                } catch (e) {
                  marca('erro', id + ' ' + e.message);
                }
              }
R.fim(`${mil(n)} folhas`);
