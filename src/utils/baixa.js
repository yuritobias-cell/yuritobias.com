/* Entrega um arquivo montado na página, e conta o download.

   Para a contagem vai só a extensão. O nome do arquivo fica aqui: ele diz qual foi
   a figura ou o desenho escolhido. Ver src/contagem.js. */
export function baixa(blob, nome) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nome;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
  window.contaUso?.(nome.split('.').pop());
  return 'Baixado';
}
