/* "Enquanto isso" — o que uma série nova mostra antes do primeiro material.

   No começo do ano letivo a série já tem página, mas ainda não tem lista. Em vez
   de "0 materiais disponíveis", ela aponta para o que o site já oferece sobre os
   temas daquele ano: ferramentas (abertas no ajuste certo), listas do arquivo e
   análises. A escolha é à mão, em src/data/preparo.json: o índice por assunto não
   sabe que racionalização é "número" mas não é assunto de 7º ano.

   Publicado o primeiro material, a seção some sozinha.
   Ver README, "Virada do ano letivo". */
import dados from '../data/preparo.json';
import { series, urlPdf, type Serie } from './materiais';
import { abreFerramenta } from './ferramentas';
import { analisesPublicadas } from './analises';
import { mapaDeListas, listaDe, urlLista } from './listas';

interface Entrada {
  /** Slug em ferramentas.json. */
  ferramenta?: string;
  /** Querystring ou hash que abre a ferramenta já configurada ("?tipos=eq1"). */
  ajuste?: string;
  /** "<ano>/<série>/<n>" de um material (não de prova nem de formativa). */
  material?: string;
  /** Slug em analises.json. */
  analise?: string;
  /** Troca o título que viria do manifesto. */
  titulo?: string;
  nota: string;
}

export interface ItemPreparo {
  titulo: string;
  nota: string;
  /** "Ferramenta", "Análise" ou a série de origem. */
  origem: string;
  url: string;
  acao: string;
  pdf: boolean;
}

export interface TemaPreparo {
  tema: string;
  itens: ItemPreparo[];
}

const base = (s: Serie) => `${s.ano}-${s.slug}`;
const porSerie = dados as Record<string, { tema: string; itens: Entrada[] }[]>;

const desconhecidas = Object.keys(porSerie).filter((k) => !series.some((s) => base(s) === k));
if (desconhecidas.length > 0) {
  throw new Error(`[preparo.json] série que não existe em src/data/series.json: ${desconhecidas.join(', ')}`);
}

/** A série já tem alguma coisa publicada? */
export const temMaterial = (s: Serie) => s.materiais.length + s.provas.length + s.formativas.length > 0;

/** Os temas da série com os endereços resolvidos — referência quebrada derruba o build. */
export async function preparoDaSerie(serie: Serie): Promise<TemaPreparo[]> {
  const listas = await mapaDeListas();

  const resolver = (e: Entrada, tema: string): ItemPreparo => {
    const onde = `[preparo.json] ${base(serie)}, "${tema}"`;
    const erro = (msg: string) => new Error(`${onde}: ${msg}`);

    if (e.ferramenta) {
      const { titulo, url } = abreFerramenta({ ...e, ferramenta: e.ferramenta }, onde);
      return { titulo, nota: e.nota, origem: 'Ferramenta', url, acao: 'Abrir', pdf: false };
    }

    if (e.analise) {
      const a = analisesPublicadas.find((x) => x.slug === e.analise);
      if (!a) throw erro(`análise "${e.analise}" não existe ou não está publicada`);
      return { titulo: e.titulo ?? a.titulo, nota: e.nota, origem: 'Análise', url: `/analises/${a.slug}`, acao: 'Abrir', pdf: false };
    }

    const [ano, slug, n] = (e.material ?? '').split('/');
    const s = series.find((x) => String(x.ano) === ano && x.slug === slug);
    const m = s?.materiais.find((x) => x.n === n);
    if (!s || !m) throw erro(`material "${e.material}" não encontrado (o formato é "<ano>/<série>/<n>")`);
    const lista = listaDe(listas, s, m);
    if (!lista && !m.arquivo) throw erro(`o material "${e.material}" não tem lista em HTML nem PDF`);
    return {
      titulo: e.titulo ?? lista?.data.titulo ?? m.titulo.replace(/^Para Casa — /, ''),
      nota: e.nota,
      origem: `${s.titulo} · ${s.ano}`,
      url: lista ? urlLista(lista) : urlPdf(s, m)!,
      acao: lista ? 'Ler online' : 'Baixar PDF',
      pdf: !lista,
    };
  };

  return (porSerie[base(serie)] ?? []).map(({ tema, itens }) => ({
    tema, itens: itens.map((e) => resolver(e, tema)),
  }));
}
