# Caderno com margem: plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Trocar o visual genérico da M1 pela identidade "caderno com margem": casca de três colunas, margem com o dia e a cor do cômodo, registro sem cartão, campo de escrever enxuto, estante à direita, e uma página de protótipo com todos os tipos de registro.

**Architecture:** Os tokens mudam de valor e ganham as cores de cômodo, sem renomear o que os componentes já usam. Uma casca nova (`AppShell`) substitui o layout de barra única. O `MomentCard` vira `Entry`, que aceita o momento real e também as variantes de amigo e de grupo, usadas com dados fixos em `/prototipos/feed`. A estante da direita e a página da Discoteca leem os discos dos registros pelo predicado de visibilidade.

**Tech Stack:** Next.js 16 (App Router, Server Components), TypeScript strict, CSS Modules com `design/tokens.css`, `@phosphor-icons/react` 2.1, `motion`, Jest 30 (`renderToString` em ambiente node para componentes, HTTP contra `next dev` para integração), `playwright-cli` para capturas.

**Spec:** `docs/superpowers/specs/2026-12-04-caderno-com-margem-design.md`

## Global Constraints

- Branch `design/caderno-com-margem`, que nasce do `claude/m1-meu-diario-cfcc01` em `769e258`. A M1 está pausada; este trabalho entra antes das Tasks 11 a 14 dela.
- Cor só por token de `design/tokens.css`. Nada de hex em componente.
- Valores da spec, exatos: `--papel #FAFAF7 / #1B1714`, `--folha #FFFFFF / #221D19`, `--tinta #24201D / #EDE8E1`, `--tinta-2 #5F5852 / #BDB5AB`, `--tinta-3 #716A63 / #948B81`, `--pauta #E6E2DA / #352F29`, `--margem #D9D3C9 / #4A423A`, `--cafe #7A4A2E / #DCAE88`, `--comodo-livro #1E6A4E / #7FD1AE`, `--comodo-filme #8E2440 / #F09AB0`, `--comodo-disco #2C3E9E / #A9B8FF`, `--comodo-foto #96590C / #F0B860`.
- Margem a 96 px da borda da folha no computador, 58 px no celular. Casca: menu 232 px, folha 664 px, estante 300 px, a partir de 1100 px; menu de ícones (72 px) e sem estante de 760 a 1099 px; barra de baixo até 759 px.
- Literata só para escrita (texto 17 px, entrelinha 1,6; título da obra semibold 18 px; título da página semibold 26 px). Figtree para interface; dia na margem em Figtree 300, 34 px, `font-variant-numeric: tabular-nums`.
- Sem caixa alta, sem sobretítulos, sem ponto do meio entre metadados, sem seta no fim de link, sem contagem de curtidas, seguidores ou respostas.
- Objetos com cantos de 1 a 3 px; pessoas redondas; grupos quadrados com 9 px. Só o seletor de público, Guardar e Escrever são pílulas.
- Texto em pt-BR, datas com `Intl`, 24 h, fuso `America/Sao_Paulo` por padrão.
- WCAG 2.2 AA: texto ≥ 4,5:1 nos dois modos, alvos ≥ 44 px, foco visível (2 px anil, afastado 2 px), nada se mexe com `prefers-reduced-motion: reduce`.
- Arquivo de até ~300 linhas; componente novo em vez de crescer o antigo.
- Commits pequenos e verdes em pt-BR (`tipo: descrição`) com a linha `Co-Authored-By` pedida pela sessão.

## Review Focus

