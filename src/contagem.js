/* O que o site conta no GoatCounter, além das visitas. Vai no <head> de toda página,
   antes do count.js (ver README, "Contagem de uso"). Nunca conta conteúdo: só o nome
   da ferramenta e uma das ações abaixo. */
(function () {
  var ACOES = {
    imprimir: 'Impressão',
    pdf: 'Download em PDF',
    svg: 'Download em SVG',
    png: 'Download em PNG',
    json: 'Download da cópia',
    'copiar-imagem': 'Imagem copiada',
  };
  var CAMPANHA = ['utm_campaign', 'campaign', 'utm_source', 'ref', 'src', 'source'];
  var ferramenta = document.currentScript.dataset.ferramenta;
  var gc = (window.goatcounter = window.goatcounter || {});
  var dados;

  // O count.js manda o "?..." do endereço, onde ficam as escolhas da folha, o que se
  // digitou na busca e o nome da escola. Daqui só saem os parâmetros de campanha.
  function limpa(d) {
    var q = new URLSearchParams();
    new URLSearchParams(location.search).forEach(function (valor, nome) {
      if (CAMPANHA.indexOf(nome) >= 0) q.append(nome, valor);
    });
    d.q = q.toString() && '?' + q;
    if (typeof d.r === 'string' && d.r.indexOf(location.origin + '/') === 0) d.r = d.r.split(/[?#]/)[0];
    return d;
  }
  Object.defineProperty(gc, 'get_data', {
    get: function () { return dados; },
    set: function (original) { dados = function (v) { return limpa(original(v)); }; },
  });

  // Sem rede ou com bloqueador, não há contador: a impressão e o download seguem iguais.
  function conta(evento) {
    try { if (window.goatcounter.count) window.goatcounter.count(evento); } catch (e) { /* não contou */ }
  }

  window.contaUso = function (acao) {
    if (!ferramenta || !Object.prototype.hasOwnProperty.call(ACOES, acao)) return;
    conta({
      path: 'uso/' + acao + '/' + ferramenta,
      title: ACOES[acao] + ': ' + ferramenta,
      referrer: '',
      event: true,
    });
  };

  // Vale para o botão da página e para o Ctrl+P.
  window.addEventListener('beforeprint', function () { window.contaUso('imprimir'); });

  // PDFs dos materiais. O arquivo montado na página (blob:) é contado por utils/baixa.js.
  document.addEventListener('click', function (e) {
    var link = e.target.closest && e.target.closest('a[download]');
    var href = link && link.getAttribute('href');
    if (!href || /^(blob|data):/.test(href)) return;
    conta({ path: 'download-' + href.split('/').pop(), title: 'Download: ' + href, event: true });
  });
})();
