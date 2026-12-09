# Fase 4: perfil e estantes vivas

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** o perfil de `/eu` como a capa do caderno, com "agora" integrado; o diário com cor, capa, título e letra escolhidos pela pessoa; e as estantes da Biblioteca, da Locadora e da Discoteca com luz, objetos e (na Discoteca) som.

**Architecture:** três PRs pequenos e independentes contra a `main`, na ordem: (1) estantes com luz, (2) diário personalizado, (3) perfil. Um quarto PR liga foto de perfil, capa e Varal quando a fase 3 publicar `models/profile-media.ts` e `models/shelf-photos.ts`. A base visual já está nos protótipos (`app/prototipos/perfil`, `app/prototipos/luz/[comodo]`, `app/prototipos/feed?cor=&letra=`) e em `components/comodos/luz/**`, `components/prototipos/perfil/**`, `lib/diario.ts` e `lib/letras.ts`: cada tarefa promove uma parte do protótipo a código de produção, com testes.

**Tech Stack:** Next.js 16 (App Router), TypeScript strict, CSS Modules com tokens, `motion`, `pg` + node-pg-migrate (SQL), Jest 30 com `renderToString` nos testes de componente.

**Spec:** `docs/superpowers/specs/2026-12-03-quintal-design.md` (perfil pessoal, M7), `docs/superpowers/specs/2026-12-04-caderno-com-margem-design.md` (visual) e `docs/superpowers/plans/2026-12-09-roteiro-beta.md` (fase 4).

## Decisões aprovadas pela pessoa dona (09/12/2026, formulário)

- **Agora em "mesa":** os três objetos de pé, lado a lado (disco quadrado, livro e filme 2:3, 128 px de altura no computador e 92 px no celular), com um fio de 3 px na cor do cômodo em cima do verbo. À esquerda da margem, a palavra "agora" no lugar do dia.
- **Personalização estilo Tumblr:** cor, capa e letra só aparecem quando se entra no diário ou no perfil da pessoa. Na linha do tempo do círculo (fase 1), todo mundo fica na letra e na tinta padrão.
- **Estantes abrem com a luz do cômodo** (abajur, neon, palco) em 60%, e a escolha fica no aparelho, num cookie lido pelo servidor (sem flash).
- **As quatro letras:** Livro (Literata, padrão), Revista (Fraunces), Legível (Atkinson Hyperlegible Next) e Máquina (Courier Prime).

## Global Constraints

- Interface em pt-BR; sem caixa alta, sem sobretítulo, sem "·" (teste `no-middle-dot`), sem contagem.
- Cor só por token de `design/tokens.css`; as cores da sala são do objeto (como o vinil) e ficam em `components/comodos/luz/cena.module.css`.
- Texto ≥ 4,5:1 nos dois modos e em qualquer luminosidade; alvos ≥ 44 px; foco de 2 px em `--focus` afastado 2 px.
- Som desligado por padrão, só liga por clique; nenhum arquivo de áudio (Web Audio).
- Sob `prefers-reduced-motion: reduce`, nenhuma animação de luz roda (RGB, vela, globo, letreiro, caixa de som).
- `models/authorization/**` e o composer não mudam. Leituras usam `visibleMomentSql` como os modelos de estante já fazem.
- Migração nova com carimbo mais novo que o último da `main` (obstáculo 47), criada com `npm run migrations:create`.
- `npm test` com a trava (`mkdir /tmp/quintal-npm-test.lock`, obstáculo 35); antes, `nvm use`.
- Capturas em 1280, 1024, 390 e 320, claro e escuro, em cada PR com interface.

## Review Focus

1. **Luminosidade no mínimo com o abajur aceso:** nenhum texto (nome de prateleira, legenda de fita, título de disco) cai abaixo de 4,5:1; o teste de contraste da sala (Tarefa 1) cobre a parede no mínimo e no máximo.
2. **Cookie da luz adulterado** (`quintal-luz-livro=<script>` ou `abajur:9999`): a página abre com a luz padrão ou com o nível limitado a 20–100, nunca quebra (Tarefa 1, `lerCookieDaLuz`).
3. **Estante com um item só ou nenhum:** objetos não aparecem no lugar do item nem no cômodo vazio; o convite continua (Tarefa 2).
4. **Personalização inválida no envio** (`cor=vermelho`, letra que não existe): o modelo recusa com mensagem, o banco tem CHECK, e a página mostra o padrão para valores antigos (Tarefa 3).
5. **Agora de quem não registrou nada:** a seção some inteira, sem "nada aqui" nem buraco; e nunca mostra item de outra pessoa (Tarefa 5).