1. **Texto sem espaços ou muito longo** (URL, palavra de 80 letras) num registro: quebra dentro da coluna e nunca invade a margem nem a estante. Teste na Task 4.
2. **Momento com precisão de dia, mês ou ano:** sem hora na linha de cima, e a margem mostra "nov." com "2026" embaixo (mês) ou só "2025" (ano), nunca um dia inventado. Teste na Task 3.
3. **Música sem capa ou com capa que falha:** vira a linha de música com ícone, a margem continua anil, e a estante não mostra quadro vazio. Testes nas Tasks 4 e 6.
4. **Modo do aparelho sem cookie** (Automático): os tokens seguem `prefers-color-scheme` pelo `light-dark()`; o contraste vale nos dois. Teste na Task 1 e captura na Task 9.
5. **320 px de largura ou texto a 200%:** a margem de 58 px e a barra de baixo não cortam nem sobrepõem o nome do amigo; as ações continuam com nome acessível. Captura na Task 9 e teste de `aria-label` na Task 4.

---

## Mapa de arquivos

| Arquivo                                                                                        | Responsabilidade                                                          |
| ---------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------- |
| `design/tokens.css`                                                                            | valores novos, cores de cômodo e medidas da margem                        |
| `lib/comodo.ts`                                                                                | o tipo `Comodo` e o que cada um tem (nome, rota, token, verbo de destino) |
| `lib/margin-date.ts`                                                                           | o que vai na margem para uma chave de dia, mês ou ano                     |
| `components/shell/AppShell.tsx`, `SideMenu.tsx`, `ShelfRail.tsx`, `shell.module.css`           | casca de três colunas                                                     |
| `components/nav/BottomNav.tsx`                                                                 | barra de baixo nova (só no celular)                                       |
| `components/notebook/Notebook.tsx`, `DayMark.tsx`, `notebook.module.css`                       | a folha com a margem e o dia                                              |
| `components/entry/Entry.tsx`, `EntryMeta.tsx`, `EntryActions.tsx`, `entry.module.css`          | o registro e suas variantes                                               |
| `components/entry/WorkAttachment.tsx`, `PhotoStrip.tsx`, `Thread.tsx`, `attachment.module.css` | objeto, fotos e conversa                                                  |
| `components/diary/Timeline.tsx`                                                                | passa a montar o caderno com `DayMark` e `Entry`                          |
| `components/composer/Composer.tsx`, `ComposerTools.tsx`, `composer.module.css`                 | campo de escrever sem cartão                                              |
| `models/shelf.ts`                                                                              | discos dos registros do viewer, pelo predicado                            |
| `app/(app)/comodos/[comodo]/page.tsx`                                                          | página simples de cada Cômodo                                             |
| `app/prototipos/feed/page.tsx`, `components/prototipos/feed/fixtures.ts`                       | composição completa com dados fixos                                       |
| `components/profile/ThemePicker.tsx`, `components/brand/Wordmark.tsx`                          | Claro, Escuro e Automático; marca única                                   |

Saem: `components/moment/MomentCard.tsx` (vira `Entry`), `components/brand/mode.module.css` e as trocas de texto por modo.

---

### Task 1: Tokens novos e teste de contraste

**Files:**

- Modify: `design/tokens.css`
- Modify: `tests/unit/design/contrast.test.ts`

**Interfaces:**

- Produces: os tokens da spec com os nomes em português acima, e os nomes antigos apontando para eles para não quebrar a M1: `--paper: var(--papel)`, `--surface: var(--folha)`, `--ink: var(--tinta)`, `--ink-muted: var(--tinta-2)`, `--ink-faint: var(--tinta-3)`, `--line: var(--pauta)`, `--brand: var(--cafe)`, `--accent: var(--tinta)`, `--accent-ink: var(--papel)`, `--focus: var(--comodo-disco)`. Novos: `--bilhete: color-mix(in srgb, var(--tinta) 2.5%, var(--folha))`, `--margem-x: 96px` (58 px abaixo de 760 px), `--raio-objeto: 2px`, `--raio-grupo: 9px`, `--sombra-objeto` (claro `0 1px 1px rgb(36 32 29 / .18), 0 6px 14px -6px rgb(36 32 29 / .35)`; escuro `0 1px 1px rgb(0 0 0 / .5), 0 8px 18px -6px rgb(0 0 0 / .7)`).

