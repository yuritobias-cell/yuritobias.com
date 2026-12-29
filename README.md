# yuritobias.com

Site pessoal de Yuri Tobias — professor de matemática (Escola SESI Poços de Caldas) e analista de dados educacionais (Secretaria Municipal de Educação de Poços de Caldas).

Reúne materiais didáticos por série — em PDF e, aos poucos, em HTML —, ferramentas interativas para sala de aula, análises de dados educacionais, cursos em vídeo e blog, com busca e índice por assunto em todo o conteúdo.

A home é a vitrine do que existe no site: os últimos materiais publicados (pela `data` de
cada um), três ferramentas em destaque e a análise mais recente — tudo derivado dos mesmos
manifestos que dirigem as páginas internas, sem nada catalogado à mão. A apresentação
pessoal mora em `/sobre`.

## Stack

- [Astro 7](https://astro.build) — site estático (+ MDX nos posts com componentes)
- [Tailwind CSS 4](https://tailwindcss.com) — tema central em `src/styles/global.css` (bloco `@theme`)
- [Chart.js](https://www.chartjs.org) e [Observable Plot](https://observablehq.com/plot/) — gráficos (empacotados, sem CDN)
- [three.js](https://threejs.org) — o 3D do Simulador de Poliedros e do Princípio de Cavalieri (empacotado, sem CDN; só essas páginas o carregam)
- Fontes auto-hospedadas em `public/fonts/` (subset latino; `@font-face` em `src/styles/global.css`): IBM Plex Sans e Playfair Display variáveis, IBM Plex Mono em três pesos para as ferramentas — sem requisições ao Google Fonts
- Busca própria: índice estático gerado no build (`/busca-index.json`) e filtrado no
  navegador — sem motor de busca de terceiros e sem mandar a consulta para lugar nenhum
- Service worker (offline) gerado no build: template em `src/sw.js`, precache derivado
  das páginas de `src/pages/ferramentas/` pela integração em `astro.config.mjs`
  (mais a busca e o índice dela) — junto com o CSS e o JS que essas páginas carregam,
  seguidos pelos `import`, e as fontes: ferramenta nunca visitada também abre offline
- Links internos com barra final (`/sobre/`) postos no build pela integração
  `barrasFinais` de `astro.config.mjs`: o código pode escrever `/sobre`, e o HTML
  publicado sai sem o redirecionamento 301 que o GitHub Pages faria a cada clique
- Deploy automático no GitHub Pages via Actions (push na `main`)
- Analytics: GoatCounter (visitas, downloads de PDF e uso das ferramentas; ver "Contagem de uso")

## Comandos

| Comando           | Ação                                       |
| :---------------- | :----------------------------------------- |
| `npm install`     | Instala as dependências                     |
| `npm run dev`     | Servidor local em `localhost:4321`          |
| `npm run build`   | Gera o site estático em `./dist/`           |
| `npm run preview` | Pré-visualiza o build localmente            |

## Estrutura

```text
src/
├── assets/og/       # fontes TTF usadas só na geração das imagens Open Graph
├── data/
│   ├── series.json               # manifesto das séries (ativas e arquivadas) — dirige /materiais
│   ├── materiais/<ano>-<slug>.json   # materiais de cada série (+ <ano>-<slug>-provas.json)
│   ├── preparo.json              # temas e links das turmas que ainda não têm material
│   ├── analises.json             # manifesto das análises — dirige /analises
│   ├── ferramentas.json          # manifesto das ferramentas — dirige /ferramentas e a busca
│   ├── sinonimos.json            # palavras que a busca trata como iguais
│   ├── assuntos.json             # manifesto dos assuntos — dirige /assuntos
│   └── ...                       # curso FET + dados de posts (enem/)
├── content/
│   ├── blog/                     # Posts do blog (.md ou .mdx com frontmatter)
│   └── listas/                   # listas de exercícios em HTML (.mdx), ligadas ao JSON da série
├── components/      # Componentes compartilhados (GraficoDistribuicao, ListaPosts, Tags)
│   └── mat/                      # notação e figuras das listas (Frac, Raiz, TriRet, Alt, Formula)
├── utils/           # Utilitários do build em .ts (slug de tags, tempo de leitura, imagens OG)
│   ├── baixa.js                  # entrega o arquivo montado na página e conta o download
│   ├── busca.ts                  # monta o índice da busca a partir dos manifestos
│   ├── procura.js                # motor da busca: plural, sinônimo, erro de digitação e ordem
│   ├── assuntos.ts               # cruza materiais, ferramentas e análises por assunto
│   ├── listas.ts                 # liga cada lista em HTML ao material do JSON da série
│   ├── matematica.js             # núcleo das ferramentas geradoras: sorteio com semente, racionais exatos e tipografia
│   ├── inteiros-fracoes.js       # as questões do gerador-inteiros-e-fracoes: a conta como árvore e o gabarito linha a linha
│   ├── proporcao.js              # as questões do gerador-regra-de-tres-e-porcentagem, com a tabela das grandezas
│   ├── intervalos.js             # conjunto solução em ℝ + reta numérica (inequações)
│   ├── estado.js                 # a lista gerada na URL: configuração + semente, permalink e QR
│   ├── qr.js                     # o QR do permalink, desenhado em SVG para a folha
│   ├── qr-arte.js                # o gerador-qrcode: conteúdos, desenho, folha A4 e teste de leitura
│   ├── silabas.js                # separação silábica do português, usada pelo cifrador
│   ├── cifras.js                 # as cifras do cifrador-silabico: cada uma devolve a ficha em dados
│   ├── grupos.js                 # leitura da lista da turma e sorteio do sorteador-grupos
│   ├── funcoes.js                # as famílias do explorador-de-funcoes e a análise exata de cada uma
│   ├── plano.js                  # o plano cartesiano do explorador, da circunferência e de reta-e-circunferencia, em SVG
│   ├── trigonometria.js          # ângulos, valores exatos, equações e desafios da circunferencia-trigonometrica
│   ├── circunferencia.js         # os desenhos dela: a circunferência, o gráfico e a folha para completar
│   ├── monty.js                  # o jogo do monty-hall: a rodada, os cinco apresentadores e as probabilidades exatas
│   ├── monty-figuras.js          # os desenhos dele: árvore, gráfico das frequências, pontos da turma e folha
│   ├── estatistica.js            # leitura dos dados e as medidas de media-mediana-e-desvio, com as contas passo a passo
│   ├── estatistica-questoes.js   # as questões dela: o desafio da tela e a folha para imprimir
│   ├── estatistica-figuras.js    # o gráfico de pontos, o mesmo na tela, na imagem e no papel
│   ├── fracoes.js                # frações exatas de BigInt, da estatística e da geometria analítica
│   ├── analitica.js              # as contas de reta-e-circunferencia: equações, distâncias, posições e a leitura do que se digita
│   ├── analitica-cenas.js        # o que cada aba dela mostra no plano, na leitura ao lado e nas contas
│   ├── analitica-questoes.js     # as questões dela: o desafio da tela e a folha para imprimir
│   ├── analitica-figuras.js      # retas, circunferências e pontos no plano de plano.js
│   ├── transformacoes.js         # transformacoes-geometricas: as quatro regras, os textos, o desenho e o link
│   ├── angulos.js                # angulos-circunferencia: os cinco ângulos, a conta, o desenho e o link
│   ├── corrida.js                # corrida-ao-20: as regras, a vez do computador, a análise, o registro e o link
│   ├── chuva.js                  # pluviometria-biomas: a chuva de cada bioma, a fonte, os textos e o link
│   ├── senhas.js                 # testador-senhas: a fila de senhas, a busca, os tempos por extenso e o link
│   ├── poliedros.js              # geometria do simulador de poliedros: sólidos, planificação, teste do segmento
│   ├── poliedros-catalogo.js     # os sólidos do simulador: nomes, textos e parâmetros
│   ├── poliedros-painel.js       # simulador-poliedros: contas, medidas, frases e endereço
│   ├── cavalieri.js              # os pares do Princípio de Cavalieri, descritos pelas seções horizontais
│   ├── planificacao.js           # a rede pronta para o papel: dobras, cortes e abas de colagem
│   ├── malhas.js                 # as folhas de malhas-para-imprimir: cada tipo de malha, em milímetros
│   ├── redondos.js               # cilindro, cone, tronco de cone e esfera em gomos: a planificação e as medidas
│   ├── redes-cubo.js             # os 35 hexaminós e quais deles são as 11 planificações do cubo
│   ├── folha-planificacao.js     # a folha A4 de uma planificação (cabeçalho, escala, abas numeradas, respostas)
│   ├── pdf.js                    # PDF vetorial mínimo escrito à mão (e o SVG do mesmo desenho)
│   ├── desenhos-cartesianos.js   # os desenhos secretos do plano cartesiano (traços de pontos inteiros)
│   ├── folha-cartesiana.js       # a folha A4 do desenho secreto: plano, lista de coordenadas e gabarito
│   └── folha.js                  # folha A4, gabarito, versões A–H e chips dos controles
├── contagem.js      # o que o site conta no GoatCounter; vai no <head> de toda página
├── layouts/         # Layout base (nav, meta tags, OG, analytics, rodapé)
├── pages/
│   ├── index.astro               # home: últimos materiais, vitrine de ferramentas e última análise
│   ├── sobre.astro               # a biografia e o JSON-LD do perfil
│   ├── materiais/[serie].astro   # página única para 9ano / 1em / 2em
│   ├── materiais/[serie]/[lista].astro  # uma lista de exercícios em HTML
│   ├── ferramentas/              # ferramentas interativas (uma página autocontida cada)
│   ├── analises/                 # índice + capa [slug] de cada análise
│   ├── cursos/                   # cursos em vídeo (dados em src/data)
│   ├── blog/                     # índice + [slug] + tag/[tag] (drafts não são publicados)
│   ├── assuntos/                 # índice por assunto: índice + [slug] de cada assunto
│   ├── busca.astro               # busca do site + busca-index.json.ts (o índice)
│   ├── para-professores.astro    # convite de uso, licença em português claro e como citar
│   └── og.png.ts, og/[slug].png.ts, og/analises/[slug].png.ts,
│       og/ferramentas/[slug].png.ts   # imagens Open Graph geradas no build (satori + resvg)
└── styles/
    ├── global.css                # @theme com cores e fontes do site
    ├── matematica.css            # fração e radical em HTML/CSS — ferramentas e listas
    └── ferramenta-folha.css      # chrome comum das ferramentas que imprimem folha (.ff-root)
public/materiais/<serie>/         # PDFs servidos para download
public/exemplos/<serie>/          # PDFs de /exemplos (página oculta, ver abaixo)
public/analises/paineis/          # painéis HTML autocontidos das análises
testes/                           # conferência das ferramentas, dos PDFs e dos links (ver "Testes")
```

## Ferramentas

Cada ferramenta é uma página autocontida em `src/pages/ferramentas/`, com o próprio HTML,
CSS e JS — e uma entrada em `src/data/ferramentas.json` (`tipo` define a seção: `suporte`
ou `simulacoes`; `assunto` é a etiqueta do cartão). Essa entrada alimenta o índice e a
busca ao mesmo tempo, e o build **falha** se a página existir sem entrada no manifesto,
ou o contrário. O service worker precacheia as ferramentas sozinho, a partir dos arquivos
da pasta; nada a registrar à mão.

```json
{ "slug": "gerador-funcoes", "titulo": "Gerador de Funções", "assunto": "Álgebra",
  "tipo": "suporte", "descricao": "Descrição curta — vai para o cartão e para a busca.",
  "termos": "palavras que só a busca lê, separadas por vírgula (opcional)",
  "assuntos": ["funcoes", "algebra"], "destaque": true }
```

Cada ferramenta ganha também a **própria imagem Open Graph**, gerada no build a partir do
manifesto (`src/pages/og/ferramentas/[slug].png.ts`, kicker `FERRAMENTA · <assunto>`), para
que o link compartilhado num grupo de professores mostre o nome da ferramenta em vez do
cartão genérico do site. O `Layout` deduz o endereço da imagem pelo próprio caminho da
página — não há `ogImage` repetido em cada página, e ferramenta nova já nasce com o cartão
certo.

A `descricao` do manifesto vale também como `<meta name="description">` da página, a menos
que ela passe uma `description` própria ao `Layout`. O Google corta perto de 160 letras: se a
`descricao` passar disso, escreva a `description` curta. `npm run links` avisa quando uma
descrição está longa ou um título se repete, sem impedir a publicação.

`"destaque": true` põe a ferramenta na vitrine da home (as três primeiras marcadas, na
ordem do manifesto). Qual ferramenta aparece lá é decisão de catálogo, não de página — e o
build falha se nenhuma estiver marcada, porque a seção ficaria vazia.

`assunto` (singular) é a etiqueta do cartão; `assuntos` (plural) é a que entra no
índice por assunto — ver a seção abaixo.

As **geradoras de lista** (`gerador-inteiros-e-fracoes`, `gerador-regra-de-tres-e-porcentagem`,
`gerador-equacoes`, `gerador-sistemas`,
`gerador-progressoes`, `gerador-fatoracao`) são a exceção à regra do
"JS próprio por página": elas compartilham estes arquivos, porque um bug no renderizador de
fração não deve precisar de correção em dois lugares. O `explorador-de-funcoes` também
importa `matematica.js` — é dele que vêm as raízes exatas, com radical simplificado, em vez
do decimal arredondado.

| Arquivo | O que traz |
| :--- | :--- |
| `src/utils/matematica.js` | Sorteios, racionais exatos (`rac`, `rSoma`, …), radicais simplificados e a tipografia da matemática em HTML — fração empilhada e radical com barra, **sem KaTeX nem MathJax** |
| `src/utils/equacoes.js` | Só do `gerador-equacoes`: as famílias de questão, com enunciado, resposta e passos do gabarito. Sem DOM — dá para testar no Node |
| `src/utils/sistemas.js` | O mesmo para o `gerador-sistemas`, mais o desenho das retas (a malha da folha do aluno e o esboço do gabarito) em SVG |
| `src/utils/progressoes.js` | O mesmo para o `gerador-progressoes`: cada família é uma progressão (PA ou PG) com um tipo de questão |
| `src/utils/fatoracao.js` | O mesmo para o `gerador-fatoracao`: o motor de polinômios, as fábricas de fatores (um caso cada) e os tipos de questão |
| `src/utils/inteiros-fracoes.js` | O mesmo para o `gerador-inteiros-e-fracoes`: cada tipo tem uma fábrica para inteiros (`int`) e outra para frações (`frac`) |
| `src/utils/proporcao.js` | O mesmo para o `gerador-regra-de-tres-e-porcentagem`: cada tipo é uma lista de moldes de problema, e a regra de três monta a tabela e a proporção sozinha |
| `src/utils/intervalos.js` | Conjunto solução como lista de intervalos, notação por compreensão e a reta numérica em SVG |
| `src/utils/folha.js` | Cabeçalho, folha do aluno, gabarito, versões A–H, distribuição das questões entre os tipos e o comportamento dos chips |
| `src/utils/trocas.js` | O botão de trocar uma questão só: sorteia a substituta, guarda as trocas e as desfaz |
| `src/utils/estado.js` | A lista gerada na URL: configuração, semente, permalink e o QR da folha (ver "A lista tem endereço") |
| `src/styles/ferramenta-folha.css` | Todo o visual comum, escopado em `.ff-root` — barra de controles, folha A4 e as regras de `@media print` |
| `src/styles/matematica.css` | Fração empilhada, radical com barra e a serifada da matemática — usadas também pelas listas em HTML |

São `.js`, e não `.ts`, de propósito: rodam no navegador, importados pelos `<script>` das
páginas. Os `.ts` da mesma pasta rodam no build e são checados pelo `astro check`.

O `simulador-poliedros` também tira a lógica da página: a geometria fica em
`src/utils/poliedros.js` (sem three.js e sem DOM — dá para testar no Node) e os sólidos em
`src/utils/poliedros-catalogo.js`. Sólido novo é uma entrada no catálogo: os vértices (o casco
convexo acha as faces sozinho) ou uma construção (`prisma`, `piramide`, `tronco`, `poePontas`),
mais nome, resumo e legenda. A planificação não é desenhada à mão — sai de uma árvore das
faces escolhida entre várias candidatas por não ter sobreposição no plano. A escolha é
sempre a mesma: o embaralhamento é próprio (`embaralha`), porque `sort` com comparador sorteado dava
redes diferentes a cada visita no Chrome. As contas, as frases do teste do segmento e o endereço
ficam em `poliedros-painel.js`. No celular o sólido gruda no alto da tela enquanto se mexe nos
cartões, e um dedo na vertical rola a página (`touch-action: pan-y`); na horizontal, gira.

`principio-de-cavalieri` descreve cada sólido pelas **seções horizontais**, em
`src/utils/cavalieri.js`: `secao(z, d)` devolve o contorno de fora e o de dentro (o furo da
anticlepsidra) na altura `z`, com a deformação `d` do cenário, e `area(z, d)` a conta exata. A
malha 3D, as fatias, o corte, as seções vistas de cima e o gráfico área × altura saem todos
dessa mesma função — par novo é uma entrada em `CENARIOS`. No mesmo arquivo ficam as frases,
a conta da área e o endereço. O plano anda de 1% em 1% da altura: é o que faz a área ser um
número exato vezes π. Na vista de cima o `y` não troca de sinal, senão ela sai espelhada em
relação ao 3D. No celular, o dedo que pega o plano fica com ele; em qualquer outro ponto do
desenho, na vertical, rola a página.

`planificacoes-para-imprimir` usa o mesmo catálogo e a mesma rede (`planificacao.js`, que
o simulador também importa). Cada folha é uma lista de itens em milímetros montada por
`folha-planificacao.js`; `pdf.js` transforma essa lista em SVG (a pré-visualização, a
impressão e o download SVG) ou em PDF — escrito à mão, com a Helvetica padrão do PDF e
codificação WinAnsi, sem biblioteca. O que aparece na tela é exatamente o que sai no arquivo.
A aresta com aba é dobra, não corte (`vincosDeAba`), e a aba é escolhida para caber na face em
que será colada. Os corpos redondos ficam em `redondos.js`, porque não são poliedros: cada um
devolve as peças prontas e as fórmulas de área e volume. `redes-cubo.js` dobra cada hexaminó para
saber se ele fecha o cubo — é daí que saem as 11 planificações e o "Monta ou não monta?".

`malhas-para-imprimir` também: `malhas.js` monta a folha (cabeçalho, quadros, linhas para
escrever) e cada tipo de malha é uma entrada em `TIPOS`, com a função que o desenha no espaço
livre. Pontos e linhas vão agrupados num item `segs`, que continua vetor na impressão — um
`<pattern>` de SVG o Chrome imprime como imagem de baixa resolução.

`cifrador-silabico` é o Cifrador de Mensagens; o endereço ficou o antigo para não quebrar links.
Cifra nova é uma entrada em `CIFRAS`, em `cifras.js`: a função `cifra(o)` devolve os blocos da
ficha, a chave e a regra, e a página só desenha. A separação de sílabas (`silabas.js`) é por
regras, com uma lista curta de exceções; na página, `|` corrige o que escapar. O texto da
mensagem vai no link depois do `#`, que o navegador não envia ao servidor.

`sorteador-grupos` guarda as turmas só no `localStorage` (`sorteador:turmas`), e por isso não tem
link que as leve: a cópia em arquivo faz esse papel. O sorteio fica em `grupos.js`, sem DOM. Sem
histórico, ele sorteia até as regras valerem, e toda divisão válida tem a mesma chance; com duplas
a evitar, melhora um sorteio por trocas. Campo novo da turma entra em `TURMA_NOVA`, e
`limpaTurma()` completa as turmas antigas.

`explorador-de-funcoes` separa a conta do desenho. Família nova é uma entrada em `FAMILIAS`, em
`funcoes.js`: os coeficientes, a lei, o valor exato e os fatos (domínio, zeros, vértice,
assíntotas); crescimento, sinal, tabela, desafio e link saem dali. O plano é um texto SVG feito por
`plano.js`, o mesmo na tela, na imagem baixada e no papel. O estado inteiro vai no link depois do `#`.

`circunferencia-trigonometrica` segue a mesma divisão: a conta em `trigonometria.js`, o desenho em
`circunferencia.js`. O ângulo é guardado em graus, como racional, porque assim todo múltiplo de π é
exato; só o que foi digitado em radianos sem π (2 rad) vira aproximação. Os valores exatos saem de
tabelas de 15 em 15 graus. A folha para completar é montada em milímetros, com os números em HTML
sobre o SVG, para a fração sair empilhada.

`monty-hall` joga de verdade: a tela, a simulação e o desafio chamam a mesma `rodada` de `monty.js`,
que esconde o carro, escolhe, abre portas e decide. As probabilidades exatas são outra conta, no mesmo
arquivo, e só aparecem quando o usuário pede. Apresentador novo é uma entrada em `APRESENTADORES`, com
o que ele faz em `apresenta` e a chance em `chances`, `depois`, `caminhos` e `aberturas`. O registro
das rodadas e os grupos da turma ficam só no navegador.

`media-mediana-e-desvio` guarda cada dado como inteiro, em milésimos, e as medidas como frações exatas de
`BigInt`: só `escreve()` arredonda, e avisa com "≈". Um conjunto digitado à mão vai no link depois do `#`; os
nomes dos conjuntos não vão, porque podem ser de alunos. Tipo novo de questão é uma entrada em `TIPOS`, em
`estatistica-questoes.js`, e serve ao desafio e à folha; precisa do par em `RESOLVE`, no
`testes/estatistica.test.mjs`, que resolve a questão pelo enunciado. Frase nova do verdadeiro ou falso é uma
entrada em `FRASES`, com o par em `FRASE` no teste.

`reta-e-circunferencia` guarda ponto como par de frações, reta como os inteiros de ax + by + c = 0 e
circunferência como o centro e o **quadrado** do raio, que é racional mesmo quando o raio é √5. Distâncias e
interseções saem como p + q√r. Resposta em forma de equação é lida por `leEquacao`, que aceita qualquer forma
equivalente. Aba nova é uma entrada em `CENAS`, em `analitica-cenas.js`. Tipo novo de questão é uma entrada em
`TIPOS`, em `analitica-questoes.js`, com o par em `RESOLVE`, no `testes/analitica.test.mjs`; frase nova do
verdadeiro ou falso é uma entrada em `FRASES`, com o par em `FRASE` no teste.

`transformacoes-geometricas` guarda a figura e as escolhas num objeto só (`novo()`, em `transformacoes.js`), e
tudo sai dele: imagem, regra, medidas, desenho e link. Durante o arraste a escala do plano só diminui, e em
torno do dedo; ela se ajusta de novo ao soltar. Espelho novo é uma entrada em `EIXOS`, com o par em `RETA`, no
`testes/transformacoes.test.mjs`; figura pronta é uma entrada em `FIGURAS`, com o botão na página.

`angulos-circunferencia` segue o mesmo molde, em `angulos.js`. Todo ponto da circunferência fica em grau inteiro:
assim os arcos são inteiros, a metade termina em ,0 ou ,5 e a conta escrita fecha. No excêntrico exterior, quem
cede é o vértice V, que sai do lugar 1 ou 2 px para o segundo ponto de cada secante também cair num grau
inteiro; a até 3° da tangência, a reta vira tangente. A figura de abertura de cada aba fica em `novo()`.

`corrida-ao-20` tem as regras em `corrida.js`. Quem põe o computador para jogar é só a `mesa()`: partida nova
desliga o relógio da anterior, senão a jogada atrasada cairia na vez do aluno. O registro das partidas fica no
aparelho de quem joga (`localStorage`), e o link leva só a configuração, sem o registro e sem a análise aberta.

`pluviometria-biomas` tem os números e a fonte em `chuva.js`. Os totais do ano estão escritos no documento do
MapBiomas Atmosfera; os meses foram medidos nas barras do gráfico, com erro de cerca de 1 mm. As alturas medidas
ficam em `testes/chuva.test.mjs`, que refaz cada valor e cada afirmação dos textos. Para atualizar os dados,
troque juntos os números, a `FONTE` (com a data de acesso) e as medidas do teste.

`testador-senhas` tem a fila, a busca e os textos em `senhas.js`. A busca é função do tempo (velocidade × segundos),
por isso dá o mesmo resultado em qualquer aparelho, e as opções ficam travadas enquanto ela corre. O link leva o
conjunto, o tamanho, a velocidade e o limite, **nunca a senha**: o teste acusa se ela aparecer ali. Na página se diz
"senhas possíveis", e não "combinações", porque a ordem importa e os símbolos se repetem.

`desenhos-no-plano-cartesiano` segue o mesmo caminho: `folha-cartesiana.js` monta a folha e
`pdf.js` a desenha. Desenho novo é uma entrada em `desenhos-cartesianos.js` — traços de pontos
inteiros no 1º quadrante e um `tema` da lista `TEMAS`, que alimenta o filtro do painel; os
quatro quadrantes (translação inteira para a origem) e as coordenadas com meios (tudo dividido
por 2) saem desses mesmos pontos, e o nível e a ordem do catálogo vêm da contagem de pontos.

Tipo novo no `gerador-equacoes` é uma função que devolve `questao(...)` e uma entrada em
`FAMILIAS`, mais o chip na página. O nível introdutório chega em `opts.basico`; no nível
padrão, não acrescente sorteios às famílias que já existem, ou as listas antigas mudam.

No `gerador-sistemas` é igual, com o nível em `cfg.basico`. Lá a família também declara as
classificações que sabe gerar (`casos`; `null` quando o filtro não se aplica), e a questão que
tem desenho leva um `graf`. Molde de problema novo entra em `MOLDES_CLASSICOS` ou `MOLDES_TRES`:
um a mais no mesmo conjunto muda o sorteio, então só vale a pena antes de divulgar listas dele.

No `gerador-progressoes`, a chave da família é `progressão-tipo` (`pa-termo`, `pg-diz`) e o que ela
declara são as razões que sabe gerar (`razoes`; `null` quando o filtro não se aplica). Vale a mesma
regra dos moldes: os de `MOLDES` ficam como estão, e problema novo entra em `MOLDES_MAIS`.

No `gerador-fatoracao` a questão cruza duas listas: o que ela pede (`FAMILIAS`) e o caso
(`FABRICA`, que devolve fatores prontos para multiplicar). Caso novo é uma fábrica, mais o chip; o
tipo declara em `casos` os que sabe usar.

No `gerador-inteiros-e-fracoes` a conta é uma árvore (`S` soma, `P` produto, `W` potência, `G`
parênteses), e dela saem o enunciado, a resposta e cada linha do gabarito, uma operação por vez. Tipo
novo é uma entrada em `FAMILIAS` com `int`, `frac` ou os dois; expressão nova é um modelo a mais em
`exprInt` ou `exprFrac`, e `cabe()` recusa a que sair feia. `cfg.regra` só acrescenta notas: não pode
sortear nada, ou o link deixaria de devolver a mesma lista.

No `gerador-regra-de-tres-e-porcentagem` cada tipo é uma lista de moldes. Problema novo de regra de
três é uma função em `DIRETAS`, `INVERSAS` ou `COMPOSTAS` que devolve o texto, a grandeza pedida (`x`)
e as `outras`, com `inv: true` nas inversas e o `porque`; tabela, proporção e contas do gabarito saem
de `regra3`. Molde novo precisa do par dele em `testes/proporcao.test.mjs`, que refaz a conta a partir
do enunciado: sem ele, o teste acusa "molde sem conferência".

O botão de trocar uma questão é de `trocas.js`. A substituta é do mesmo tipo e depende só da
semente, da posição e do número da troca; as trocas ficam no campo escondido `trocas`, que
`estado.js` leva para a URL como qualquer outro. Na página, controle que muda as questões
chama `gerar()`, que descarta as trocas; controle que só muda o gabarito chama `sortear()`.

O princípio das geradoras é o mesmo: **sorteie a resposta e monte a questão em volta
dela**. É o que garante que o filtro de natureza da solução valha sempre — e não "quase
sempre", como aconteceria sorteando coeficientes e torcendo. As exceções estão documentadas
na seção "teoria" de cada página.

### A lista tem endereço

Uma lista gerada é a configuração dos controles **mais a semente do sorteio**, e as duas
cabem na querystring — então a mesma URL devolve sempre a mesma lista, questão por questão.
Serve para reimprimir a prova do ano passado, mandar a lista para um colega e imprimir o
QR que leva o aluno àquela folha.

O mecanismo está todo em `src/utils/estado.js` e é **genérico**: os campos saem do próprio
`PADRAO` da página e do objeto de chips, deduzindo o tipo de cada um (chip múltiplo, chip
único, número, texto, caixa). Ferramenta nova não precisa listar campo nenhum aqui — basta
seguir o mesmo formato das seis geradoras:

| Onde | O que entra |
| :--- | :--- |
| `import` | `semear, novaSemente` de `matematica.js`; `aplicaUrl, guardaUrl, extrasDaFolha, copiaLink` de `estado.js` |
| marcação | a caixa `id="qr"` e o botão `id="link"` |
| marcação da troca | o botão `id="desfazer"` e o campo escondido `id="trocas"` |
| `PADRAO` | `qr: false` e `trocas: ''` |
| `lerConfig()` | `trocar: true` |
| `sortear()` | `semear(semente)` como primeira linha e `troca.recebe(novas)` como última |
| `pintar()` | `Object.assign(cfg, extrasDaFolha(PADRAO, ctl, semente))` e `guardaUrl(PADRAO, ctl, semente)` |
| fim do script | `semente = aplicaUrl(PADRAO, ctl) \|\| novaSemente();` antes do `sortear()` inicial |

Detalhes que importam:

- **Só o que difere do padrão entra na URL.** O link fica curto e legível, e mudar um
  padrão no código não quebra links antigos que não mencionavam aquele campo.
- **Mudar um controle mantém a semente**; só "Gerar outra lista" sorteia outra. Assim,
  subir a quantidade de 12 para 20 acrescenta 8 questões em vez de trocar a lista inteira.
- **A semente é do sorteio, não do conteúdo**: mexer em `matematica.js` ou nas famílias de
  questão de uma ferramenta muda o que uma semente antiga produz. Links são estáveis entre
  visitas, não entre versões do gerador.
- **O QR aponta para a própria lista**, já com `temGab=0` e `v=<versão da folha>` — o aluno
  cai na folha dele, sem gabarito, e `estado.js` mostra o aviso com a saída para ver todas
  as versões. É conveniência, não tranca: quem editar a URL vê o gabarito.
- O que entra na folha é escapado por `esc()`; o que vem da URL é tratado como entrada de
  fora (valor de chip inexistente é descartado, texto é cortado no `maxlength` do campo).

## Testes

`npm test` confere os geradores e as ferramentas em menos de um minuto; `npm run links`
confere os links do site já pronto em `dist/`. Os dois rodam a cada push, antes de
publicar: se um falhar, o site no ar continua como estava.

- Cada `testes/<nome>.test.mjs` lê o que sai na tela ou na folha e **refaz a conta por
  outro caminho**, sem usar as contas do módulo. Os leitores comuns ficam em `testes/apoio/`.
- `materiais.test.mjs` acusa PDF que não existe e o mesmo PDF publicado com dois títulos.
- `gabaritos.test.mjs` acusa questão ou letra sem resposta nas listas em HTML. Não refaz as
  contas dessas listas; lista sem gabarito não reprova.
- `treino.test.mjs` acusa link de lista ou de `preparo.json` que a ferramenta não entenderia:
  tipo renomeado, coeficiente fora do limite, questão citada que não existe.
- `contagem.test.mjs` planta segredos no endereço e acusa qualquer um que saia para o contador.
- `silabas.test.mjs` compara com `testes/apoio/silabas.txt`, separada à mão. Achou palavra
  errada no cifrador? Acrescente-a ali, com os hifens certos.
- O sorteio é fixo, para um teste nunca falhar por acaso. Para outros casos, use
  `SEMENTE=2 npm test`; para testar mais fundo, `PROFUNDIDADE=10 npm test`.

## Contagem de uso

Além das visitas, o GoatCounter recebe um evento quando alguém imprime ou baixa algo em uma
ferramenta. O nome tem só a ação e a ferramenta: `uso/<ação>/<ferramenta>`, como em
`uso/imprimir/gerador-equacoes`. No painel, filtre por `uso/` para ver todos ou por
`uso/imprimir` para comparar as impressões.

- **O que conta:** `imprimir` (botão ou Ctrl+P), `pdf`, `svg`, `png`, `json` (a cópia do sorteador)
  e `copiar-imagem` (só no QR Code). Listas e materiais seguem como antes: visita e
  `download-<arquivo>.pdf`.
- **O que o número diz:** quantas visitas usaram a ação. A mesma pessoa que imprime cinco vezes
  seguidas vale uma, porque o GoatCounter junta as repetições por oito horas.
- **O que nunca sai:** título, escola, nomes, dados, desenho escolhido e nome do arquivo. O
  `count.js` mandaria o `?...` do endereço, onde ficam essas escolhas; `src/contagem.js` corta
  isso das visitas e dos eventos e deixa só os parâmetros de campanha (`utm_campaign`, `ref`…).
- **Ferramenta nova:** a impressão já conta sozinha. Para baixar um arquivo, use `baixa(blob, nome)`
  de `src/utils/baixa.js`. Extensão nova precisa entrar em `ACOES`, em `src/contagem.js`.
- Até dezembro de 2026, só o gerador de QR Code contava, com nomes próprios (`qrcode-folha`,
  `qrcode-download-png`…). Esses números continuam no painel, parados.

Em `localhost` nada é contado.

## Busca

`/busca` filtra um índice estático, `/busca-index.json`, montado no build por
`src/utils/busca.ts` a partir dos mesmos manifestos que alimentam as páginas — séries,
análises, ferramentas e a coleção do blog. Material novo no JSON entra na busca sozinho.

São ~180 entradas, e por isso não há motor de terceiros: o navegador baixa o JSON (~60 KB,
bem menos comprimido) e `src/utils/procura.js` filtra. A consulta não sai da máquina de quem
busca. Todo termo digitado tem de aparecer no item, e cada um procura, nesta ordem:

1. **a própria palavra**, sem ligar para acento, plural ou gênero, no começo de outra ou
   dentro dela. Número vale por extenso: "segundo grau", "2 grau" e "2º grau" são iguais;
2. **os sinônimos** de `src/data/sinonimos.json`;
3. **a palavra mais parecida**, só quando a digitada não existe em lugar nenhum do site.
   A linha de contagem avisa: *19 resultados para “trigonometria”*.

À mão, só duas coisas, e as duas são opcionais:

- **Sinônimos.** Em `iguais`, cada linha é um grupo em que qualquer frase acha as outras
  (`["PA", "progressão aritmética"]`). Em `levam`, a ida não tem volta: "hipotenusa" leva a
  "Pitágoras", mas não o contrário. Basta uma forma, sem plural nem versão sem acento.
- **`"termos"`** em `ferramentas.json`: o que a ferramenta tem e a descrição não diz,
  separado por vírgula. Não aparece no site; ponha só o que a ferramenta faz de fato.

`npm test` confere tudo isso com mais de 300 buscas típicas, escritas à mão (`testes/apoio/buscas.mjs`) num
retrato fixo do índice, para que mudar um material nunca reprove a busca. Alguém procurou e
não achou? Acrescente a consulta ali e o sinônimo que faltou.

Para acrescentar uma fonte à busca, edite `montarIndice()`: cada item é
`{ t: título, d: descrição, u: URL, s: grupo, c: contexto, x: texto só para casar, p: PDF }`.

## Índice por assunto

O site é organizado por **formato** — material, ferramenta, análise, post. `/assuntos`
é a vista transversal: cada assunto reúne tudo que existe sobre ele, venha de onde vier.
Quem chega procurando "lei dos cossenos" quer o conjunto, não a pasta.

A divisão de trabalho entre os dois arquivos é a que importa:

- **O que um assunto é** fica em `src/data/assuntos.json` — `slug`, `nome` e `descricao`,
  na ordem em que aparecem no índice.
- **A que assunto uma coisa pertence** fica junto da própria coisa, no campo `assuntos`:
  nos JSONs das séries, em `ferramentas.json`, em `analises.json`, em `curso-fet.json` e
  no frontmatter dos posts.

Assim, material novo entra no índice na mesma linha em que é cadastrado — não há uma
segunda lista para lembrar de atualizar. `src/utils/assuntos.ts` cruza tudo e o build
**falha** em dois casos:

| Situação | Por quê |
| :--- | :--- |
| `assuntos` cita um slug que não está no manifesto | seria um erro de digitação que faz o conteúdo sumir do índice, calado |
| um assunto do manifesto não tem nenhum conteúdo | seria uma página vazia publicada e prometida no índice |

O campo é **opcional**: item sem `assuntos` simplesmente não aparece no índice. É o caso
das apresentações e das listas de revisão genéricas, que não são de um assunto só.

Os assuntos também alimentam a busca por dois caminhos: cada assunto vira um resultado
(com peso maior, para a página que reúne o tema vir antes de um item solto sobre ele) e o
nome do assunto entra no texto buscável de cada item — é o que faz procurar "álgebra"
achar "Produtos Notáveis", que não traz a palavra em lugar nenhum.

## Como adicionar um material

1. Coloque o PDF na pasta da série em `public/materiais/` (a pasta de cada série
   está no campo `pastaPdf` de `src/data/series.json`).
2. Adicione a entrada no JSON da série em `src/data/materiais/<ano>-<slug>.json`:

```json
{ "n": "14", "data": "2026-09-18", "titulo": "Título", "descricao": "Descrição curta.",
  "arquivo": "14-nome.pdf", "assuntos": ["geometria"] }
```

- `"data"` é a **data de publicação** em ISO (`AAAA-MM-DD`) e é **obrigatória** — o build
  falha sem ela. É por ela que o material entra em "Publicados recentemente" na home e no
  "Atualizado em" da capa da série. Vale igual nos JSONs de provas e formativas.

- Tarefa de apostila (sem PDF): use `"apostila": { "ordem": "Atividades X, pág. Y", "data": "2026-06-15" }` — **data em formato ISO** (`AAAA-MM-DD`); tarefas futuras ganham destaque automático.
- Lista de revisão com vídeo: use `"video": { "url": "https://youtu.be/...", "topicos": [] }` — com `url` vazia o botão de vídeo não aparece.
- O mesmo PDF grande em duas séries: guarde-o numa pasta só e, na outra série, acrescente `"pasta": "1em"` (a pasta onde ele está). O teste de materiais acusa PDF de mais de 2 MB publicado duas vezes. Se um PDF mudar de endereço, ponha o antigo e o novo na lista de `src/pages/404.astro`.
- Lista com gabarito em PDF: use `"gabarito": "arquivo-gabarito.pdf"` (na mesma pasta do `arquivo`) — aparece o botão "Gabarito", e o QR `/video/...` da lista leva ao gabarito enquanto não houver `url` de vídeo.
  Todo material com o campo `video` ganha o endereço fixo `/video/<ano>/<serie>/<n>` (ex.:
  `/video/2026/2em/r6`), que é o que vai no QR Code da lista: com `url` vazia ele mostra
  "vídeo em breve"; quando a `url` é preenchida, o mesmo endereço redireciona para o vídeo.
- `"assuntos"` põe o material em `/assuntos/<slug>` (um ou mais, de `src/data/assuntos.json`); sem o campo, ele fica fora do índice por assunto. Vale igual nos JSONs de provas e formativas.
- Para dar ao material uma versão em HTML além do PDF, crie o `.mdx` correspondente em `src/content/listas/` — ver "Listas em HTML".

As contagens nas páginas de índice são calculadas automaticamente a partir dos JSONs.

## Virada do ano letivo

Tudo é dirigido por `src/data/series.json` — nenhuma página precisa ser editada.

1. **Arquivar o ano encerrado**: mude `"arquivada": true` nas séries do ano. Elas saem
   dos cartões principais e vão para a seção "Arquivo" de `/materiais`, em
   `/materiais/arquivo/<ano>/<slug>`, com aviso de conteúdo encerrado. A URL antiga
   (`/materiais/<slug>`) redireciona sozinha para o arquivo — a menos que uma série
   nova reutilize o slug, caso em que ele passa a apontar para a série nova.
   As listas em HTML da série vão junto, sem editar nenhum `.mdx`: passam para
   `/materiais/arquivo/<ano>/<slug>/<arquivo>`, e o endereço antigo
   (`/materiais/<slug>/<arquivo>`, que pode estar num QR Code ou no grupo da turma)
   vira um desvio para lá, levando junto o `#q3` da questão. Esquecer o
   `arquivada: true` numa série cujo slug se repete faz o build falhar ("mais de uma
   série ativa").
2. **Criar as séries novas**: adicione uma entrada por série no manifesto (com o `ano`
   novo e sem `pastaPdf` — a pasta padrão é `public/materiais/<ano>/<slug>/`) e crie:
   - `src/data/materiais/<ano>-<slug>.json` com os materiais (pode começar `[]`);
   - em `src/data/preparo.json`, a chave `<ano>-<slug>` com temas e links (opcional): é o que
     a página da turma mostra enquanto não há nenhum material;
   - a pasta `public/materiais/<ano>/<slug>/` para os PDFs;
   - as listas em HTML do ano novo, cada uma num `.mdx` **novo** com o `ano` novo. Para
     reaproveitar o texto de uma lista do ano anterior, copie o arquivo com outro nome
     (`teorema-pitagoras-2027.mdx`) — nunca mude o `ano` do antigo: ele continua sendo a
     página do arquivo e o destino do desvio;
   - `src/data/materiais/<ano>-<slug>-provas.json` e `<ano>-<slug>-formativas.json` são
     opcionais (sem eles, a série começa sem somativas/formativas anteriores).
3. Confira com `npm run dev` e faça push. O build valida pastas e PDFs e falha cedo se algo faltar.

As séries de 2026 usam `pastaPdf` sem o ano (`"9ano"` etc.) porque os PDFs foram
publicados antes desta estrutura — as URLs dos arquivos não mudaram.

## Listas em HTML

As listas nascem em LaTeX e o PDF continua sendo a folha que vai para a impressora.
A versão em HTML é a mesma lista como página de verdade: abre no celular sem baixar
2 MB, é indexada pelo buscador (PDF quase não é), dá para ligar direto numa questão e
continua imprimindo bem. As duas convivem — o material ganha **dois botões** na capa
da série, "Ler online" e "Baixar PDF".

Cada lista é um `.mdx` em `src/content/listas/`, transcrito do `.tex` que gerou o PDF:

```yaml
---
titulo: "Teorema de Pitágoras"
descricao: "Resumo — aparece na página, no índice por assunto e na busca."
resumo: "Até 160 letras, para o Google; sem ele, vale a descricao."  # opcional
serie: "9ano"        # slug em src/data/series.json
ano: 2026            # ano letivo da série — o slug se repete entre anos, o par não
material: "17"       # o `n` da entrada no JSON da série
instrucoes: "Resolva as questões no caderno, apresentando o desenvolvimento."
treino:              # opcional: um ou dois links, em "Para treinar mais"
  - ferramenta: "gerador-equacoes"        # slug em src/data/ferramentas.json
    ajuste: "?tipos=eq1,eq1f&nivel=basico" # como a ferramenta abre; sem ele, no padrão
    titulo: "Lista de equações do 1º grau"
    nota: "Questões novas a cada sorteio, com gabarito para conferir."
draft: false
---
```

O trio `serie` + `ano` + `material` é a ligação com o conteúdo que já existe: é ele que faz o
botão aparecer na capa da série e que leva a busca e o índice por assunto a apontarem
para a página em HTML em vez da capa. O build **falha** se a série daquele ano não existir, se o
`material` não casar com nenhum `n` daquela série, ou se duas listas disputarem o mesmo
material.

O `treino` leva o aluno das questões para a ferramenta do mesmo assunto, já no ponto
certo. O jeito fácil de achar o `ajuste` é arrumar a ferramenta na tela e copiar do
endereço o que vem depois de `?` ou `#`, sem o `s=` dos geradores (é a semente: com ela,
todo aluno receberia as mesmas questões). A ferramenta ignora em silêncio o que não
entende, então quem confere o ajuste é `testes/treino.test.mjs` — inclusive os de
`src/data/preparo.json`. Ferramenta citada pela primeira vez com ajuste pede um leitor
nele. O bloco não sai na impressão. Lista sem ferramenta que sirva fica sem `treino`:
hoje são as de radicais, conjuntos, áreas planas, Pitágoras e relações métricas,
notação científica, ângulos em retas paralelas e leis dos senos e dos cossenos.

A lista mora sob o endereço da série: `/materiais/<slug>/<arquivo>` enquanto a série está
ativa, `/materiais/arquivo/<ano>/<slug>/<arquivo>` depois de arquivada (ver "Virada do ano
letivo"). Os assuntos **não** se repetem aqui: saem do próprio material no JSON da série.

O corpo é uma lista numerada em Markdown; as subalíneas a), b) são uma lista aninhada.
Não há KaTeX nem MathJax — a matemática usa as mesmas classes das ferramentas, por meio
de componentes que se importam no topo do arquivo:

| Componente | Para quê | No LaTeX |
| :--- | :--- | :--- |
| `<Frac n="1" d="2" />` | fração empilhada (com slots `n`/`d` quando houver componente dentro) | `\dfrac{1}{2}` |
| `<Raiz>72</Raiz>`, `<Raiz i="3">54</Raiz>` | radical, com índice opcional | `\sqrt{72}`, `\sqrt[3]{54}` |
| `<Vetor>AB</Vetor>` | vetor, com a seta por cima do nome inteiro | `\overrightarrow{AB}`, `\vec{u}` |
| `<Periodo>6</Periodo>` | o traço sobre o período da dízima | `\overline{6}` |
| `<Formula>…</Formula>`, `<Formula centro>` | fórmula na própria linha, sem quebrar no meio | `\mbox{$…$}`, `$$…$$` |
| `<Alt cols={2}>` | alternativas lado a lado, em `n` colunas | `\begin{tasks}(2)` |
| `<Sistema n={3}>` | sistema entre chaves, uma equação por `<span>` | `\begin{cases}` |
| `<Sistema n={2} cols={2}>` | função por sentenças: `<span>` em pares (expressão, condição), condições alinhadas | `\begin{cases} … & \text{se } …` |
| `<TriRet a="9" b="12" c="x" rotulo="a)" />` | triângulo retângulo com as três medidas | `\figTriRet{9}{12}{x}` |
| `<Soma de="<i>k</i>=1" ate="5" /><i>k</i>` | somatório com os limites empilhados; o termo geral vem depois | `\sum_{k=1}^{5} k` |
| `<Gabarito>…</Gabarito>` | gabarito ao final, fechado até o aluno abrir (ver abaixo) | o rodapé "Gabarito:" da folha |
| `<Lembrete>…</Lembrete>`, `<Lembrete titulo="Relembrando">` | quadro de fórmulas antes das questões; cada fórmula num `<span>`, ou figura ao lado de um `<div class="formulas">` | o `\fbox` "Lembrete:" |
| `<Plano x={[-3, 5]} y={[-3, 5]} grade descricao="…" />` | plano cartesiano: quadriculado em branco (`grade`) ou com `curva={(x) => …}`, `dominio` e `pontos` destacados; função por sentenças com `curvas={[{ f: (x) => …, dominio: [a, b] }]}`, um trecho por item, e `abertos` para as bolinhas vazias (`estilo: 'cinza'` ou `'tracejado'` separa gráficos no mesmo plano); escalas diferentes com `ux`/`uy` + `passoX`/`passoY`, eixo em π com `rotulosX={[[Math.PI, 'π']]}` (valor e o que escrever), eixos com unidade em `nomeX="t (h)"` (nome comprido desce para baixo do desenho), legenda em `rotulo`; gráfico genérico de quadro de resumo com letras nos eixos (`rotulosX={[[2, 'x_V']]}`, em que `_` abaixa o índice), `guias` tracejadas do ponto aos eixos e `textos` soltos; `numerosNaFrente` quando a curva passa por cima dos números; `descricao` obrigatória (leitor de tela) | o `tikzpicture` com eixos |
| `<Flechas a={['1','2']} b={['a','b']} setas={[['1','b'], ['2','a']]} rotulo="(a)" />` | diagrama de flechas de <i>f</i> : <i>A</i> → <i>B</i>; o build falha se uma seta citar elemento inexistente | os ovais com `\draw[->]` |
| `<Solido tipo="prisma" base={[[0,0],[6,0],[6,8]]} altura={10} medidas={[{ aresta: [0, 1], texto: '6 cm' }]} descricao="…" />` | prisma/pirâmide a partir do polígono da base, em perspectiva oblíqua, com as arestas escondidas tracejadas **por cálculo**; `eixo="profundidade"` deita o prisma; vértices: base 0…n−1, outra base n…2n−1 (ou ápice n). `tipo="cilindro" \| "cone" \| "silo"` com `r`, `h`, `hCone` e `rotulos` | os sólidos em TikZ |
| `<Geo pontos={{ A: [0,3], B: [0,0], C: [4,0] }} poligonos={[['A','B','C']]} medidas={[…]} retos={[['A','B','C']]} angulos={[…]} descricao="…" />` | figura de geometria plana como no TikZ: pontos com coordenadas (y para cima) e o que desenhar — `segmentos`, `tracejados`, `nomes`, `medidas` (fora da figura; `lado`/`dist` ajustam), `retos`, `angulos` (arco + texto), `cotas`, `solo` (chão hachurado), `setas`, `marcas` (o ponto do centro), `iguais` (tracinhos de congruência, `[p, q, n]`), `textos` (texto solto num ponto — a medida de um arco, fora da circunferência); `regioes` desenha e pinta curvas com um caminho em coordenadas da figura — `['M', p]`, `['L', p]`, `['A', centro, p, 'ah' \| 'h']`, `['O', centro, raio]`, `['Z']` —, com regra par-ímpar (círculo dentro de outro vira coroa) e `contorno: 'realce'` para o arco destacado, `pintado: 'escuro'` para o cinza forte; em texto, `*x*` põe só o *x* em itálico | o `tikzpicture` com `\draw`/`\fill`/`pic{angle}` |
| `<Venn conjuntos={['A', 'B', 'C']} />` | diagrama de Venn em branco, 2 ou 3 conjuntos, com universo `U` (`universo=""` omite); com dois conjuntos, `valores={[22, 8, 12, 8]}` preenche as regiões no gabarito (só o primeiro, os dois, só o segundo, nenhum), e `'?'` no lugar de um número marca a região que o aluno completa | o `tikzpicture` dos círculos |

O resto é HTML normal: `<i>x</i>` para a incógnita, `<sup>2</sup>` para a potência, o
sinal de menos U+2212 (`−`) e não o hífen, e os símbolos direto em Unicode (`⊂`, `∈`,
`∅`, `π`, `°`, `ℤ`). Função composta é `<i>f</i><span class="comp">∘</span><i>g</i>`, sem espaços: a classe desenha o
círculo, que na fonte do texto sai do tamanho de um ponto. Expoente fracionário vai com barra (`<sup>1/3</sup>`): empilhado
fica ilegível no tamanho de um expoente. Entre `R$` e o valor, e entre os grupos de milhar (`15 000`), vai espaço não
separável (U+00A0) — senão a linha pode quebrar no meio do número. Lacuna para completar é
`<span class="lacuna"></span>`; tabela de dados é um `<table class="tabela">` em HTML, com
`<caption>` (para o leitor de tela), `<th scope="col">` no cabeçalho e `<th scope="row">`
na primeira coluna — ver `probabilidade.mdx`. Com seis colunas ou mais, ou se
passar da tela em 320 px, use `class="tabela larga"`, que aperta no celular. Vídeo que a folha traz em QR vira um link com
`class="fora"`, depois da última questão — ver `lei-senos-cossenos.mdx`. Figura nova pede um componente novo em
`src/components/mat/` — mantenha a mesma geometria do macro TikZ correspondente, para
que a folha e a tela contem a mesma história.

Cada questão ganha uma âncora no build — `id="q1"`, `"q2"`… — e o número dela vira um
link para si mesma (plugin `src/utils/rehype-questoes.mjs`, ligado no `mdx()` do
`astro.config.mjs` e restrito a `src/content/listas/`). Então
`/materiais/2em/fatorial-somatorio#q8` abre direto na questão 8, marcada; clicar no número
copia esse endereço. A contagem segue a ordem dos `1.` do arquivo — a mesma numeração da
folha —, então **não reordene questões de uma lista já publicada**: o link que foi mandado
para a turma passaria a apontar para outra questão.

Lista dividida em partes leva um `## Parte 1 – …` entre as questões; a numeração segue de uma parte
para a outra — ver `revisao-prismas-piramides.mdx`. Parênteses em volta de uma fração vão em
`<span class="par">(</span>`, que crescem até a altura dela.

O **gabarito** fecha o arquivo, com um parágrafo por questão e linha em branco entre eles:

```mdx
<Gabarito>
  **1.** a) <i>x</i> = 6; b) <i>x</i> = 8

  **2.** Alternativa c), 27 cm<sup>3</sup>
</Gabarito>
```

Se a resposta tiver letras compridas, separe-as com `<br />`. Gráfico pedido na questão vai num
`<Figuras>` logo abaixo do parágrafo dela. Na tela o gabarito nasce fechado; no papel, só sai
se estiver aberto na hora de imprimir, e numa folha à parte. Questão nova na lista pede resposta
nova: `npm test` acusa a que faltar.

Três armadilhas do MDX que valem o aviso, porque o erro não é óbvio:

- **`{` e `}` literais precisam de barra invertida** (`\{1, 2, 3\}`) — sem ela o MDX lê
  como início de expressão JSX. Aparece em conjuntos o tempo todo.
- **Componente dentro de um parágrafo tem de caber numa linha.** Abrir `<Frac>` numa
  linha e fechar noutra, no meio de um texto, quebra o build com "expected a closing tag".
- **Componente que embrulha bloco tem de render `<div>`, nunca `<p>`.** Em bloco
  multilinha o MDX envolve o conteúdo num parágrafo; parágrafo dentro de parágrafo é HTML
  inválido, o navegador separa os dois e o componente sai **vazio**, sem erro nenhum.

## Como publicar uma análise

Uma análise é um **painel HTML autocontido** (dados, estilos e scripts no próprio arquivo,
sem CDN) apresentado no site por uma capa em `/analises/<slug>` — com contexto, fonte dos
dados e o botão que abre o painel em tela cheia.

1. Coloque o arquivo em `public/analises/paineis/<slug>.html`.
2. Adicione a entrada em `src/data/analises.json` (as análises aparecem da mais recente
   para a mais antiga):

```json
{
  "slug": "ideb-2025",
  "titulo": "IDEB 2025 — Poços de Caldas",
  "descricao": "Resumo — vai para o índice e para a capa.",
  "resumo": "Até 160 letras, para o Google; sem ele, vale a descricao.",
  "data": "2026-08-07",
  "arquivo": "ideb-2025.html",
  "fonte": "INEP — planilhas de divulgação do IDEB 2025",
  "tags": ["IDEB"],
  "assuntos": ["dados"],
  "secoes": ["Visão geral — principais indicadores"],
  "rascunho": false
}
```

- `data` em formato ISO (`AAAA-MM-DD`); `tags`, `assuntos` e `secoes` são opcionais.
- `"rascunho": true` mantém a análise fora do índice e sem capa publicada.
- O build valida a data e a existência do painel, e falha cedo se algo faltar.
- A imagem Open Graph da capa é gerada sozinha no build, a partir do título.

Os painéis trazem `noindex` para que a busca leve à capa (que tem a navegação do site)
e não ao painel sem contexto. Se uma análise já tiver sido divulgada em outra URL,
deixe no caminho antigo um arquivo curto com `meta refresh` para o novo — foi o que
`public/analises/dashboard-ideb-2025-8268fddf8eb566e6.html` faz.

### Quando o painel não cabe num arquivo só

O padrão é um arquivo único, e é o que IDEB e SIMAVE fazem. O Censo Escolar 2025 é a
exceção: a base nacional tem 5.571 municípios e 180.540 escolas, e embutir tudo daria
mais de 13 MB. Ele carrega em dois níveis — 2,6 MB no próprio HTML (todos os municípios,
série 2019–2025, sete das oito páginas) e `public/analises/paineis/censo-escolar-2025-escolas/`
com um `.json.gz` por UF, buscado só quando a página de Escolas abre.

Se precisar repetir isso noutra análise, nomeie a pasta com o slug da análise
(`<slug>-escolas/`, não `escolas/`), porque `paineis/` é compartilhada. O painel continua
sem CDN e sem back-end: os arquivos por UF são estáticos e da mesma origem.

### Tema dos painéis

O painel é um arquivo solto em `public/`, fora do Tailwind, mas segue a mesma paleta e
o mesmo layout do site. Copie o bloco `:root` de um painel existente
(`public/analises/paineis/simave-2025.html`) — ele repete em tokens o que
`src/styles/global.css` define para o resto das páginas:

| Token | Valor | Papel (equivalente no site) |
| :--- | :--- | :--- |
| `--plane` | `#F8F6F1` | fundo da página (`--bg`) |
| `--surface` | `#FFFFFF` | fundo dos cartões (os cartões do site são brancos) |
| `--ink` / `--ink-2` / `--muted` | `#1C1917` / `#57534E` / `#6B645D` | texto (`--ink`, `--muted`) |
| `--border` | `#E2DDD6` | réguas de 1px (`--rule`) |
| `--accent` / `--on-accent` | `#1B4F4F` / `#F8F6F1` | destaque e o texto sobre ele (`--accent`, `--bg`) |
| `--rail` / `--rail-ink` | `#1B4F4F` / `#F8F6F1` | barra lateral — o accent do site como superfície escura |
| `--font-body` / `--font-display` | IBM Plex Sans / Playfair Display | as fontes de `public/fonts/`, servidas pelo próprio site |

Regras de layout que vêm do site: cartões **chapados** (borda de 1px em `--border`,
`border-radius: 4px`, sem sombra), pílulas em `99px`, Playfair só nos títulos grandes
(marca da barra lateral, título da seção, nome da escola na ficha) — números e tabelas
ficam em IBM Plex Sans, com `font-variant-numeric: tabular-nums`.

Cores de dados (as mesmas nos dois painéis, para que uma rede tenha sempre a mesma cor):

| Série | Claro | Escuro |
| :--- | :--- | :--- |
| Poços / rede municipal | `#1B4F4F` teal | `#6FB0A6` |
| Rede estadual | `#B4531F` terracota | `#DB7A45` |
| Minas Gerais / referência | `#8A8179` cinza quente | `#9A9188` |
| Regional / rede pública | `#6E5B9B` roxo | `#A395D8` |
| Sul de Minas / fluxo | `#6E8B3D` oliva | `#9CBF63` |

Os padrões de desempenho vão de quente (inadequado) a teal (adequado) —
`--baixo` `#A6402F`, `--inter` `#D9A441`, `--recom` `#4E7C7C`, `--avanc` `#1B4F4F` —
e cada faixa tem um `--on-<faixa>` com a cor do rótulo, porque texto branco não se lê
sobre o âmbar. **Não descreva cor por escrito** ("azul = rede municipal") nas legendas:
use um `.lg` com as amostras, que acompanha qualquer mudança de paleta.

O tema claro é o padrão, como no resto do site; o seletor Auto/Claro/Escuro continua
disponível no canto da barra superior e o IDEB guarda a escolha em `localStorage`.

## Dados estruturados (JSON-LD)

Cada página descreve a si mesma para as máquinas pelo `schema` do `Layout`. As peças que
se repetem — a identidade do autor, a do site, a licença e a tradução de `assuntos` em nós
do grafo — ficam em `src/utils/schema.ts`, para que duas páginas não digam coisas
diferentes sobre a mesma pessoa.

| Onde | O que declara |
| :--- | :--- |
| `/` | `Person` (`#eu`) e `WebSite` (`#site`), com o `SearchAction` que aponta para `/busca` — são os dois nós que o resto do site referencia por `@id` |
| `/sobre` | a ficha completa do `Person` + `ProfilePage` |
| `/ferramentas/<slug>` | `WebApplication` + `LearningResource`, **deduzido do manifesto pelo caminho da página** (ver "Ferramentas") |
| `/cursos/fet` | `Course`, com o currículo em `teaches` |
| `/materiais/<serie>/<lista>` | `LearningResource` da lista em HTML |
| `/analises/<slug>`, `/blog/<slug>` | `Article` e `BlogPosting` |
| capas de série e de assunto | `BreadcrumbList` |

Sobre as ferramentas: o tipo é duplo de propósito — `WebApplication` diz que aquilo roda no
navegador e é de graça, `LearningResource` diz para que serve e a quem. O que cada
categoria é (`tipoRecurso`, `usoEducacional`) sai de `ferramentas.json`, de modo que
categoria nova obrigue a decidir isso uma vez. **Não há resultado rico do Google para esses
tipos**: isto é sobre a página ser lida corretamente por máquina, não sobre estrela na busca.

## Acessibilidade

O que vale para o site inteiro mora em dois lugares, e não em cada página:

| Onde | O que garante |
| :--- | :--- |
| `src/layouts/Layout.astro` | O link **"Pular para o conteúdo"** — primeiro alvo do Tab, escondido até receber o foco — e a âncora `#conteudo` logo depois do menu, de onde o Tab seguinte já cai no conteúdo. O item ativo do menu leva `aria-current="page"` além da classe `.active`, porque cor sozinha não chega ao leitor de tela. Abaixo de 768 px os links ficam atrás do botão **Menu** (`aria-expanded`, fecha com Esc); sem JavaScript, aparecem todos. Ao acrescentar um item, confira se o menu ainda cabe em uma linha a 768 px. |
| `src/styles/global.css` | O **cinza dos textos** (`--color-muted`, que as ferramentas repetem como `--muted`), com contraste de pelo menos 4,5 sobre todos os fundos do site: não o clareie com `opacity`. Os painéis em `public/analises/paineis/` têm uma cópia do valor. O **contorno de foco** (`:focus-visible`) de todo link, botão, campo e chip, deslocado para fora do elemento — é o que o faz aparecer também sobre os botões pintados de `--accent`. E a resposta a **`prefers-reduced-motion`**, que zera animações e transições em todas as páginas, inclusive nas ferramentas. |

Página ou ferramenta pode acrescentar regra própria por cima (seis já fazem isso com o
`:focus-visible`), mas **não deve apagar o contorno**: se o foco precisa de outro visual,
acrescente-o ao contorno em vez de trocar `outline` por `none`.

## Licença do conteúdo

Salvo indicação em contrário, os materiais didáticos (PDFs) e os textos do blog estão sob a licença
[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.pt-br) —
podem ser usados e adaptados em sala de aula, com atribuição e sem fins comerciais.
A nota aparece no rodapé de todas as páginas (em `src/layouts/Layout.astro`), e
`/para-professores` explica em português claro o que a licença permite, com o modelo
de citação — é a página para onde mandar o colega que perguntar se pode usar.

Os personagens e símbolos de marcas em `desenhos-no-plano-cartesiano` (Pikachu, Mickey…) ficam
**fora** dessa licença. O aviso está na própria página, em "Personagens e marcas".

## Como publicar um post

Passo a passo completo em [docs/publicar-post.md](docs/publicar-post.md). Resumo:

1. Crie `src/content/blog/meu-post.md` (ou `.mdx`, se usar componentes) com o frontmatter:

```yaml
---
title: "Título"
description: "Descrição (usada no índice, no preview e no RSS)"
date: 2026-06-11
tags: ["tag"]                 # etiquetas + páginas /blog/tag/<slug> automáticas
assuntos: ["dados"]           # opcional — entra no índice por assunto
series: "Nome da série"       # opcional — agrupa e navega entre as partes
part: 1                       # opcional — ordem dentro da série
draft: false                  # true = não publica
---
```

2. Confira com `npm run dev` e faça push na `main` — o deploy é automático.
   A imagem Open Graph do post é gerada sozinha no build, a partir do título.

## Exemplos para a sala de aula (`/exemplos`)

Página oculta para projetar exemplos em aula: fica fora do menu, do sitemap, da busca e
dos buscadores (`noindex`) — só se chega a ela digitando `yuritobias.com/exemplos`.
Para publicar um exemplo:

1. copie o PDF para `public/exemplos/<serie>/` (`9ano`, `1em` ou `2em`);
2. acrescente uma linha em `src/data/exemplos.json` com `serie`, `data`, `titulo` e `arquivo`.

## Visto por QR (`/visto`)

Página oculta (como `/exemplos`: fora do menu, do sitemap, da busca e dos buscadores) para
registrar o visto das atividades lendo QR codes com o celular. Dois códigos fazem o trabalho:

| QR | Onde fica | Conteúdo |
| :--- | :--- | :--- |
| Atividade | cartão de `/visto/etiquetas` | `https://yuritobias.com/visto/?a=L07-PC` |
| Atividade (lista em LaTeX) | cabeçalho da lista, com `\vistoQR{L07-PC}` (pacote `vistoqr.sty`, na pasta das listas) | `ATIV/L07-PC` — QR versão 1, cabe em 1,1 cm |
| Aluno | adesivo colado no caderno, impresso uma vez por ano em `/visto/etiquetas` | `ALUNO/2A/17` (turma e nº de chamada) |

Na aula: abrir `/visto`, ligar a câmera, ler o QR da lista e depois o adesivo de cada caderno
aberto — quem é lido ganha ✓; tocar no número troca por ½, ✗ ou F (faltou). "Marcar quem
ficou sem registro como ✗" fecha a turma. A grade também funciona sem câmera, só no toque.

- **Nenhum dado sai do aparelho.** Turmas, nomes e vistos ficam no `localStorage` do
  navegador (`visto:v1`); o site não recebe nada e o repositório não tem nome de aluno.
  O adesivo leva só turma e número — o nome é ligado ao número na própria página.
- **Exportar com frequência**: "Copiar tabela da turma" (alunos × atividades, para colar no
  Google Planilhas), CSV da turma, CSV de todos os registros e cópia de segurança em JSON
  (que também serve para levar os dados para outro aparelho).
- **No iPhone**, o Safari e o ícone da tela de início guardam dados separados — usar sempre
  o mesmo caminho. Por isso, prefira ler o QR da atividade pela própria página: a câmera
  comum do celular abre o link no Safari.
- **Leitura**: `BarcodeDetector` nativo quando o navegador tem (Chrome no Android); nos
  outros (Safari), o [jsQR](https://github.com/cozmo/jsQR), empacotado e baixado só quando
  a câmera liga. As duas páginas entram no precache do service worker e abrem offline.
- **Formatos** dos códigos em `src/utils/visto.js` (página e etiquetas importam de lá).
  O código do aluno usa só maiúsculas, dígitos e `/` para caber no modo alfanumérico do QR:
  versão 1, 21×21 módulos — módulos de mais de 1 mm no adesivo.
- **Etiquetas**: Pimaco A4260 / Avery L7160 (21 por folha), A4251 / L7651 (65 por folha) ou
  papel comum para recortar, com "começar na etiqueta nº" para aproveitar folha usada e
  ajuste fino em mm para impressoras que deslocam a impressão.