---

## PR 1: estantes com luz (`claude/fase4-luz`)

### Task 1: luzes, cookie e contraste da sala

**Files:**

- Modify: `components/comodos/luz/luzes.ts` (já existe no protótipo)
- Test: `tests/unit/comodos/luzes.test.ts`, `tests/unit/design/sala-contrast.test.ts`

**Interfaces:**

- Produces (já esboçado no protótipo; manter os nomes):
  - `type ComodoComLuz = "livro" | "filme" | "disco"`, `type Luz = "dia" | "abajur" | "vela" | "neon" | "rgb" | "palco" | "globo"`
  - `LUZES: Record<ComodoComLuz, { luz: Luz; nome: string }[]>` (a primeira é a padrão)
  - `NIVEL_MIN = 20`, `NIVEL_MAX = 100`, `NIVEL_PADRAO = 60`
  - `nivelValido(valor: unknown): number`, `luzValida(comodo, valor: unknown): Luz`
  - `cookieDaLuz(comodo): string` (`quintal-luz-<comodo>`), `lerCookieDaLuz(comodo, valor?: string): { luzInicial: Luz; nivelInicial: number } | null`, `gravarCookieDaLuz(comodo, { luz, nivel }): void`

- [ ] **Step 1: testes de `luzes.test.ts`:** `luzValida("livro", "neon")` → `"abajur"`; `luzValida("filme", "rgb")` → `"rgb"`; `nivelValido("9999")` → `100`; `nivelValido("abc")` → `60`; `nivelValido(3)` → `20`; `lerCookieDaLuz("disco", "globo:45")` → `{ luzInicial: "globo", nivelInicial: 45 }`; `lerCookieDaLuz("livro", "<script>")`, `lerCookieDaLuz("livro", undefined)` e `lerCookieDaLuz("livro", "neon:50")` → `null`.
- [ ] **Step 2: teste `sala-contrast.test.ts`:** lê `cena.module.css`, acha `--parede-noite` e `--parede-dia` de cada `[data-comodo]` e as tintas da sala (`--tinta`, `--tinta-2`, `--tinta-3` do bloco `:is(section, ol, h2)`), e exige `contrastRatio ≥ 4.5` de cada tinta sobre as duas paredes (usa `lib/contrast`). Mais um caso: a parede clareada pelo ambiente no máximo (`#3a3f5c`) ainda passa com `--tinta-3`.
- [ ] **Step 3: rodar e ver falhar** (`npx jest tests/unit/comodos/luzes.test.ts tests/unit/design/sala-contrast.test.ts`): o de contraste falha só se o CSS não tiver os valores; o de luzes passa contra o protótipo, então confira que cada assertiva bate num ramo real (ex.: troque `nivelValido` por identidade e veja falhar).
- [ ] **Step 4: ajustar `luzes.ts`** até passar.
- [ ] **Step 5: commit** `test: luzes das estantes e contraste da sala`.

### Task 2: as estantes reais com luz, objetos e som

**Files:**

- Modify: `app/(app)/comodos/[comodo]/page.tsx`, `components/comodos/luz/{Cena,Estantes,Objetos}.tsx`, `components/comodos/luz/cena.module.css`, `components/comodos/{biblioteca,locadora,discoteca}/*` (já com `entre` e `aoTocar` do protótipo)
- Test: `tests/unit/comodos/cena.test.tsx`, `tests/integration/app/comodos.test.ts` (estender)

**Interfaces:**

- Consumes: Task 1.
- Produces: `BibliotecaViva({ books, luzInicial?, nivelInicial? })`, `LocadoraViva({ films, ... })`, `DiscotecaViva({ discs, ... })` em `components/comodos/luz/Estantes.tsx`; `Biblioteca`, `Locadora` e `Discoteca` aceitam `entre?: (n, grupo, total) => ReactNode` e a Discoteca `aoTocar?: (girando: boolean) => void`.