- [ ] **Step 1: Escrever o teste que falha**

Em `contrast.test.ts`, trocar `TEXT_PAIRS` para incluir, nos dois modos, com mínimo 4,5: `--tinta`, `--tinta-2`, `--tinta-3`, `--cafe` e as quatro `--comodo-*` contra `--papel`, `--folha` e um fundo de bilhete. Como `--bilhete` é `color-mix`, o teste calcula o par contra `#F9F9F8` (claro) e `#24201B` (escuro) com o valor fixo no próprio teste. Manter os pares de público e de rosto que continuam existindo. `NON_TEXT_PAIRS`: `--margem` contra `--folha` com mínimo 1,3 e `--focus` contra `--papel` com mínimo 3. Um teste a mais: `test("modes are not named Café or Vinho in tokens", ...)` que falha se `tokens.css` contiver `Café` ou `Vinho` em comentário de modo.

- [ ] **Step 2: Rodar e ver falhar**

Run: `nvm use && npx jest --runInBand tests/unit/design/contrast.test.ts`
Expected: FAIL com `token --papel não encontrado`.

- [ ] **Step 3: Reescrever os valores em `design/tokens.css`**

Valores da spec em `light-dark()`. Os aliases antigos apontam para os novos (lista acima). Tirar `--accent-soft`, `--accent-strong`, `--brand-soft` e `--brand-ring` só se nenhum componente usar (`grep`); se usar, apontar para `--pauta` e `--tinta`.

- [ ] **Step 4: Rodar e ver passar**

Run: `npx jest --runInBand tests/unit/design/contrast.test.ts`
Expected: PASS.

- [ ] **Step 5: Commit**

`git commit -m "design: tokens do caderno com margem e cores de cômodo"`

---

### Task 2: Cômodos como dado

**Files:**

- Create: `lib/comodo.ts`
- Test: `tests/unit/lib/comodo.test.ts`

**Interfaces:**

- Produces:
  - `type Comodo = "livro" | "filme" | "disco" | "foto"`
  - `type ComodoInfo = { slug: "biblioteca" | "locadora" | "discoteca" | "varal"; room: string; color: string; destination: (shelf?: string) => string }`
  - `const COMODOS: Record<Comodo, ComodoInfo>`
  - `function comodoFromSlug(slug: string): Comodo | null`

- [ ] **Step 1: Escrever o teste que falha**

```ts
test("each comodo has its room, route and color token", () => {
  expect(COMODOS.livro).toMatchObject({
    slug: "biblioteca",
    room: "Biblioteca",
    color: "var(--comodo-livro)",
  });
  expect(COMODOS.filme.slug).toBe("locadora");
  expect(COMODOS.disco.color).toBe("var(--comodo-disco)");
  expect(COMODOS.foto.room).toBe("Varal");
});
test("destination reads as a sentence", () => {
  expect(COMODOS.livro.destination("Lidos")).toBe("Na Biblioteca, em Lidos");
  expect(COMODOS.disco.destination()).toBe("Na Discoteca");
  expect(COMODOS.foto.destination("Viagens")).toBe("No Varal, em Viagens");
});
test("slugs map back, unknown is null", () => {
  expect(comodoFromSlug("discoteca")).toBe("disco");
  expect(comodoFromSlug("cozinha")).toBeNull();
});
```

- [ ] **Step 2: Rodar e ver falhar** (`npx jest --runInBand tests/unit/lib/comodo.test.ts`, FAIL: módulo não existe)
- [ ] **Step 3: Implementar `lib/comodo.ts`** (Varal usa "No"; os outros "Na")
- [ ] **Step 4: Rodar e ver passar**
- [ ] **Step 5: Commit** `feat: cômodos como dado (rota, cor e frase de destino)`

---

### Task 3: A margem e o dia

**Files:**

