# Quintal — guia do projeto para agentes

Este arquivo é a spec viva do projeto: todo agente lê antes de começar. Cada problema descoberto vira uma entrada em **Obstáculos conhecidos**, para a próxima sessão não tropeçar de novo. Regras do Next.js 16 instalado: @AGENTS.md

## O que é

Diário de momentos e gostos em que cada página escolhe quem pode ler. Tudo nasce privado ("Só eu"); a pessoa divide com o círculo, com pessoas escolhidas, com uma comunidade ou por link secreto. Os gostos (livros, filmes, discos, viagens) viram os **Cômodos**: Biblioteca, Locadora, Discoteca e Varal.

- Design aprovado e ajustes: `docs/superpowers/specs/2026-12-03-quintal-design.md` (a autoridade nas regras de produto) e `docs/superpowers/specs/2026-12-04-caderno-com-margem-design.md` (a autoridade no visual).
- Planos de execução: `docs/superpowers/plans/` (M0 fundação, M1 meu diário).
- Telas de referência: `design/mockups/` (index, estantes) e o protótipo `app/prototipos/biblioteca`.
- Pesquisa completa: fora do repositório, em `~/Documents/Projects/reports/`.

## Papéis (do jeito Extreme Programming)

- **A pessoa dona do projeto decide o quê e o porquê**: escopo, prioridade, visual, o que é aceitável para privacidade. Pergunte quando a decisão é dela.
- **O agente decide o como**, em passos pequenos, com teste antes do código.
- **O agente não diz só sim.** Se o pedido superengenheira, fere o design ou abre risco de privacidade, diga e proponha o simples.
- **Nunca delegado ao agente sem confirmação**: merge no `main`, push em branch dos outros, criar contas ou chaves, mudar quem vê o quê no modelo de autorização, apagar dados.

## Stack e comandos

Next.js 16 (App Router) + TypeScript strict · Postgres 18 (Docker local na porta **5433**, Neon `aws-sa-east-1` em produção) · `pg` + node-pg-migrate (SQL, sem ORM) · Better Auth (M1) · Jest 30 · Vercel `gru1`.

```bash
nvm use                      # Node 24 (CI e Vercel usam 24)
npm run dev                  # sobe Postgres, espera, migra e roda o next dev
npm test                     # Postgres + next dev + Jest, de ponta a ponta
npm run lint:prettier:check && npm run lint:eslint:check && npm run typecheck
npm run migrations:create -- nome   # nova migração .sql
```

Imports pela raiz (`import database from "infra/database"`). Estrutura: `app/` (páginas e `app/api/v1/**`), `models/` (regras, sempre recebendo o `viewer`), `models/authorization/` (o único lugar que decide quem vê o quê), `infra/` (banco, migrações, e-mail, erros), `lib/` (funções puras), `components/`, `tests/unit` e `tests/integration`.

## Regras de trabalho

1. **Commits pequenos e sempre verdes.** Cada commit passa em Prettier, ESLint, typecheck e testes. Nada de "conserto depois".
2. **Teste antes do código** (RED → GREEN). Um teste que passa antes da implementação existir é um defeito do teste.
3. **Um branch por frente, PR pequeno, o merge é da pessoa.** Mensagens de commit em pt-BR: `tipo: descrição` e a linha `Co-Authored-By` pedida pela sessão.
4. **Refatoração contínua.** Nenhum arquivo passa de ~300 linhas sem uma divisão discutida; componente novo em vez de crescer o antigo.
5. **Segurança é hábito, não fase**: valide entrada nas bordas, use o predicado de visibilidade em toda leitura, 404 (nunca 403) para o que a pessoa não pode ver, logs sem conteúdo de momento, e-mail, token ou termo de busca.
6. **Documentação na hora**: ao descobrir um obstáculo, escreva-o abaixo (ou no corpo do PR, se outro agente cuida deste arquivo).
7. **Simples primeiro.** Se a solução precisa de uma máquina de estados de 8 estados, provavelmente cabe em 4.

## Regras do produto que nenhum código pode quebrar

- Tudo nasce "Só eu". Ler alguém não dá acesso a você (leitura assimétrica).
- Privado inclui metadados: quem não tem acesso não vê datas, contagens nem buracos.
- Sem streaks, sem números de popularidade no diário e no círculo, sem feed algorítmico; listas terminam ("Você está em dia").
- Lugar nunca em tempo real; fotos sem EXIF/GPS.
- Interface em pt-BR, datas com `Intl`, relógio de 24 h, fuso padrão `America/Sao_Paulo`.