- [ ] **Step 1: testes de componente (`renderToString`)** em `cena.test.tsx`:
  - `BibliotecaViva` sem luz inicial renderiza `data-luz="abajur"` e `style="--nivel:0.6"`; com `luzInicial: "dia"`, `data-luz="dia"` e o slider `disabled`.
  - Os três rádios de luz têm nomes "Abajur", "Vela" e "Dia"; o grupo tem a legenda "Luz da Biblioteca".
  - `DiscotecaViva` tem o botão "Som" com `aria-pressed="false"`; Biblioteca e Locadora não têm botão de som.
  - Todo objeto entre os itens é `<li aria-hidden="true">` e não tem elemento focável.
  - Biblioteca com um livro só: nenhum `li` de objeto antes do livro; a lista tem o livro primeiro.
  - O CSS (`cena.module.css` lido como texto) tem um bloco `prefers-reduced-motion: reduce` com `animation: none`.
- [ ] **Step 2: integração** em `comodos.test.ts`: a Biblioteca da Ana abre com `data-luz="abajur"`; com o cookie `quintal-luz-livro=dia:40`, abre com `data-luz="dia"`; com `quintal-luz-livro=lixo`, abre com `abajur`; a Bia continua sem ver os itens da Ana (caso de quem não pode ver); cômodo vazio continua com o convite e sem a sala.
- [ ] **Step 3: rodar e ver falhar.**
- [ ] **Step 4: implementar:** a página lê `cookies().get(cookieDaLuz(comodo))` com `lerCookieDaLuz` e troca `Biblioteca`, `Locadora` e `Discoteca` pelas versões `*Viva`; o convite (cômodo vazio) fica sem sala. O protótipo `app/prototipos/luz/[comodo]` passa a ser a referência visual e fica.
- [ ] **Step 5: rodar a suíte com a trava** (`npm test`), Prettier, ESLint e typecheck.
- [ ] **Step 6: capturas** de `/comodos/biblioteca`, `/locadora` e `/discoteca` (com um disco tocando) em 1280, 1024, 390 e 320, claro e escuro, com uma sessão de teste (obstáculo 25), e uma sob movimento reduzido.
- [ ] **Step 7: commit** `feat: estantes com luz, objetos e som na Discoteca` e abrir o PR.

## PR 2: diário personalizado (`claude/fase4-diario`)

### Task 3: migração e modelo do estilo do diário

**Files:**

- Create: `infra/migrations/<carimbo>_diary-style.sql`, `models/diary-style.ts`
- Modify: `lib/diario.ts` (já existe)
- Test: `tests/integration/models/diary-style.test.ts`, `tests/unit/lib/diario.test.ts`

**Interfaces:**

- Produces:
  - Colunas em `users`: `diary_color text NOT NULL DEFAULT 'cafe' CHECK (diary_color IN ('cafe','ameixa','grafite','oliva'))`, `diary_cover text NOT NULL DEFAULT 'lisa' CHECK (diary_cover IN ('lisa','pauta','quadriculado','pontilhado'))`, `diary_font text NOT NULL DEFAULT 'livro' CHECK (diary_font IN ('livro','revista','legivel','maquina'))`. Nomeie os CHECK pelo padrão do Postgres ou deixe sem nome (obstáculo 38). Down tira as três.
  - `findDiaryStyle(viewer: Viewer, ownerId: string): Promise<EstiloDiario>` — hoje só o próprio viewer (`ownerId !== viewer.id` → `NotFoundError`); a fase 1 troca pela regra de perfil.
  - `updateDiaryStyle(viewer: Viewer, input: { cor: string; capa: string; letra: string }): Promise<void>` — só do próprio viewer.
  - Em `lib/diario.ts`: `estiloValido(input): EstiloDiario` lança `ValidationError("Escolha uma das opções.")` para valor fora das listas; `estiloDoDiario(estilo)` passa a definir `--cafe` e `--font-escrita` (não mais `--font-read`).

- [ ] **Step 1: testes unitários** (`diario.test.ts`): `estiloValido({ cor: "ameixa", capa: "pauta", letra: "maquina" })` devolve o mesmo; `cor: "vermelho"` lança "Escolha uma das opções."; cada cor de `CORES` passa ≥ 4,5:1 sobre papel, folha e bilhete nos dois modos (valores de `contrast.test.ts`), e nenhuma é igual a uma cor de cômodo; `estiloDoDiario` devolve `--font-escrita` e não `--font-read`.
- [ ] **Step 2: testes de integração** (`diary-style.test.ts`): sem escolha, `findDiaryStyle(ana, ana.id)` é `ESTILO_PADRAO`; `updateDiaryStyle` grava e relê; valor inválido não grava; `findDiaryStyle(bia, ana.id)` → `NotFoundError` (quem não pode ver); o CHECK do banco recusa `UPDATE users SET diary_font = 'comic'`.
- [ ] **Step 3: ver falhar; criar a migração** (`npm run migrations:create -- diary-style`) **e o modelo; ver passar.**
- [ ] **Step 4: commit** `feat: estilo do diário (cor, capa e letra) no perfil`.