- Create: `lib/margin-date.ts`, `components/notebook/Notebook.tsx`, `components/notebook/DayMark.tsx`, `components/notebook/notebook.module.css`
- Test: `tests/unit/lib/margin-date.test.ts`, `tests/unit/app/notebook.test.tsx`

**Interfaces:**

- Produces:
  - `function marginDate(key: string, todayKey: string): { big: string; small: string; label: string }`, onde `label` é o nome acessível completo (o `formatGroupLabel` de hoje).
  - `Notebook({ children }: { children: ReactNode })`: a folha com a linha da margem (pseudo-elemento em `--margem`, em `left: var(--margem-x)`).
  - `DayMark({ groupKey, todayKey }: { groupKey: string; todayKey: string })`: número e legenda à esquerda da margem, com `<time dateTime={groupKey}>`.

- [ ] **Step 1: Escrever os testes que falham**

```ts
test("a day shows the number and the weekday", () => {
  expect(marginDate("2026-12-03", "2026-12-04")).toEqual({
    big: "3",
    small: "quarta, ontem",
    label: "Ontem",
  });
  expect(marginDate("2026-12-04", "2026-12-04").small).toBe("quinta, hoje");
  expect(marginDate("2026-11-28", "2026-12-04")).toMatchObject({
    big: "28",
    small: "sábado",
  });
});
test("another year carries the year", () => {
  expect(marginDate("2025-12-24", "2026-12-04").small).toBe("quarta, 2025");
});
test("month and year precision never invent a day", () => {
  expect(marginDate("2026-11", "2026-12-04")).toMatchObject({
    big: "nov.",
    small: "2026",
  });
  expect(marginDate("2025", "2026-12-04")).toMatchObject({
    big: "2025",
    small: "",
  });
});
```

Em `notebook.test.tsx`, com `renderToString`: `DayMark` para `2026-12-04` contém `datetime="2026-12-04"`, `>4<` e `quinta, hoje`, e não contém `HOJE`.

- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar.** `marginDate` usa `Intl.DateTimeFormat("pt-BR", { weekday: "long", timeZone: "UTC" })` e corta o "-feira"; o mês usa `{ month: "short" }`. O CSS de `DayMark` segue a spec (Figtree 300 34 px, 26 px abaixo de 760 px; legenda 13 px em `--tinta-3`).
- [ ] **Step 4: Rodar e ver passar**
- [ ] **Step 5: Commit** `feat: a margem do caderno e o dia na margem`

---

### Task 4: O registro

**Files:**

- Create: `components/entry/Entry.tsx`, `EntryMeta.tsx`, `EntryActions.tsx`, `entry.module.css`, `WorkAttachment.tsx`, `PhotoStrip.tsx`, `Thread.tsx`, `attachment.module.css`
- Delete: `components/moment/MomentCard.tsx` (o `MomentMenu` e o `SongLine` ficam e passam a ser usados pelo `Entry`)
- Test: `tests/unit/app/entry.test.tsx`

**Interfaces:**

- Consumes: `COMODOS`, `Comodo` (Task 2); tokens (Task 1).
- Produces:
  - `type Work = { comodo: Exclude<Comodo, "foto">; title: string; by: string; year?: number; coverUrl: string | null; rating?: number; shelf?: string; href?: string }`
  - `type Photo = { src: string; alt: string }`
  - `type Reply = { name: string; avatarUrl: string | null; text: string; isViewer?: boolean }`
  - `type EntryAuthor = { kind: "own" } | { kind: "friend"; name: string; avatarUrl: string | null } | { kind: "group"; name: string; mark: string; color: Comodo; byline: string }`
  - `type EntryData = { id: string; author: EntryAuthor; time: { iso: string; text: string } | null; audience: "private" | "circle" | "group"; idea?: boolean; place?: string; body: string; work?: Work; photos?: Photo[]; photosMore?: number; destination?: string; replies?: Reply[]; actions?: ("reply" | "save" | "want")[]; comodoHint?: Comodo }`
  - `Entry({ entry, menu }: { entry: EntryData; menu?: ReactNode })`: o `--cor` da margem vem de `work.comodo`, ou `"foto"` se houver fotos, ou neutro.
  - `function entryFromMoment(moment: Moment): EntryData` (em `Entry.tsx`): música com `artworkUrl` vira `work` de `disco` com `destination: "Na Discoteca"`; sem capa, fica `work` ausente e a música vai na linha do `SongLine`, com a margem anil mesmo assim (`comodoHint: "disco"`).