## Design

A identidade é o **caderno com margem** (spec em `docs/superpowers/specs/2026-12-04-caderno-com-margem-design.md`, rascunho aprovado fora do repositório em `.superpowers/brainstorm/proposta-feed/`).

- **Modo claro ou escuro, escolha da pessoa; cor por cômodo.** O modo é claro, escuro ou automático (o do aparelho), escolhido em `/eu` e guardado no cookie `quintal-tema`. Café e Vinho deixaram de ser modos. A cor diz de que cômodo algo é, nunca enfeita.
- **Tokens únicos em `design/tokens.css`**, com `light-dark()`. Nada de cor solta em componente. Os nomes novos: `--papel` (fundo), `--folha` (a coluna do caderno), `--tinta`, `--tinta-2` e `--tinta-3` (texto, do mais forte ao mais leve), `--pauta` (linhas finas), `--margem` (a linha da margem), `--cafe` (marca e diário), `--bilhete` (fundo do que chega dos outros) e as cores de cômodo `--comodo-livro`, `--comodo-filme`, `--comodo-disco` e `--comodo-foto`. Para forma: `--margem-x`, `--raio-objeto`, `--raio-grupo` e `--sombra-objeto`. Os nomes antigos (`--ink`, `--surface`, `--brand`…) só apontam para os novos enquanto as telas migram: não use em código novo.
- **A margem é a assinatura.** Uma linha vertical a 96 px da borda da folha no computador e a 58 px no celular (`--margem-x`). À esquerda fica o dia (Figtree Light 34 px, algarismos tabulares); o trecho ao lado de cada registro leva a cor do cômodo do objeto ligado, e o rosto de quem escreveu fica em cima da linha. Página dentro da casca ocupa a folha inteira: um `max-width` próprio afasta a margem da borda.
- **Formas:** objeto com proporção verdadeira e cantos de 1 a 3 px (livro e filme 2:3, disco quadrado); pessoa redonda; grupo quadrado com cantos de 9 px. Só o seletor de público, Guardar e Escrever são pílulas. O feed não tem cartões: é uma folha contínua, com registros separados por uma linha de 1 px.
- **Sem caixa alta, sem ponto do meio, sem contagem.** Nada de sobretítulos, metadados ligados por "·" (há teste em `tests/unit/design/no-middle-dot.test.ts`), setas no fim de link ou números de curtidas, seguidores e respostas.
- Fontes: Literata só para escrita (o texto das pessoas, o título da obra e o da página) e Figtree para a interface, via `next/font`. Ícones: Phosphor.
- WCAG 2.2 AA: texto ≥ 4,5:1 nos dois modos (há teste em `tests/unit/design/contrast.test.ts`), alvos ≥ 44 px, foco visível de 2 px em anil afastado 2 px, nada se mexe com movimento reduzido.
- Movimento com `motion`: um momento só, a capa indo do registro para a estante ao guardar. Conteúdo real (capas, pôsteres, fotos) em vez de desenho.
- Conferir telas com o Playwright CLI (`playwright-cli`) em 1280, 1024, 390 e 320, claro e escuro, antes de abrir o PR. Em 320, olhe a margem com "domingo," e com um registro só de ano.

## Checklist antes do PR

- [ ] Testes novos cobrem o que mudou (inclui um caso de quem **não** pode ver).
- [ ] `npm test`, Prettier, ESLint e typecheck verdes.
- [ ] Nenhum segredo, nome real de terceiro ou dado pessoal no diff.
- [ ] Telas conferidas com capturas (quando houver interface).
- [ ] Obstáculos novos anotados.

## Obstáculos conhecidos