### Task 4: a letra e a tinta no diário, e o formulário em /eu

**Files:**

- Modify: `design/tokens.css` (novo `--font-escrita: var(--font-read)`), `components/entry/entry.module.css` (o texto do registro usa `--font-escrita`; título da obra continua em `--font-read`), `components/composer/composer.module.css` (campo de escrever usa `--font-escrita`), `app/layout.tsx` (classes de `lib/letras.ts` no `<html>`), `app/(app)/diario/(lista)/page.tsx` (o `<main>` recebe `style={estiloDoDiario(await findDiaryStyle(viewer, viewer.id))}`), `app/(app)/eu/actions.ts` (`updateDiaryStyleAction`), `app/(app)/eu/page.tsx`
- Create: `components/profile/DiaryStyleForm.tsx` (promove `components/prototipos/perfil/Personalizar.tsx`; funciona sem script, com `useActionState`, rádios nativos)
- Test: `tests/unit/app/diary-style-form.test.tsx`, `tests/integration/pages/diario.test.ts` (estender), `tests/integration/app/diary-style-actions.test.ts`

**Interfaces:**

- Consumes: Task 3.
- Produces: `updateDiaryStyleAction(previous: DiaryStyleState, formData: FormData): Promise<DiaryStyleState>` com campos `cor`, `capa`, `letra`; `DiaryStyleState = { ok: true; saved?: boolean } | { ok: false; message: string }`.

- [ ] **Step 1: testes:** o formulário renderiza quatro cores, quatro capas, quatro letras e a capa "Foto" desabilitada até a fase 3; cada grupo é um `fieldset` com `legend`; o escolhido vem `checked`. A ação grava e devolve `{ ok: true, saved: true }`; `cor=vermelho` devolve a mensagem; sem sessão, redireciona como as outras ações. O diário da Ana com Máquina tem `--font-escrita:var(--font-courier)` no `<main>`; a página de busca e os Cômodos não têm (estilo só no diário e no perfil).
- [ ] **Step 2: ver falhar; implementar; ver passar.**
- [ ] **Step 3: capturas** do diário com cada letra (1280 e 390, claro e escuro) e conferir a margem em 320 com "domingo,".
- [ ] **Step 4: `npm test` com a trava, lint, typecheck; commit** `feat: cor, capa e letra do diário escolhidas em /eu` **e abrir o PR.**

## PR 3: perfil (`claude/fase4-perfil`)

### Task 5: o "agora"

**Files:**

- Create: `models/agora.ts`
- Test: `tests/integration/models/agora.test.ts`

**Interfaces:**

- Produces:

  ```ts
  export type AgoraItem = {
    comodo: "disco" | "livro" | "filme";
    verbo: "Ouvindo" | "Lendo" | "Li por último" | "Vi por último";
    item: ShelfObject;
  };
  export async function findAgora(viewer: Viewer): Promise<AgoraItem[]>;
  ```

  Usa `listShelfDiscs`, `listShelfBooks` e `listShelfFilms` com `limit: 1`/poucos e o adaptador `doModelo`: disco mais novo ("Ouvindo"); livro com status `doing` mais novo ("Lendo"), senão o `done` mais novo ("Li por último"); filme `done` ou `again` mais novo ("Vi por último"). Ordem fixa: disco, livro, filme; o que não existe some.

- [ ] **Step 1: testes:** sem registros → `[]`; com um livro `doing` e um `done` mais novo, vem "Lendo" com o `doing`; só `done` → "Li por último"; filme `want` não entra; nada da Bia aparece para a Ana (quem não pode ver); registro apagado não aparece.
- [ ] **Step 2: ver falhar; implementar; ver passar; commit** `feat: o agora do perfil`.

### Task 6: /eu como a capa do caderno

**Files:**

- Create: `components/profile/Perfil.tsx`, `components/profile/AgoraMesa.tsx`, `components/profile/capa.module.css` (promovem `components/prototipos/perfil/*`; cada arquivo abaixo de 300 linhas)
- Modify: `app/(app)/eu/page.tsx`, `components/profile/profile.module.css` (tirar `text-transform: uppercase` de `.sectionTitle`), `components/profile/ProfileForm.tsx` (fica em `#editar`, aberto por "Editar perfil")
- Test: `tests/unit/app/perfil.test.tsx`, `tests/integration/pages/perfil.test.ts`