- [ ] **Step 1: Escrever os testes que falham** (`renderToString`)

1. `entryFromMoment` de um momento só com texto e precisão `minute`: sem `<img`, com a hora `22:14` e "Só eu"; sem nome de pessoa.
2. Momento com música e capa: `<img` com `alt="Capa de Clube da Esquina"`, a classe de disco e "Na Discoteca"; a margem em `var(--comodo-disco)`.
3. Música sem capa: sem `<img`, com "Música:" (do `SongLine`), e a margem em `var(--comodo-disco)`.
4. Precisão `day`: sem `<time` de hora.
5. Corpo com `uma_palavra_muito_longa_sem_espacos_` repetida 6 vezes: a classe do corpo tem `overflow-wrap: anywhere` (o teste lê `entry.module.css` e confere a regra no seletor do corpo).
6. Variante `friend`: contém o nome, `<img` do rosto com `alt=""` e a classe de bilhete.
7. Variante `group`: contém a marca quadrada com o texto da marca e "Caio escreveu".
8. `replies` com duas respostas: duas linhas de conversa, nenhuma contagem (não contém `respostas`).
9. `actions` com `reply`, `save` e `want` num filme: cada botão tem `aria-label` ("Responder", "Guardar", "Quero ver"), mesmo com o rótulo visível escondido no celular.
10. Nada de `·` no HTML de nenhuma variante.

- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar os componentes**

Medidas da spec: rosto de 44 px (34 px no celular) centrado na linha da margem (`left: calc(var(--margem-x) - 22px)`), com anel de 3 px em `--folha`; marca de grupo de 40 px (32 px) com `--raio-grupo`; capa de livro e filme 76 px de largura em 2:3 (64 px no celular), disco 104 px quadrado (88 px); lombada do livro `inset 3px 0 0 rgb(0 0 0 / .18)`; grade de fotos `grid-template-columns: 1.6fr 1fr 1fr; grid-template-rows: 180px` (132 px no celular) com `min-width: 0; min-height: 0` nos filhos; "+N" sobre a última foto. Estrelas com `clip-path` de estrela em `--cor`, meia estrela por gradiente. As ações aparecem com `:hover` e `:focus-within` no computador e ficam sempre visíveis abaixo de 760 px. O `MomentMenu` entra na linha de cima, à direita.

- [ ] **Step 4: Rodar e ver passar**
- [ ] **Step 5: Commit** `feat: registro sem cartão, com objeto, fotos, conversa e variantes de amigo e grupo`

---

### Task 5: Linha do tempo no caderno e campo de escrever

**Files:**

- Modify: `components/diary/Timeline.tsx`, `components/diary/diary.module.css`, `components/diary/DiaryHeader.tsx`, `components/composer/Composer.tsx`, `components/composer/composer.module.css`
- Create: `components/composer/ComposerTools.tsx`
- Modify: `app/(app)/diario/(lista)/page.tsx` (envolve a lista em `Notebook`)
- Test: `tests/unit/app/timeline.test.tsx`, `tests/unit/app/composer-tools.test.tsx`

**Interfaces:**

- Consumes: `Notebook`, `DayMark` (Task 3); `Entry`, `entryFromMoment` (Task 4).
- Produces: `ComposerTools({ available }: { available: Comodo[] })`, que mostra só os tipos com recurso pronto. Na M1: `["disco"]`, mais o botão de ideia (lâmpada) e o `DateChip` que já existe.

