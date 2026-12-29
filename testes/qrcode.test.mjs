/* Gerador de QR Code: desenha o código, transforma em imagem e lê de volta com outro
   programa; o conteúdo (Wi-Fi, contato…) é relido no formato de cada um. */
import fs from 'node:fs';
import jsqr from 'jsqr';
import { Resvg } from '@resvg/resvg-js';
import { U, RAIZ, casos, relato, mil } from './apoio/ambiente.mjs';
const Q = await import(U + 'qr-arte.js');
const TOTAL = casos(120),
  R = relato('QR codes');
const sorteia = (a) => a[Math.floor(Math.random() * a.length)];
const jsQR = jsqr.default ?? jsqr;
const bas = {
  modulos: 'quadrado',
  olhos: 'quadrado',
  frente: '#1C1917',
  fundo: '#FFFFFF',
  transparente: false,
  logo: null,
  margem: 4,
  nivel: 'M',
  respiro: true,
  logoAspecto: 1,
  logoTamanho: 0.2,
  legenda: '',
};
const site = 'data:image/png;base64,' + fs.readFileSync(new URL('public/icon-192.png', RAIZ)).toString('base64');
const raster = (svg, px) => {
  const r = new Resvg(svg, { fitTo: { mode: 'width', value: px }, background: '#ffffff' }).render();
  return { data: new Uint8ClampedArray(r.pixels), w: r.width, h: r.height };
};
const le = (im) => {
  const r = jsQR(im.data, im.w, im.h, { inversionAttempts: 'attemptBoth' });
  return r ? Buffer.from(r.binaryData).toString('utf8') : null;
};
const L = 'abcdefghijklmnopqrstuvwxyzABC0123456789-_/?=&.%';
const N = ['João', 'Escola São José; 2º A', 'Rede:5G,"casa"', 'Café & Cia \\ sala', 'Ana', '😀 Matemática', 'Lab. Informática'];
const c = (k, ok, x) => {
  if (!ok) R.falha(k, x);
};
const desW = (t) => {
  const o = {};
  let s = t.slice(5),
    k = '',
    v = '',
    em = 0;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (!em) {
      if (ch === ':') em = 1;
      else if (ch === ';') break;
      else k += ch;
    } else if (ch === '\\') v += s[++i];
    else if (ch === ';') {
      o[k] = v;
      k = v = '';
      em = 0;
    } else v += ch;
  }
  return o;
};
const desV = (t) => {
  const o = {};
  for (const l of t.split('\n')) {
    const i = l.indexOf(':');
    o[l.slice(0, i).split(';')[0]] = l
      .slice(i + 1)
      .replace(/\\n/g, '\n')
      .replace(/\\([;,\\])/g, '$1');
  }
  return o;
};
for (let i = 0; i < TOTAL; i++) {
  const tipo = sorteia(['link', 'wifi', 'whatsapp', 'email', 'contato']);
  let d, ok;
  if (tipo === 'link') {
    d = {
      texto:
        sorteia(['https://', 'http://', '']) +
        'ex.com/' +
        Array.from({ length: Math.floor(Math.random() ** 2 * 420) }, () => sorteia([...L])).join(''),
    };
    if (Math.random() < 0.1) d.texto = String(Math.floor(Math.random() * 1e9));
    if (Math.random() < 0.1) d.texto = 'ATIV/L0' + Math.floor(Math.random() * 9) + '-PC';
    ok = (t) => t === d.texto;
  }
  if (tipo === 'wifi') {
    d = { rede: sorteia(N), senha: sorteia(['', 'a;b:c,"d\\', 'senha1234', 'çã 123;']), oculta: Math.random() < 0.5 };
    ok = (t) => {
      const o = desW(t);
      return (
        o.S === d.rede &&
        (o.P ?? '') === d.senha &&
        o.T === (d.senha ? 'WPA' : 'nopass') &&
        (o.H === 'true') === d.oculta &&
        t.endsWith(';;')
      );
    };
  }
  if (tipo === 'whatsapp') {
    d = {
      numero: sorteia(['(35) 91234-5678', '035912345678', '+351 912 345 678', '3534221234', '5535912345678']),
      mensagem: sorteia(['', 'Olá! Dúvida da lista 3 & 4?', 'x+1=2 #ok']),
    };
    const e = {
      '(35) 91234-5678': '5535912345678',
      '035912345678': '5535912345678',
      '+351 912 345 678': '351912345678',
      3534221234: '553534221234',
      5535912345678: '5535912345678',
    }[d.numero];
    ok = (t) => {
      const u = new URL(t);
      return u.pathname === '/' + e && (u.searchParams.get('text') ?? '') === d.mensagem;
    };
  }
  if (tipo === 'email') {
    d = { para: 'prof@escola.br', assunto: sorteia(['', 'Dúvida: lista 3?']), corpo: sorteia(['', 'Olá,\ntudo bem? a+b=c & d']) };
    ok = (t) => {
      const [a, q = ''] = t.split('?');
      const p = Object.fromEntries(
        q
          .split('&')
          .filter(Boolean)
          .map((z) => z.split('=').map(decodeURIComponent)),
      );
      return a === 'mailto:prof@escola.br' && (p.subject ?? '') === d.assunto && (p.body ?? '') === d.corpo;
    };
  }
  if (tipo === 'contato') {
    d = {
      nome: sorteia(N),
      fone: sorteia(['', '(35) 91234-5678']),
      email: sorteia(['', 'a@b.br']),
      org: sorteia(['', 'Escola; Sala, 2']),
      site: sorteia(['', 'ex.com', 'https://ex.com']),
    };
    ok = (t) => {
      const o = desV(t);
      return (
        o.FN === d.nome &&
        (o.TEL ?? '') === (d.fone ? '+5535912345678' : '') &&
        (o.ORG ?? '') === d.org &&
        (o.EMAIL ?? '') === d.email &&
        (o.URL ?? '') === (d.site ? 'https://ex.com' : '')
      );
    };
  }
  const m = Q.CONTEUDOS[tipo](d);
  const est = {
    ...bas,
    nivel: sorteia([...'LMQH']),
    modulos: sorteia(['quadrado', 'arredondado', 'ponto']),
    olhos: sorteia(['quadrado', 'arredondado', 'circular']),
    margem: sorteia([2, 4, 6]),
    legenda: sorteia(['', 'Aponte a câmera & veja <a lista>']),
    ...sorteia([
      {},
      {},
      {
        logo: site,
        logoTamanho: sorteia([0.1, 0.2, 0.25, 0.3]),
        respiro: Math.random() < 0.7,
        logoAspecto: sorteia([1, 1.8, 0.6]),
      },
    ]),
    ...sorteia([{}, { frente: '#1B4F4F', fundo: '#F8F6F1' }, { frente: '#A8442B', fundo: '#F8F6F1' }]),
  };
  const q = Q.codifica(m.texto, est),
    larg = Q.medidas(q.qr, est).largura,
    svg = Q.montaSvg(q.qr, est);
  // Basta abrir em um dos tamanhos, como quem aproxima ou afasta o celular.
  const t = [6, 4.6, 9].some((e) => le(raster(svg, Math.round(larg * e))) === m.texto);
  c('formato ' + tipo, ok(m.texto), JSON.stringify(d) + ' → ' + m.texto);
  const k = est.logo ? `imagem ${est.logoTamanho * 100}%` : 'sem imagem';
  c('não abre', t, `${k}, versão ${Q.versaoDe(q.qr)}, módulo ${est.modulos}`);
  if (q.gasto)
    c(
      'gasto até 100%',
      q.gasto.usado <= 1,
      `v${q.gasto.menor}→${q.gasto.v} ${est.logoTamanho} asp ${est.logoAspecto} ${q.gasto.usado.toFixed(2)}`,
    );
  if (/senha1234/.test(m.resumo + m.arquivo + svg)) c('senha vazou', false, m.resumo);
}
R.fim(`${mil(TOTAL)} códigos gerados e lidos de volta`);