**Interfaces:**

- Consumes: Tasks 3 e 5; `Avatar` e `lib/avatar` (iniciais e cor até a fase 3).
- Produces: `Perfil({ pessoa: { id, name, diaryTitle, bio }, estilo: EstiloDiario, agora: AgoraItem[], editar: boolean })`. O botão "Trocar capa" e a câmera do rosto não aparecem até a Tarefa 7 (nada de botão morto).

- [ ] **Step 1: testes:** a capa tem `data-capa` do estilo e a etiqueta com o título do diário (ou "Meu diário"); o `h1` é o nome; "agora" é um `h2` e cada objeto é um link para o cômodo com o nome da obra no texto; sem agora, nem o `h2` nem a lista; sem bio, sem parágrafo vazio; a página `/eu` da Ana mostra o agora dela e não o da Bia; sem sessão, `/eu` responde como hoje.
- [ ] **Step 2: ver falhar; implementar; ver passar.**
- [ ] **Step 3: capturas** em 1280, 1024, 390 e 320, claro e escuro, com e sem agora, com capa lisa e pautada.
- [ ] **Step 4: `npm test` com a trava, lint, typecheck; commit** `feat: perfil como a capa do caderno, com o agora` **e abrir o PR.**

## PR 4 (depois da fase 3): foto, capa e Varal (`claude/fase4-fotos`)

### Task 7: foto de perfil e capa com foto

**Files:**

- Modify: `components/profile/Perfil.tsx`, `components/profile/Avatar.tsx` (aceita `photo?: PhotoRef`), `components/profile/DiaryStyleForm.tsx` (a capa "Foto" habilita), `app/(app)/eu/page.tsx`
- Create: `components/profile/TrocarFoto.tsx` (cliente: escolhe arquivo, usa o envio da fase 3 com `purpose: "avatar"` ou `"cover"`, chama `PUT /api/v1/me/photo` ou `/api/v1/me/cover`, `router.refresh()`)
- Test: `tests/unit/app/perfil-foto.test.tsx`, `tests/integration/pages/perfil.test.ts` (estender)

**Interfaces:**

- Consumes (fase 3): `findProfilePhotos(viewer, ownerId): Promise<{ avatar: PhotoRef | null; cover: PhotoRef | null }>`, `PhotoRef = { mediaId, src, fullSrc, width, height, placeholder, alt }`, as rotas `PUT /api/v1/me/photo|cover` com `{ mediaId: string | null }`, e o upload `POST /api/v1/media/uploads` + `/complete`. Imagens com `next/image` `unoptimized` (a fase 3 explica por quê).

- [ ] **Step 1: testes:** com foto, o rosto é `<img>` com `alt=""` (o nome está ao lado) e a capa usa a foto com a etiqueta por cima; sem foto, iniciais e o padrão; "Trocar capa" e "Trocar foto" são botões de 44 px com nome acessível; "Tirar foto" volta às iniciais; a Bia não vê a foto da Ana (404 da rota da fase 3).
- [ ] **Step 2: ver falhar; implementar; ver passar; capturas; commit** `feat: foto de perfil e capa no perfil`.

### Task 8: o Varal com fotos

**Files:**

- Modify: `app/(app)/comodos/[comodo]/page.tsx` (o Varal lê `listShelfPhotos`), promovendo `components/prototipos/varal/*` para `components/comodos/varal/*`
- Test: `tests/unit/comodos/varal.test.tsx`, `tests/integration/app/comodos.test.ts`

**Interfaces:**

- Consumes (fase 3): `listShelfPhotos(viewer, { limit?: number }): Promise<ShelfPhoto[]>`.

- [ ] **Step 1: testes:** o Varal da Ana mostra as fotos dela, mais novas primeiro, com o lugar quando houver; a Bia não vê; sem fotos, o convite; nenhuma foto com `alt` vazio quando a pessoa escreveu descrição.
- [ ] **Step 2: ver falhar; implementar; ver passar; capturas; commit** `feat: o Varal com as fotos dos registros` **e abrir o PR.**

## Fora desta fase

- Aplicar o estilo na página-diário de outra pessoa e no "Ver como…": é da fase 1, que usa `findDiaryStyle` e `estiloDoDiario` (nota deixada na pasta das sessões).
- Varal com luz (varal de lâmpadas): depois do beta, se a pessoa pedir.