- [ ] **Step 1: Testes que falham**

- `Timeline` com dois momentos em dias diferentes: dois `DayMark` (`datetime` de cada dia), dois `article`, nenhum `HOJE` em caixa alta e nenhum `h2` com rótulo visível (o nome do dia vai como `aria-label` da `section`).
- Fim da lista: quando `nextCursor` é nulo, a página mostra "Você está em dia." (teste no `Timeline` com a prop `ended`).
- `ComposerTools` com `["disco"]`: um botão "Disco" com a cor `var(--comodo-disco)`, nenhum botão "Livro", "Filme" ou "Fotos" (sem botões mortos).

- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar.** O campo de escrever perde borda, sombra e o "Puxa uma cadeira."; o texto de dica fica "O que ficou de hoje?" em Literata 20 px; Guardar é pílula de `--tinta` sobre `--papel`; o seletor de público é a única outra pílula. O `DiaryHeader` vira o título "Meu diário" em Literata semibold 26 px, com a frase "O que é seu fica na margem." em `--tinta-3`. Os filtros Tudo, Só meu, Amigos e Grupos não aparecem na M1 (não há amigos nem grupos). O aviso de salvo (`SavedNotice`) vira só a frase "Guardado." logo abaixo do campo, sem cartão, e o estado vazio (`EmptyState`) mostra o campo de escrever e a frase "Escreva o primeiro registro do seu caderno."
- [ ] **Step 4: Rodar e ver passar**, e também `npx jest --runInBand tests/unit` inteiro (os testes antigos de `MomentCard` são trocados pelos de `Entry`)
- [ ] **Step 5: Commit** `feat: diário no caderno e campo de escrever sem cartão`

---

### Task 6: Estante e páginas dos Cômodos

**Files:**

- Create: `models/shelf.ts`, `app/(app)/comodos/[comodo]/page.tsx`, `components/shell/ShelfRail.tsx`
- Test: `tests/integration/models/shelf.test.ts`, `tests/integration/app/comodos.test.ts`

**Interfaces:**

- Consumes: `visibleMomentSql` de `models/authorization/moments.ts` (sem mudar nada nele); `COMODOS`, `comodoFromSlug` (Task 2); `WorkAttachment` (Task 4).
- Produces:
  - `type ShelfDisc = { momentId: string; title: string; artist: string; artworkUrl: string; addedAt: Date }`
  - `listShelfDiscs(viewer: Viewer, options?: { limit?: number }): Promise<ShelfDisc[]>`: discos com capa dos registros que o viewer pode ler, o mais novo primeiro, sem repetir o mesmo `providerId` (ou título e artista, quando manual), com limite entre 1 e 60 (padrão 24).

- [ ] **Step 1: Testes que falham**

Em `shelf.test.ts` (integração, com `orchestrator`):

- dois registros com a mesma música: um disco só;
- registro com música sem capa: não entra;
- registro apagado: não entra;
- **outra pessoa nunca vê os discos de alguém:** `listShelfDiscs(outro)` devolve `[]`;
- `limit: 1000` vira 60.

Em `comodos.test.ts` (HTTP): `/comodos/discoteca` sem sessão responde igual a `/diario` sem sessão (mesmo status e mesmo destino); `/comodos/cozinha` com sessão dá 404; `/comodos/biblioteca` com sessão mostra "Seus livros aparecem aqui quando você escrever sobre um."

