# Caderno com margem: identidade visual e feed principal

Aprovado pela pessoa dona do projeto em 04/12/2026. Substitui, na parte visual, as seções de modos (Café e Vinho) e de componentes de `2026-12-03-quintal-design.md`. As regras de produto daquele documento continuam valendo.

## Por que

O resultado visual da M1 parece um template genérico: um app de celular esticado no computador, cartões iguais para tudo, paleta creme com serifa e terracota (a combinação mais comum em telas geradas), rótulos em caixa alta, nenhuma capa ou foto no diário e os Cômodos fora da navegação. A pessoa pediu uma identidade própria, com cara de rede social, que se reconheça sem o logotipo e que não seja cópia do Twitter.

## Objetivos

- Uma assinatura visual reconhecível: **a margem do caderno**.
- Um produto só: diário, amigos, grupos e Cômodos na mesma casca e no mesmo feed.
- Densidade de rede social: mais registros por tela e o rosto como âncora nos registros dos outros.
- Conteúdo real (capas, pôsteres, discos, fotos) no feed, com proporção verdadeira.
- Claro e escuro como escolha da pessoa, com WCAG 2.2 AA.

## Fora do escopo

- Dados reais de amigos e grupos: eles chegam na M3 e na M4. Agora os registros de amigos e de grupos existem como variantes de componente, mostradas na página de protótipo com dados fixos.
- Fichas de livro e de filme com dados reais: chegam na M2. Na M1, o único objeto real é a música (disco).
- O desenho final de cada Cômodo (estantes, locadora, varal): fica com a frente de design (PR #4) e recebe esta identidade depois. Agora, para o menu não levar a lugar nenhum, cada Cômodo tem uma página simples em `/comodos/[comodo]`: a Discoteca lista os discos dos seus registros, e as outras três convidam a escrever o primeiro registro daquele tipo.

## O que não pode acontecer

- Contagem de curtidas, seguidores ou respostas em qualquer lugar.
- Cor usada como enfeite. Cada cor diz de que cômodo algo é.
- Feed infinito. A lista termina em "Você está em dia.".
- Cartões arredondados repetidos, sobretítulos em caixa alta, metadados ligados por ponto do meio, setas no fim de links.

## Abordagens consideradas

1. **Aplicar nas telas da M1 e montar a composição completa num protótipo (escolhida).** A casca, a margem, o registro próprio, o campo de escrever e o disco entram nas telas reais do diário. As variantes de amigo e de grupo, os livros, os filmes e as fotos ficam numa página `/prototipos/feed` com dados fixos, pronta para receber dados reais na M2 e na M3. Assim o produto real ganha a identidade já, e nada finge ter dados que ainda não existem.
2. **Só protótipo, aplicar depois da M2.** Seria mais barato agora, mas a pessoa continuaria usando uma tela que ela mesma reprovou, e as tasks 12 a 14 da M1 seriam feitas no visual antigo.
3. **Trocar só os tokens.** Seria o mais rápido, mas o problema não é de cor: é de composição, densidade e forma. Trocar a cor sem trocar a estrutura manteria o template.

## A ideia

O Quintal é um caderno pessoal onde também chegam bilhetes. A **margem** é uma linha vertical que atravessa o feed:

- **À esquerda da margem fica o tempo.** O dia aparece uma vez por dia, em número grande e leve, com o dia da semana embaixo. A hora fica na primeira linha de cada registro.
- **O trecho da margem ao lado de cada registro tem a cor do cômodo** do objeto ligado: verde-biblioteca para livro, vinho para filme, anil para disco, ocre para foto, viagem e lugar. Um registro só de texto deixa a margem neutra.
- **O que é seu não tem foto:** é o seu caderno, então o registro começa direto no texto.
- **O que vem dos outros chega com rosto.** A foto do amigo, ou a marca quadrada do grupo, fica em cima da linha da margem, e o fundo do registro é levemente outro, como um bilhete enfiado no caderno.

## Cores

Os tokens continuam em `design/tokens.css` com `light-dark()`. O modo vira `color-scheme` claro, escuro ou automático (o do aparelho), escolhido em `/eu`. Os nomes Café e Vinho deixam de ser modos e passam a ser cores de cômodo.

| Token            | Claro     | Escuro    | Uso                     |
| ---------------- | --------- | --------- | ----------------------- |
| `--papel`        | `#FAFAF7` | `#1B1714` | fundo da página         |
| `--folha`        | `#FFFFFF` | `#221D19` | a coluna do caderno     |
| `--tinta`        | `#24201D` | `#EDE8E1` | texto e botão principal |
| `--tinta-2`      | `#5F5852` | `#BDB5AB` | texto secundário        |
| `--tinta-3`      | `#716A63` | `#948B81` | hora, público, legendas |
| `--pauta`        | `#E6E2DA` | `#352F29` | linhas finas            |
| `--margem`       | `#D9D3C9` | `#4A423A` | a linha da margem       |
| `--cafe`         | `#7A4A2E` | `#DCAE88` | marca e diário          |
| `--comodo-livro` | `#1E6A4E` | `#7FD1AE` | Biblioteca              |
| `--comodo-filme` | `#8E2440` | `#F09AB0` | Locadora                |
| `--comodo-disco` | `#2C3E9E` | `#A9B8FF` | Discoteca               |
| `--comodo-foto`  | `#96590C` | `#F0B860` | Varal, viagens, lugares |

Todo texto nessas cores passa 5:1 sobre `--papel`, `--folha` e o fundo de bilhete, nos dois modos (conferido pela fórmula da WCAG; entra no teste de contraste). O botão principal é tinta sobre papel, sem cor de cômodo.

## Tipografia

- **Literata** só para escrita: o texto das pessoas (17 px, entrelinha 1,6, linha de até 34 em), o título da obra (semibold 18 px) e o título da página (semibold 26 px).
- **Figtree** para a interface: nome (semibold 15 px), hora e público (13,5 px), ações (14 px). O número do dia na margem usa Figtree Light 34 px com algarismos tabulares.
- Sem caixa alta, sem sobretítulos, sem itálico de destaque. Hierarquia por tamanho, peso e posição.

## Formas

- **Objetos** têm proporção verdadeira e cantos de 1 a 3 px. O livro tem 2:3 e uma sombra de lombada à esquerda; o filme tem 2:3; o disco é quadrado e maior (104 px contra 76 px no computador); as fotos ficam numa grade 1,6 : 1 : 1 com "+N".
- **Pessoas** são redondas (44 px no computador, 34 px no celular). **Grupos** são quadrados com cantos de 9 px.
- **Controles:** só o seletor de público e os botões Guardar e Escrever são pílulas, e também as opções dos painéis do campo de escrever: a data e a precisão do lugar (Cidade, Bairro, Ponto), decisão da pessoa dona no #35. As ações do registro são ícone com rótulo, sem caixa.
- **Alvos de 44 px**, com uma exceção: o link no meio de uma frase (como "colaboradores do OpenStreetMap" no crédito da busca de lugar) fica na altura da linha. O WCAG 2.5.8 isenta o alvo dentro de texto corrido; decisão da pessoa dona no #35.
- **O feed não tem cartões.** É uma folha contínua, com registros separados por uma linha de 1 px.

## Composição

### Computador (a partir de 1100 px)

Três colunas centradas, com largura máxima de 1280 px:

1. **Menu (232 px, fixo):** marca; Início, Amigos, Grupos, Explorar; uma linha; "Seus cômodos" com Biblioteca, Locadora, Discoteca e Varal, cada um com sua cor numa forma que lembra o objeto; Guardados; o botão Escrever; a pessoa no rodapé. O item atual tem uma barra de 3 px à esquerda, na cor do café.
2. **Folha (664 px):** cabeçalho fixo com o título, uma frase curta e os filtros Tudo, Só meu, Amigos e Grupos (os três últimos só aparecem quando houver amigos ou grupos). Depois o campo de escrever e o caderno. A margem fica a 96 px da borda da folha.
3. **Estante (300 px, fixa):** "Entrou na estante" com as últimas capas de pé numa prateleira e uma frase dizendo o que entrou e onde; "Agora" com o que a pessoa está lendo ou ouvindo; "Seus grupos" com a marca e uma frase de novidade, sem números.

### Tablet (760 a 1099 px)

O menu vira só ícones (72 px) e a estante some. A folha ocupa o resto.

### Celular (até 759 px)

- Barra de cima com a marca e o calendário ("Voltar a um dia").
- A margem fica a 58 px, e o dia continua nela.
- Barra de baixo com Início, Explorar, o botão de escrever, Cômodos e Eu. A busca passa para dentro de Explorar.
- O destino de cada objeto ("Na Biblioteca, em Lidos") substitui a estante da direita.

## O campo de escrever

Fica no topo do caderno, sem cartão. A frase "O que ficou de hoje?" vem em Literata 20 px. Embaixo, uma fileira de ícones, cada um na cor do cômodo que ele acrescenta (livro, filme, disco, fotos, lugar), o seletor de público (abre em "Só eu") e o botão Guardar. No celular, o botão de escrever abre a mesma composição em tela cheia.

## O registro

- **Primeira linha:** nome (só para os outros), hora e público com ícone, separados por espaço, sem ponto do meio.
- **Texto** em Literata.
- **Objeto ligado** (se houver): a capa à esquerda; à direita, o título, o autor e o ano, a nota em estrelas pequenas na cor do cômodo e o destino ("Na Biblioteca, em Lidos"), que leva à estante.
- **Conversa:** as respostas ficam penduradas numa linha fina à esquerda, com rosto de 28 px e o nome em Figtree.
- **Ações:** Responder, Guardar e uma ação do cômodo ("Quero ver", "Quero ler", "Vou"), aparecendo ao passar o mouse ou ao focar o registro. No celular ficam sempre visíveis, só com o ícone e o rótulo no `aria-label`.

## Movimento

Um momento só: ao guardar um registro com objeto, a capa sai do registro e vai até a prateleira da estante (no celular, até o ícone Cômodos), com uma transição de elemento compartilhado (`motion`, `layoutId`). Com movimento reduzido, a capa aparece direto e a frase da estante diz o que entrou. Nada mais se mexe sozinho.

## Estados

- Foco visível com contorno de 2 px na cor anil, afastado 2 px.
- Passar o mouse num registro mostra as ações; num item do menu, escurece levemente o fundo.
- Registro recém-guardado: a frase "Guardado." perto do campo de escrever, sem cartão de aviso.
- Lista vazia: o campo de escrever e uma frase convidando a escrever o primeiro registro.

## Decisões da pessoa

- Claro e escuro são escolha da pessoa; a cor muda por cômodo nos dois.
- A página inicial é o seu caderno. Os bilhetes de amigos e grupos entram nele, e os filtros separam quando ela quiser.
- O tamanho da capa e das estrelas segue os rascunhos aprovados.

## O que fica para o construtor

- Os nomes exatos dos componentes e a divisão em arquivos, seguindo a regra de até ~300 linhas.
- Como guardar a preferência de claro, escuro ou automático (hoje o modo é guardado no perfil).
- Os ícones vêm do Phosphor, no lugar dos desenhos do rascunho.

## Referência visual

O rascunho aprovado está fora do repositório, em `.superpowers/brainstorm/proposta-feed/` (ignorado pelo git), com capturas em 1280 e 390, claro e escuro. As capas e fotos usadas nele vêm do Open Library, da Apple Music e do Wikimedia Commons; os pôsteres da Wikipédia são de uso restrito e só valem para protótipo.