1. **node-pg-migrate 9 é só ESM** e o Jest do `next/jest` não carrega a cadeia (glob, jiti). `infra/migrator.ts` chama a CLI num processo separado.
2. **`tsx` não entende `baseUrl`**: scripts em `infra/scripts/` importam por caminho relativo.
3. **Docker é o OrbStack** nesta máquina; o Postgres do projeto usa a porta 5433 para não brigar com o clone-tabnews.
4. **`next dev` 16.5 reescreve `AGENTS.md`**: mantenha-o versionado.
5. **Capas do Open Library** redirecionam para `archive.org` (use `-L` no curl); algumas edições não têm capa. Edições estrangeiras podem mostrar o título em outra língua.
6. **Playwright CLI bloqueia `file://`**: sirva a pasta com `python3 -m http.server` ou use o `next dev`.
7. **Resend sem domínio verificado** só entrega para o e-mail do dono da conta (por isso o domínio entra antes da M3).
8. **O GitHub exige o escopo `workflow`** para enviar arquivos de `.github/workflows`; o login do `gh` precisa dele.
9. **Prints de referência** (`design/referencias/*`) ficam fora do repositório público: direito de imagem e dados de terceiros.
10. **Node 26 no shell, worktree sem `node_modules`**: o terminal abre em Node 26; rode `nvm use && npm ci` antes de lint, typecheck ou Jest. O `npm ci` (npm 11) bloqueia os install scripts de `esbuild`, `fsevents` e `@parcel/watcher`, e `tsx` e `next dev` funcionam assim mesmo.
11. **`npm test -- <caminhos>` não filtra**: o script sobe o `next dev` e o Jest roda tudo.
12. **Os worktrees dividem um só container `quintal-postgres`**: um `services:up` com compose diferente (outra imagem ou outro `environment` no compose) recria o container. Os dados ficam no volume `quintal-pgdata` e sobrevivem, mas usuário e senha só valem na criação do volume: para trocá-los, `docker compose -f infra/compose.yaml down` e `docker volume rm quintal-pgdata` (apaga os bancos de dev). Suba o compose só de um worktree em dia com a `main`. Um compose antigo, com o Postgres 17, não abre o volume do 18 e o container não sobe.
13. **ESLint (flat config) não lê o `.gitignore`**: pastas geradas (como `coverage/`) vão nos `globalIgnores` do `eslint.config.mjs`.
14. **A cobertura não enxerga as rotas de `app/`**: elas rodam no processo do `next dev`. Para medir, teste o handler importado além do teste por HTTP.
15. **Neon com `sslmode=require` gera aviso a cada conexão** no `pg` 8.23. Use `sslmode=verify-full` nas variáveis da Vercel.
16. **O `fetch` do Node não manda `Origin`** e o Better Auth recusa (403 `MISSING_OR_NULL_ORIGIN`). Os testes mandam `origin`, como um navegador; não afrouxe o CSRF.
17. **iTunes Search API**: não acha filmes (pôster de filme vem do TMDB, que pede chave) e limita cerca de 20 pedidos por minuto, respondendo com corpo vazio quando passa.
18. **Wikimedia só serve miniaturas em degraus** (250, 330, 500, 960, 1280 px); arredonde para cima. Pôster da Wikipédia é de uso restrito: só em protótipo.
19. **Nome de arquivo com acento quebra o preload** de imagem com `fetchPriority="high"` (codificação dupla no cabeçalho `Link`). Codifique o nome com `encodeURIComponent`.
20. **O atributo `height` do `<img>` vence o `aspect-ratio`** do CSS: use `height: auto` quando o quadro vier da proporção.
21. **O `click` do Playwright espera o elemento parar**: em elementos animados, teste com foco + Enter ou com movimento reduzido.
22. **O modo estrito roda os efeitos duas vezes**: devolva o foco de um diálogo de forma síncrona, nunca com `requestAnimationFrame` na limpeza.
23. **O Wikimedia responde 429 ao `/_next/image`** quando várias miniaturas são pedidas de uma vez com o cache frio (o otimizador busca do servidor). É passageiro: espere alguns segundos e recarregue; o que já foi otimizado fica em cache.
24. **`useReducedMotion` do `motion` é `null` no servidor**: uma página que já chega com a animação marcada (`?salvo=1` recarregado) e movimento reduzido no aparelho hidrata com atributos diferentes (aviso só em dev). O CSS em `@media (prefers-reduced-motion: reduce)` segura a capa parada.
25. **Cadastro fechado também em dev**: o link mágico só sai para o `ADMIN_EMAIL` ou para quem já está em `users`. Para uma sessão de teste, crie a pessoa no banco local (como faz `orchestrator.createUser`), peça o link em `/entrar` e abra o e-mail no Mailpit (`http://localhost:8025`).
26. **`npm test` apaga o banco de dev**: os testes de integração derrubam o schema `public`. Rode a suíte antes de montar dados para capturas, não depois.
27. **A margem do celular é estreita (58 px)**: "domingo," e "segunda," a 13 px e o ano sozinho a 26 px passavam da margem e cortavam em 320 px. Um texto novo ali precisa caber em 50 px.
28. **Texto em `px` não cresce com o tamanho de fonte do navegador**: o zoom (Ctrl +) aumenta tudo, mas quem só aumenta a fonte padrão vê a interface crescer (em `rem`) e o texto dos registros parado (17 px). Medido com `html { font-size: 200% }`.
29. **Registros do mesmo minuto não saem do mais novo para o mais velho**: a hora é guardada até o minuto e o desempate é pelo `id` (um UUID aleatório). A estante ordena por `created_at`, então o disco mais novo da estante pode não ser o primeiro do diário.
30. **A CSP não tem host de imagem nem nonce em `style-src`**: capas e pôsteres passam pelo `/_next/image` (o navegador só fala com o Quintal) e o `motion` escreve `style` inline; com um nonce em `style-src`, o navegador ignoraria o `'unsafe-inline'`. Imagem pública nova de fora entra em `images.remotePatterns`, nunca na CSP. A única origem de fora é a do bucket de fotos (`storageOrigin()`, em `infra/storage/origin.ts`), em `img-src` e `connect-src`: o 302 da foto e o PUT do upload vão direto ao R2. Ela vem do ambiente sem `getStorage()` e nunca lança (o `proxy.ts` roda em toda requisição); com o driver local, a CSP fica igual.
31. **`pg_dump` com `sslmode=verify-full` precisa de `sslrootcert=system`**: sem ele, o cliente do Postgres não acha a CA e recusa o Neon. A `DATABASE_URL_UNPOOLED` do backup termina em `?sslmode=verify-full&sslrootcert=system`.
32. **Build de produção local** (`next build && next start`) não lê o `.env.development`: exporte as variáveis antes e aponte `BETTER_AUTH_URL` para a porta usada, ou o login falha.
33. **`npm ci` antes de um `pull` que traz dependência nova** deixa o `next dev` respondendo 500: puxe primeiro, depois `npm ci`, depois suba o servidor.
34. **O cache do Jest pode guardar um teste antigo** depois de uma edição feita fora do editor (por exemplo, `sed -i`): a falha mostra o código de antes. Rode `npx jest --clearCache` e repita.
35. **Várias sessões no mesmo Docker**: o `npm test` apaga o `quintal_dev` e só fala com a porta 3000, então roda uma sessão de cada vez. Pegue a trava com `mkdir /tmp/quintal-npm-test.lock` (se falhar, espere), solte com `trap 'rmdir /tmp/quintal-npm-test.lock' EXIT` e nunca pare o servidor de outra sessão. Para dev e capturas, use outra porta e um banco seu.
36. **Previews com banco por PR copiam a produção**: a integração Neon ↔ Vercel cria cada branch de preview a partir do branch padrão, com os dados reais. Hoje os dados são só da pessoa dona e o preview é protegido. Antes da M3, troque para previews sem dados reais.
37. **O Open Library às vezes devolve acentos decompostos (NFD)**, como em "João Guimarães Rosa". Normalize para NFC na entrada: sem isso, comparação, busca e o `getByRole` do Playwright falham.
38. **O Postgres já nomeia o CHECK de uma coluna** como `<tabela>_<coluna>_check`. Um `ADD CONSTRAINT` com esse nome na mesma migração colide.
39. **`npx jest` com vários arquivos de integração precisa de `--runInBand`**: sem ele, os arquivos rodam em paralelo no mesmo banco e as migrações falham.
40. **O OrbStack trava com pouca memória livre**: `docker ps` e o Postgres param de responder (a porta abre, mas a conexão expira) e todo `next dev` fica pendurado. Depois de reiniciá-lo, o Mailpit pode ficar parado: `docker compose -f infra/compose.yaml up -d mailpit` sobe só ele.
41. **O Jest não carrega o Better Auth** (só ESM), como o node-pg-migrate. Para testar o `lib/auth` sem o `next dev`, rode um script `.mts` com o `tsx` num processo separado (exemplo: `tests/fixtures/passkey-rp-probe.mts`).
42. **Hook `before` do Better Auth não apaga chaves**: o contexto é mesclado com `defu`, que ignora `undefined`. Para tirar um campo, troque por `""`.
43. **Criar passkey pede sessão fresca** (`freshAge`, 1 dia): sessão renovada não conta, vale o `created_at`.
44. **WebAuthn no `playwright-cli`**: `run-code` com `page.context().newCDPSession(page)`, `WebAuthn.enable` e `WebAuthn.addVirtualAuthenticator` (`ctap2`, `internal`, `automaticPresenceSimulation: true`). Sem autenticador virtual, o Chrome espera o diálogo nativo.
45. **A CSP só aceita imagens da própria origem e do bucket de fotos**: capa e pôster passam pelo `next/image` otimizado (`<img>` direto ou `unoptimized` de um host de fora não carregam). Foto privada é o contrário: `next/image` com `unoptimized` (o otimizador guardaria a foto num cache de todos) e a rota `/api/v1/media/<id>/<variante>`, que confere a permissão e redireciona para a URL assinada.
46. **O Wikimedia responde 429 ao otimizador de imagens** quando recebe muitas de uma vez. Para capturas, aqueça o cache abrindo uma imagem por vez.
47. **Migração de branch aberto precisa de carimbo mais novo que o da `main`**: o node-pg-migrate recusa rodar uma migração mais antiga que outra já aplicada, em produção e no banco de preview compartilhado. Antes do merge, renomeie a migração para um carimbo novo se outra entrou na `main` depois dela.
48. **Driver local de mídia**: em dev e teste as fotos vão para `<worktree>/.storage/`, gravadas pelo `next dev` da porta 3000; o Jest lê o `.storage` do próprio diretório. Se o servidor da porta 3000 for de outro worktree, `head` e `get` nos testes voltam null sem motivo aparente. O `npm test` não apaga o `.storage`; os testes de mídia limpam `raw/` e `media/` sozinhos.
49. **Mídia na Vercel**: sem `STORAGE_DRIVER=r2` e as quatro `R2_PHOTOS_*`, toda rota de mídia responde 500 e o resto do app funciona. `R2_PHOTOS_ENDPOINT` vai sem caminho (sem o nome do bucket no fim).
50. **`heic-to` só na versão `heic-to/csp`**: a versão padrão usa `eval` no worker e falha calada com a nossa CSP (sem `'unsafe-eval'`). A `csp` não usa `eval` nem WebAssembly (libheif em asm.js) e roda num worker de `blob:`, que o `'strict-dynamic'` aceita: nenhuma diretiva nova. Conferido só no Chrome com a CSP de produção; Safari e Firefox no Mac ainda não. É grande (3 MB): só a importação dinâmica, quando aparece um HEIC. O seletor usa `accept="image/*"`, sem `.heic,.heif`: assim o iOS converte o HEIC para JPEG antes de entregar, porque converter 24 ou 48 MP no navegador passa do limite de canvas do iOS (~16,7 MP) e da memória. O `heic-to` fica para o HEIC escolhido no computador. Falta conferir num iPhone de verdade.
51. **Photon (`photon.komoot.io`)**: as camadas conferem com o plano (`city`; `district` e `locality`), mas o ponto não tem camada e vem misturado com divisões do mapa, então o filtro é nosso: cai o resultado sem `name` (endereço puro) e o de `osm_key` `place`, `highway` ou `boundary` (o `boundary` fora do plano); um lugar com nome e `housenumber` fica. Uma cidade vem sem `city` (o nome já é a cidade, só há `state`); bairro e ponto trazem `city`. A mesma linha de `places` serve a qualquer precisão (`UNIQUE (osm_type, osm_id)`): a busca mais recente fixa a precisão gravada. O Photon público pede uso leve; o cache de 10 minutos e o limite de 30 por minuto seguram o volume. O `lang` público só aceita `default`, `de`, `en` e `fr` (`lang=pt` responde 400): fica `default`, o nome local, em português no Brasil. Dois objetos com o mesmo nome e o mesmo detalhe (`placeDetail`) aparecem uma vez só.
52. **Item de grade com chip `nowrap` precisa de `min-width: 0`**: o `.tools` do composer é item de grade com `min-width: auto`, e um nome longo no chip alargava a folha inteira em 320 px (o X de "Tirar" saía da tela). Com `min-width: 0`, o texto corta com reticências.