- [ ] **Step 2: Rodar e ver falhar** (`npm run dev` num terminal e `npx jest --runInBand tests/integration/models/shelf.test.ts tests/integration/app/comodos.test.ts` noutro, por causa do obstáculo 11)
- [ ] **Step 3: Implementar.**
  - **A query** usa `WHERE ${visibleMomentSql("m", "$1")} AND m.context_song->>'artworkUrl' IS NOT NULL` com `DISTINCT ON` pela chave do disco.
  - **A página do Cômodo:** a Discoteca mostra a grade de discos. Biblioteca, Locadora e Varal mostram o convite, com estes textos exatos:
    - "Seus livros aparecem aqui quando você escrever sobre um."
    - "Seus filmes aparecem aqui quando você escrever sobre um."
    - "Suas fotos aparecem aqui quando você guardar uma."
  - **A estante da direita** (`ShelfRail`) mostra os 4 discos mais novos de pé numa prateleira (linha de 6 px em `--tinta`, opacidade 0,85), com a frase "Clube da Esquina entrou na Discoteca." sobre o mais novo. Sem disco, mostra a frase "O que você ligar a um registro aparece aqui." e nenhuma prateleira vazia.
- [ ] **Step 4: Rodar e ver passar**
- [ ] **Step 5: Commit** `feat: estante da direita e páginas simples dos Cômodos`

---

### Task 7: A casca de três colunas e a navegação

**Files:**

- Create: `components/shell/AppShell.tsx`, `components/shell/SideMenu.tsx`, `components/shell/shell.module.css`
- Modify: `app/(app)/layout.tsx`, `components/nav/BottomNav.tsx`, `components/nav/nav.module.css`, `components/brand/Wordmark.tsx`, `components/diary/Invitation.tsx`, `components/profile/ThemePicker.tsx`
- Delete: `components/brand/mode.module.css`
- Test: `tests/unit/app/shell.test.tsx`

**Interfaces:**

- Consumes: `ShelfRail` (Task 6), `COMODOS` (Task 2).
- Produces: `AppShell({ children, current, rail }: { children: ReactNode; current: "inicio" | "explorar" | "eu" | Comodo; rail: ReactNode })`.

- [ ] **Step 1: Testes que falham**

- `SideMenu` com `current="inicio"`: links Início (`/diario`, com `aria-current="page"`), Explorar (`/busca`), Biblioteca (`/comodos/biblioteca`), Locadora, Discoteca, Varal; **não** contém Amigos nem Grupos (sem amigos e grupos na M1); contém Escrever (`/diario/novo`).
- `BottomNav`: Início, Explorar, Escrever (com `aria-label`), Cômodos (`/comodos/discoteca`) e Eu; não contém "Busca".
- `ThemePicker`: rótulos "Claro", "Escuro" e "Automático"; não contém "Café" nem "Vinho".
- `Wordmark`: uma marca só (a xícara), sem classes de modo.

- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar.**
  - **Grade:** `232px 664px 300px` com espaço de 28 px, centrada até 1280 px. Menu e estante ficam fixos (`position: sticky; top: 0; height: 100vh`).
  - **De 760 a 1099 px,** o menu vira só ícones (72 px, com `aria-label`) e a estante some.
  - **Até 759 px** fica só a barra de baixo.
  - **Cômodos no menu:** cada um com sua forma em `--comodo-*`: lombada 10×14 com raio 1,5 px, círculo de 13 px, foto deitada de 14×11 px.
  - **Item atual:** barra de 3 px em `--cafe` à esquerda.
  - **Textos por modo:** o `Invitation` perde a troca de texto por modo e fica com o texto do Café.
- [ ] **Step 4: Rodar e ver passar**
- [ ] **Step 5: Commit** `feat: casca de três colunas, menu com os Cômodos e modo claro ou escuro`

---

### Task 8: Protótipo do feed completo e o movimento da estante

**Files:**

- Create: `app/prototipos/feed/page.tsx`, `components/prototipos/feed/fixtures.ts`, `components/shell/ShelfArrival.tsx`
- Test: `tests/unit/app/prototype-feed.test.tsx`

**Interfaces:**

- Consumes: tudo das Tasks 3 a 7.
- Produces: `FEED_FIXTURES: { days: { key: string; entries: EntryData[] }[] }` com os seis registros da spec (livro próprio, filme da Lia com duas respostas, disco próprio, post do Cineclube da quinta, fotos de Lençóis com "+4", ideia), com as capas e fotos do rascunho aprovado (Open Library, Apple Music, Wikimedia Commons; o pôster da Wikipédia só aqui).
- Produces: `ShelfArrival({ coverId: string | null })`: componente cliente que anima a capa mais nova da estante.

- [ ] **Step 1: Testes que falham**

- A página renderiza seis `article`, dois `DayMark`, o filtro "Tudo" com `aria-current` e os filtros Só meu, Amigos e Grupos.
- `ShelfArrival` com movimento reduzido (o componente recebe `reduced: boolean` para teste): não aplica `initial`; sem `coverId`, não renderiza nada.

- [ ] **Step 2: Rodar e ver falhar**
- [ ] **Step 3: Implementar.**
  - **Como animar a estante:** guardar recarrega a página com `?salvo=1`, então um `layoutId` não atravessa a navegação. A capa mais nova entra na prateleira com uma mola do `motion` (`x: -24 → 0`, `opacity: 0 → 1`, `stiffness: 260`, `damping: 24`) e ganha um contorno de 2 px em `--comodo-disco` por 1,6 s.
  - **No celular:** o ícone Cômodos da barra de baixo faz um único pulso de escala.
  - **Movimento reduzido:** nada anima, e a frase da estante faz o trabalho.
  - **O protótipo:** a página fica fora do grupo `(app)`, sem sessão, como `app/prototipos/biblioteca`.
- [ ] **Step 4: Rodar e ver passar**
- [ ] **Step 5: Commit** `feat: protótipo do feed completo e a capa entrando na estante`

---

### Task 9: Conferência visual e documentação

**Files:**

- Modify: `CLAUDE.md` (seção Design), `docs/superpowers/specs/2026-12-03-quintal-design.md` (uma linha apontando para a spec nova na seção de modos)
- Capturas em `.superpowers/sdd/caderno-com-margem/screens/` (fora do git)

- [ ] **Step 1: Rodar tudo verde**

Run: `npm test && npm run lint:prettier:check && npm run lint:eslint:check && npm run typecheck`
Expected: tudo PASS.

- [ ] **Step 2: Capturas com o app rodando**

Com `npm run dev` e uma sessão de dev (`playwright-cli`), em 1280, 1024, 390 e 320 px, claro e escuro (e Automático sem cookie, com `prefers-color-scheme` emulado), de:

- `/diario` com pelo menos um momento de texto, um com música e capa, um com música sem capa e um com precisão de mês;
- `/comodos/discoteca` e `/comodos/biblioteca`;
- `/prototipos/feed`;
- `/diario` com o texto a 200%.

- [ ] **Step 3: Comparar com o rascunho aprovado e corrigir**

Abrir lado a lado com `.superpowers/brainstorm/proposta-feed/capturas/`. Corrigir no mesmo branch, em commits pequenos, o que divergir. Os critérios:

- margem a 96 e 58 px;
- dia na margem;
- nenhum cartão;
- rosto em cima da linha;
- nada cortado em 320 px.

- [ ] **Step 4: Atualizar o `CLAUDE.md`**

A seção Design passa a dizer:

- "modo claro ou escuro, escolha da pessoa; cor por cômodo";
- os nomes dos tokens novos;
- a margem como assinatura;
- as regras de forma (objeto de 1 a 3 px, pessoa redonda, grupo de 9 px);
- "sem caixa alta, sem ponto do meio, sem contagem".

Anotar os obstáculos novos que aparecerem.

- [ ] **Step 5: Commit e PR**

`git commit -m "docs: identidade do caderno com margem no CLAUDE.md"`. Push do branch e PR contra `claude/m1-meu-diario-cfcc01`, com as capturas descritas no corpo. O merge é da pessoa.
