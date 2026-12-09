# Fase 1 do beta: o círculo. Plano de implementação

> **Para agentes:** SUB-SKILL OBRIGATÓRIA: use `superpowers:subagent-driven-development` (escolhida pela pessoa dona) para executar este plano tarefa por tarefa. Os passos usam caixas (`- [ ]`) para acompanhar.

**Objetivo:** cada pessoa escolhe, em cada momento, se ele é só dela, do círculo dela ou de todo o Quintal; lê o que os outros dividiram com ela; e nunca vê o que não lhe foi dado.

**Arquitetura:** um nome de usuário (`@ana`), três tabelas (`circles`, `circle_members`, `moment_grants`) e um predicado SQL único em `models/authorization/moments.ts`. Toda leitura de momento passa por ele. "De quem é a página" é um filtro à parte (`ownMomentSql`), declarado em cada lista que é só sua. "Ver como" roda o mesmo predicado com outra pessoa no lugar de quem lê. Na tela entram o seletor de plateia no composer, a página `/circulo`, a página-diário `/pessoas/[usuario]` (também em `/@usuario`) e `/novidades`.

**Stack:** Next.js 16 (App Router), TypeScript strict, Postgres 18 com `pg` e node-pg-migrate (SQL), Jest 30, Phosphor, `motion`.

**Spec:** `docs/superpowers/specs/2026-12-03-quintal-design.md` (Arquitetura: modelo de dados, Autorização, Matriz de testes; Experiência: Plateia sem medo). Visual: `docs/superpowers/specs/2026-12-04-caderno-com-margem-design.md`. Roteiro: `docs/superpowers/plans/2026-12-09-roteiro-beta.md` (fase 1). Este plano muda a spec em três pontos, decididos pela pessoa dona em 09/12/2026; eles vão num ADR (`docs/adr/0003-plateia-do-beta.md`) junto do PR 2.

## Decisões da pessoa dona (09/12/2026)

| #   | Decisão                       | Escolha                                                                                                                                                                  |
| --- | ----------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| D1  | As plateias                   | Só eu, Círculo e Público, numa lista pequena com ícones bem definidos, sem ocupar espaço. "Círculo, exceto" e "Só com" não existem por enquanto (muda a spec).           |
| D2  | O que é Público               | Todo o Quintal: quem tem conta lê. Nada abre sem login nem vai para buscadores.                                                                                          |
| D3  | Como alguém entra no círculo  | Você adiciona direto, pelo nome de usuário com @, sem aceite (muda a spec: "entrar exige convite aceito"). Continua assimétrico: quem você adiciona lê você.             |
| D4  | Sair ou ser tirado do círculo | Corta tudo o que era do círculo. Momentos públicos continuam lidos, porque são de todo o Quintal.                                                                        |
| D5  | Quem entra depois             | Lê os momentos "Círculo" antigos: a plateia vale para o círculo de hoje.                                                                                                 |
| D6  | Novidades                     | Página `/novidades`, com um link discreto no topo do Início, sem número. O que foi dividido com você (círculo e público) nos últimos 30 dias, depois "Você está em dia." |

O nome de usuário é escolhido pela pessoa na primeira entrada depois desta mudança (e trocado em `/conta`), e a métrica semanal sai do beta (D7 e D8, 09/12/2026).

Regras que o plano fixa sem perguntar (o lado mais fechado, ou só o "como"):

- **Sem deny e sem concessão por pessoa nesta fase** (D1, YAGNI). `moment_grants` nasce com dois destinos, círculo e Quintal; o "exceto" e o "só com" voltam com uma migração quando a pessoa pedir. A matriz já testa que nada além disso abre um momento.
- A busca acha tudo o que você pode ler (seus, do círculo e públicos), com o rosto e o nome de quem escreveu.
- O selo para quem lê diz "Círculo" ou "Público", nunca quem mais lê.
- A página-diário de alguém só existe para quem lê pelo menos um momento dela ou está no círculo dela; para os outros é o mesmo 404 de um usuário que não existe.
- O export continua só com os seus momentos; os Cômodos continuam só os seus (a fase 4 decide as estantes dos outros com o predicado).
- O círculo tem aviso a partir de 15 pessoas e teto de 25 (spec). Adicionar alguém não avisa ninguém, nem tirar.
- Fora: link secreto, comunidades, histórico de compartilhamento, recolher em lote, conversa e reações.

## Global Constraints

- Interface em pt-BR; datas com `Intl`, relógio de 24 h, fuso `America/Sao_Paulo`.
- Sem caixa alta, sem "·" (teste `tests/unit/design/no-middle-dot.test.ts`), sem setas no fim de link, sem contagem visível no diário, no círculo e em Novidades.
- Quem não pode ver recebe 404, nunca 403, e nenhum metadado: nem nome, nem data, nem "não há nada aqui".
- Logs sem texto de momento, e-mail, token, id de pessoa, nome de usuário ou termo de busca.
- Cor só pelos tokens de `design/tokens.css` (`--bilhete` é o fundo do que vem dos outros); só o seletor de plateia, Guardar e Escrever são pílulas; pessoa redonda; alvos ≥ 44 px; foco de 2 px em anil afastado 2 px; contraste ≥ 4,5:1 nos dois modos; nada se mexe com movimento reduzido. Ícones Phosphor: `LockIcon` (Só eu), `UsersThreeIcon` (Círculo), `GlobeHemisphereWestIcon` (Público).
- Nenhum arquivo passa de ~300 linhas; componente novo em vez de crescer o antigo. `components/composer/Composer.tsx` recebe o mínimo (a fase 3 também mexe nele).
- Arquivos de outras fases, que não se tocam: `app/(app)/eu/**`, `models/profile.ts`, `components/profile/ProfileForm.tsx`, `models/shelf.ts`, `app/(app)/comodos/**`, `components/comodos/**`.
- Migração nova com carimbo mais novo que o último da `main` no momento do merge (obstáculo 47), gerada com `npm run migrations:create -- nome`. Nomes de CHECK fora do padrão `<tabela>_<coluna>_check` (obstáculo 38).
- `npm test` só com a trava (obstáculo 35): `mkdir /tmp/quintal-npm-test.lock` antes (se falhar, esperar), `trap 'rmdir /tmp/quintal-npm-test.lock' EXIT`. Um arquivo só: `npx jest --runInBand <caminho>` com o `next dev` de pé, também dentro da trava.
- Commits em pt-BR (`tipo: descrição`) terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`. Cada commit passa em Prettier, ESLint, typecheck e testes.
- Mudar o predicado ou quem vê o quê além do que está aqui exige nova confirmação da pessoa dona.

## Review Focus

1. **Momento apagado com plateia:** some para todo leitor, inclusive em Novidades e na busca (T4, `deleted moments vanish for every reader`).
2. **Formulário forjado ou linha errada no banco:** um `audience` fora de `private | circle | quintal` é recusado, e o predicado confere que o círculo da concessão é do autor do momento (T4, `a circle grant pointing to someone else's circle opens nothing`).
3. **Trocar a plateia sem ampliar** não traz o momento de volta ao topo das Novidades: `setAudience` mantém a concessão que fica, com a data original (T3, `keeps the share date when the audience stays`).
4. **Nome de usuário parecido:** `@Ana`, `@ana ` e `ana` são a mesma pessoa; um nome reservado (`admin`, `novidades`, `circulo`…) é recusado; dois cadastros ao mesmo tempo não pegam o mesmo nome (T1, `usernames are unique regardless of case and spaces`).
5. **"Ver como" fora do dono:** `?como=` na página de outra pessoa é ignorado, e "Ver como alguém do Quintal" mostra só os públicos (T7, `ver como only works on your own page`).

---

## PRs

Cada PR sai da `main`, é pequeno e verde, e o corpo diz de qual depende. A sessão que iniciou esta é avisada a cada PR aberto. Enquanto o PR de que depende não entra, o novo sai do branch dele e o corpo diz "revise a partir do commit X".

| PR  | Branch                    | Tarefas | Depende de       |
| --- | ------------------------- | ------- | ---------------- |
| 1   | `claude/nome-de-usuario`  | T1      | nada             |
| 2   | `claude/circulo-modelo`   | T2–T4   | nada             |
| 3   | `claude/circulo-pagina`   | T5      | PR 1, PR 2       |
| 4   | `claude/circulo-plateia`  | T6      | PR 2             |
| 5   | `claude/circulo-leitura`  | T7, T8  | PR 1, PR 2, PR 4 |
| 6   | `claude/membros-convidam` | T9      | #16 na `main`    |

---

### Task 1: Nome de usuário (`@ana`)

**Files:**

- Create: `infra/migrations/<carimbo>_usernames.sql`
- Create: `lib/username.ts`, `models/username.ts`
- Create: `app/(onboarding)/boas-vindas/usuario/page.tsx`, `components/onboarding/UsernameForm.tsx`
- Modify: `models/session.ts` (o portão `requireConsentedViewer` manda para `/boas-vindas/usuario` quem ainda não tem nome de usuário, depois do consentimento)
- Modify: `app/(conta)/conta/page.tsx`, `app/(conta)/conta/actions.ts` (trocar o nome de usuário)
- Modify: `tests/orchestrator.ts` (`createUser` aceita `username` e gera um quando não vem)
- Test: `tests/unit/lib/username.test.ts`, `tests/integration/models/username.test.ts`, `tests/integration/pages/usuario.test.ts`

**Interfaces:**

- Produces:
  - Coluna `users.username text UNIQUE` com `CONSTRAINT users_username_format CHECK (username ~ '^[a-z0-9_]{3,20}$')`, nula até a pessoa escolher.
  - `normalizeUsername(input: string): string` (tira espaços e um `@` do começo, minúsculas, NFC).
  - `RESERVED_USERNAMES`: `admin`, `quintal`, `eu`, `conta`, `circulo`, `novidades`, `pessoas`, `diario`, `busca`, `comodos`, `entrar`, `api`, `privacidade`, `termos`.
  - `validateUsername(input: string): string` (normaliza; lança `ValidationError` com "Use de 3 a 20 letras sem acento, números ou _." ou "Esse nome não está disponível.").
  - `setUsername(viewer: Viewer, input: string): Promise<string>` (a corrida é resolvida pela restrição UNIQUE: a violação vira "Esse nome não está disponível.").
  - `findUsername(viewer: Viewer): Promise<string | null>`.
  - `findPersonByUsername(input: string): Promise<{ id: string; name: string; username: string } | null>` (uso interno; nunca vai para a tela sem `canSeePerson` de T4 ou a ação de T5).

- [ ] **Step 1: Testes que falham:** `normalizeUsername(" @Ana ")` → `"ana"`; `validateUsername` recusa `ab`, 21 letras, `ana.b`, `joão`, `admin`; `usernames are unique regardless of case and spaces` (`setUsername(bia, "@ANA")` depois de `setUsername(ana, "ana")` → "Esse nome não está disponível."); página: sem nome de usuário, `/diario` redireciona para `/boas-vindas/usuario`; depois de escolher, vai para `/diario`; trocar em `/conta` funciona e o antigo fica livre.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** O portão faz uma consulta por pedido (`cache`), como `hasAllConsents`.
- [ ] **Step 4: Rodar e ver passar; conferir `/boas-vindas/usuario` e `/conta` com `playwright-cli` em 1280, 1024, 390 e 320, claro e escuro.**
- [ ] **Step 5: Commit** `feat: nome de usuário com @` e abrir o PR 1; avisar a sessão-mãe (a fase 4 pode mostrar o @ no perfil).

### Task 2: Círculo no banco e `models/circle.ts`

**Files:**

- Create: `infra/migrations/<carimbo>_circles.sql`
- Create: `models/circle.ts`
- Modify: `tests/orchestrator.ts` (`addToCircle`)
- Test: `tests/integration/models/circle.test.ts`

**Interfaces:**

- Produces:
  - `type Person = { id: string; name: string; username: string | null }`
  - `CIRCLE_SOFT_LIMIT = 15`, `CIRCLE_MAX = 25`
  - `ensureCircle(client: PoolClient | null, ownerId: string): Promise<string>`: o id do círculo da pessoa, criando se não houver (`INSERT … ON CONFLICT (owner_id) DO NOTHING` e `SELECT`).
  - `listMembers(viewer: Viewer): Promise<Person[]>` em ordem de nome.
  - `addMember(viewer: Viewer, userId: string): Promise<void>`: recusa a própria pessoa e o 26º com `ValidationError`; quem já é membro fica como estava (nem o `joined_at` muda).
  - `removeMember(viewer: Viewer, userId: string): Promise<void>` e `leaveCircle(viewer: Viewer, ownerId: string): Promise<void>`: silenciosos e idempotentes.
  - `listCirclesIRead(viewer: Viewer): Promise<Person[]>`.
  - `orchestrator.addToCircle(owner: Viewer, member: Viewer): Promise<void>`.

- [ ] **Step 1: Escrever a migração**

```sql
CREATE TABLE circles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  owner_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now()
);
-- A v1 tem um círculo por pessoa; o modelo aceita vários quando este índice sair.
CREATE UNIQUE INDEX circles_one_per_owner ON circles (owner_id);

CREATE TABLE circle_members (
  circle_id uuid NOT NULL REFERENCES circles (id) ON DELETE CASCADE,
  user_id text NOT NULL REFERENCES users (id) ON DELETE CASCADE,
  joined_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (circle_id, user_id)
);
CREATE INDEX circle_members_user_idx ON circle_members (user_id);

-- Quem lê um momento além do autor. Sem nenhuma linha, ele é "Só eu".
-- Esta fase tem dois destinos (D1); "exceto" e "só com" voltam numa migração.
CREATE TABLE moment_grants (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  moment_id uuid NOT NULL REFERENCES moments (id) ON DELETE CASCADE,
  target text NOT NULL CHECK (target IN ('circle', 'quintal')),
  circle_id uuid REFERENCES circles (id) ON DELETE CASCADE,
  created_at timestamptz NOT NULL DEFAULT now(),
  CONSTRAINT moment_grants_circle_target CHECK ((target = 'circle') = (circle_id IS NOT NULL)),
  CONSTRAINT moment_grants_one_per_target UNIQUE (moment_id, target)
);
CREATE INDEX moment_grants_circle_idx ON moment_grants (circle_id, created_at DESC) WHERE circle_id IS NOT NULL;
CREATE INDEX moment_grants_quintal_idx ON moment_grants (created_at DESC) WHERE target = 'quintal';
```

Down: `DROP TABLE moment_grants, circle_members, circles;`.

- [ ] **Step 2: Testes que falham:** `ensureCircle creates one circle per person`; `addMember refuses yourself and the 26th person` (o 15º entra); `adding twice keeps the first joined_at`; `removeMember and leaveCircle are silent and idempotent`; `listCirclesIRead lists only circles where I am a member`; `a circle grant without circle_id is rejected by the database`.
- [ ] **Step 3: Rodar e ver falhar.**
- [ ] **Step 4: Implementar.**
- [ ] **Step 5: Rodar e ver passar.**
- [ ] **Step 6: Commit** `feat: círculo e concessões no banco`.

### Task 3: Plateia de um momento (`models/audience.ts`)

**Files:**

- Create: `lib/audience.ts`, `models/audience.ts`
- Modify: `models/moment-data.ts` (`MomentInput.audience?: unknown`)
- Modify: `models/moment.ts` (create e update chamam `setAudience` na mesma transação quando `audience` vem)
- Test: `tests/unit/lib/audience.test.ts`, `tests/integration/models/audience.test.ts`

**Interfaces:**

- Consumes: `ensureCircle` (T2).
- Produces:
  - `type Audience = "private" | "circle" | "quintal"` e `AUDIENCES` (nessa ordem), em `lib/audience.ts`.
  - `parseAudience(input: unknown): Audience` (`undefined` e `""` viram `"private"`; qualquer outro valor fora da lista lança `ValidationError`).
  - `widens(before: Audience, after: Audience): boolean`, com `private < circle < quintal`.
  - `setAudience(client: PoolClient, viewer: Viewer, momentId: string, audience: Audience): Promise<void>`: só o autor, num momento vivo (`SELECT … FOR UPDATE` com `authoredMomentSql` e `deleted_at IS NULL`; outro caso, `NotFoundError`). `private` apaga as concessões; `circle` deixa só a do círculo do autor; `quintal` deixa só a do Quintal. A concessão que já existe com o mesmo destino fica intacta, com o `created_at` original.
  - `readAudiences(viewer: Viewer, momentIds: string[]): Promise<Map<string, Audience>>`: uma consulta; só os momentos do próprio viewer entram no mapa.

- [ ] **Step 1: Testes que falham:** unit: `parseAudience` e `widens` (private→circle sim, circle→quintal sim, quintal→circle não, igual não). Integração: `a new moment without audience is private and has no grants`; `circle writes one grant to the author's circle`; `quintal writes one quintal grant`; `keeps the share date when the audience stays`; `only the author changes the audience` (membro → `NotFoundError`, concessões iguais); `createMoment with an invalid audience creates nothing`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat: plateia por momento`.

### Task 4: O predicado único e a matriz de privacidade

**Files:**

- Modify: `models/authorization/moments.ts`
- Create: `models/authorization/people.ts`
- Modify: `models/moment-data.ts` (`COLUMNS` traz `author_name` e `author_username` por subconsulta em `users`; `Moment.author: { id: string; name: string; username: string | null }`)
- Modify: `models/moment-list.ts` (`listDiary` e `listMomentDays` ganham `ownMomentSql`; nova `listAuthorDiary`)
- Modify: `models/export.ts` (troca `authoredMomentSql` por `ownMomentSql`; o resultado não muda)
- Modify: `models/search.ts` (só o comentário; o predicado já amplia a busca)
- Create: `docs/adr/0003-plateia-do-beta.md`
- Create: `tests/integration/models/privacy-matrix.test.ts`
- Test: `tests/integration/models/moment-privacy.test.ts` (continua passando)

**Interfaces:**

- Consumes: `setAudience` (T3), `orchestrator.addToCircle` (T2).
- Produces:
  - `visibleMomentSql(alias, viewerParam)`, mesmo nome e assinatura:

```sql
(m.deleted_at IS NULL AND (
  m.author_id = $v
  OR EXISTS (
    SELECT 1 FROM moment_grants g
     WHERE g.moment_id = m.id
       AND (g.target = 'quintal'
            OR EXISTS (SELECT 1 FROM circles c
                         JOIN circle_members cm ON cm.circle_id = c.id
                        WHERE c.id = g.circle_id
                          AND c.owner_id = m.author_id   -- o círculo é do autor
                          AND cm.user_id = $v)))))
```

- `ownMomentSql(alias, viewerParam)`: `(alias.author_id = $v)`, para o que é só seu (diário, calendário, export; as estantes da fase 4).
- `canSeePerson(viewer: Viewer, personId: string): Promise<boolean>`: é você, está no círculo dela ou lê pelo menos um momento dela (pelo predicado).
- `listAuthorDiary(viewer: Viewer, authorId: string, options: { cursor?: string | null; limit?: number }): Promise<DiaryPage>`: os momentos de `authorId` que `viewer` lê, pela data do momento; lança `NotFoundError` quando `canSeePerson` é falso.

- [ ] **Step 1: Escrever a matriz**, guiada por tabela. Elenco: Ana (autora), Bia (membro), Edu (ex-membro, tirado depois de os momentos existirem), Fábio (tem conta, fora do círculo), Gabi (entra no círculo depois dos momentos). Momentos da Ana: `privado`, `circulo`, `publico`, `apagado` (círculo, depois apagado). Esperado:

| Pessoa | Lê                              |
| ------ | ------------------------------- |
| Ana    | `privado`, `circulo`, `publico` |
| Bia    | `circulo`, `publico`            |
| Edu    | `publico`                       |
| Fábio  | `publico`                       |
| Gabi   | `circulo`, `publico`            |

Cada caminho de leitura confere esse conjunto, ou o recorte dele:

- `findMomentForViewer` (fora do conjunto: `NotFoundError`);
- `listAuthorDiary(pessoa, ana.id)`;
- `searchMoments(pessoa, "<palavra comum a todos>")`;
- `listDiary(pessoa)` e `listMomentDays(pessoa)` nunca trazem a Ana para os outros;
- `buildExport(pessoa)` nunca traz a Ana para os outros;
- `listShelfDiscs`, `listShelfBooks` e `listShelfFilms` nunca trazem a Ana para os outros (os momentos de teste têm música com capa e livro);
- escrita: `updateMoment`, `deleteMoment`, `restoreMoment` e `setAudience` da Bia no `circulo` → `NotFoundError`, momento igual;
- `canSeePerson`: a Ana só com o `privado` é invisível para o Fábio (`listAuthorDiary` → `NotFoundError`) e visível para a Bia;
- `deleted moments vanish for every reader`;
- `a circle grant pointing to someone else's circle opens nothing` (INSERT direto de uma concessão do momento da Ana para o círculo da Bia; o Caio, membro da Bia, não lê).

- [ ] **Step 2: Rodar e ver falhar** (hoje só a Ana lê; `listAuthorDiary` não existe).
- [ ] **Step 3: Implementar** o predicado, `ownMomentSql`, `canSeePerson`, `listAuthorDiary` e os filtros. `models/shelf.ts` já filtra por autor e não se mexe (é da fase 4).
- [ ] **Step 4: Escrever o ADR** com as três mudanças na spec (D1, D2, D3), o porquê de cada uma e o que volta depois (deny e "só com").
- [ ] **Step 5: Rodar a matriz e `moment-privacy.test.ts`, depois a suíte inteira com a trava.**
- [ ] **Step 6: Commit** `feat: predicado único de visibilidade com o círculo` e abrir o PR 2 (T2 a T4); avisar a sessão-mãe: a fase 4 usa `visibleMomentSql` + `ownMomentSql` nas estantes e `canSeePerson` no perfil.

### Task 5: A página `/circulo`

**Files:**

- Create: `app/(app)/circulo/page.tsx`, `app/(app)/circulo/actions.ts`
- Create: `components/circle/AddByUsername.tsx`, `components/circle/PeopleList.tsx`, `components/circle/circle.module.css`
- Modify: `components/shell/SideMenu.tsx` (item "Círculo"), `lib/nav.ts` (`/circulo` conta como "eu")
- Test: `tests/integration/pages/circulo.test.ts`

**Interfaces:**

- Consumes: T1 (`findPersonByUsername`, `normalizeUsername`), T2 (`addMember`, `removeMember`, `listMembers`, `listCirclesIRead`, `leaveCircle`).
- Produces: `addByUsernameAction(previous, formData)`, com limite `consumeRateLimit("circle-add:<id>", { windowSeconds: 3600, max: 30 })`. Usuário que não existe e o próprio @ dão a mesma mensagem: "Não achamos ninguém com esse nome."; o teto dá "Seu círculo chegou a 25 pessoas."

Textos: "Quem lê o seu diário" (rosto, nome e @, com "Tirar do círculo"); o campo "Adicionar pelo @" com "Adicionar"; com 15 ou mais, "Seu círculo está ficando grande. Ele é para quem você quer perto."; "Diários que você lê" (cada um ligando para a página-diário, com "Sair"). Vazio: "Ninguém lê o seu diário ainda. Adicione alguém pelo @."

- [ ] **Step 1: Testes que falham:** adicionar `@bia` põe a Bia no círculo da Ana e não a Ana no da Bia; `@ninguem` e o próprio @ dão a mesma mensagem; tirar e sair são silenciosos; a Bia vê a Ana em "Diários que você lê"; a página exige sessão com consentimento.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** (actions finas: sessão com consentimento, model, `revalidatePath`, redirect fora do try).
- [ ] **Step 4: Rodar e ver passar; conferir com `playwright-cli` nas quatro larguras, claro e escuro.**
- [ ] **Step 5: Commit** `feat: página do círculo` e abrir o PR 3; avisar a sessão-mãe.

### Task 6: "Quem pode ler?" no composer

**Files:**

- Create: `components/audience/AudiencePicker.tsx`, `components/audience/AudienceConfirm.tsx`, `components/audience/audience.module.css`
- Modify: `lib/audience.ts` (`audienceLabel`, `audienceSentence`)
- Modify: `components/badge/AudienceBadge.tsx` (recebe `audience`)
- Modify: `components/composer/Composer.tsx` (só trocar o `<span className={styles.audience}>` por `<AudiencePicker>` e aceitar as props `audience` e `members`)
- Modify: `models/moment-form.ts` (lê `audience` e `confirmado`)
- Modify: `app/(app)/diario/actions.ts`, `app/(app)/diario/novo/page.tsx`, `app/(app)/diario/[id]/editar/page.tsx`, `app/(app)/diario/(lista)/page.tsx`, `components/diary/Timeline.tsx` (o selo de cada momento próprio vem de `readAudiences`)
- Test: `tests/unit/lib/audience.test.ts`, `tests/unit/app/audience-picker.test.tsx` (no molde de `composer-tools.test.tsx`), `tests/integration/pages/plateia.test.ts`

**Interfaces:**

- Consumes: `Audience`, `parseAudience`, `widens`, `setAudience`, `readAudiences` (T3), `listMembers` (T2).
- Produces:
  - Campos do formulário: `audience` (`private`, `circle` ou `quintal`) e `confirmado` (`"1"` depois da confirmação).
  - `audienceLabel(a: Audience): string`: "Só eu", "Círculo", "Público".
  - `audienceSentence(a: Audience, members: Person[]): string`: "Só você vai ler."; "Seu círculo vai ler: Ana e Bia." (nomes com `Intl.ListFormat("pt-BR")`; com mais de 3, "Ana, Bia, Caio e mais gente do seu círculo vão ler.", sem número); "Seu círculo ainda está vazio. Só você vai ler."; "Quem tem conta no Quintal vai ler."

Comportamento (D1): uma pílula pequena com o ícone e o nome da plateia atual. Ela abre uma lista curta (`role="listbox"`, nome acessível "Quem pode ler?") com três linhas de ícone e nome; setas mudam, Enter escolhe, Esc fecha e devolve o foco à pílula. A frase de `audienceSentence` aparece embaixo da lista aberta, num `aria-live="polite"`. Ao guardar, se `widens(antes, depois)`, abre `AudienceConfirm`: um diálogo com a frase, os rostos e nomes do círculo (ou "Todo mundo com conta no Quintal") e os botões "Dividir" e "Voltar", sem timer; "Dividir" reenvia com `confirmado=1`. No servidor, as actions recusam uma ampliação sem `confirmado` com "Confirme quem vai ler.", e nada é gravado.

- [ ] **Step 1: Testes que falham:** `audienceSentence` com 0, 2 e 4 membros e com `quintal`; componente: a pílula mostra "Só eu", a lista tem as três opções com ícone, escolher "Círculo" troca a pílula e a frase; página: criar com `circle` sem `confirmado` → mensagem e nada criado; com `confirmado=1`, a Bia lê; editar de `circle` para `private` não pede confirmação; o selo da Ana mostra "Círculo"; `audience=todos` → mensagem de erro, nada muda.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar; conferir com `playwright-cli` (só teclado, `snapshot` para o leitor de tela, movimento reduzido) nas quatro larguras, claro e escuro.**
- [ ] **Step 5: Commit** `feat: escolher quem pode ler no composer` e abrir o PR 4; avisar a sessão-mãe (a fase 3 rebaseia o `Composer.tsx`).

### Task 7: Página-diário `/pessoas/[usuario]` e "Ver como"

**Files:**

- Create: `app/(app)/pessoas/[usuario]/page.tsx`
- Modify: `next.config.ts` (`rewrites`: `/@:usuario` → `/pessoas/:usuario`)
- Create: `components/person/PersonHeader.tsx`, `components/person/ViewAs.tsx`, `components/person/person.module.css`
- Modify: `components/diary/Timeline.tsx` (prop `author?`: com ela, os registros vêm como bilhete, com rosto e sem `MomentMenu`)
- Modify: `components/search/*` (resultado de outra pessoa com rosto, nome e link para a página dela)
- Test: `tests/integration/pages/pessoas.test.ts`

**Interfaces:**

- Consumes: `listAuthorDiary`, `canSeePerson` (T4), `findPersonByUsername` (T1), `readAudiences` (T3), `listMembers` (T2).
- Produces: rota `/pessoas/<usuario>?cursor=<c>&como=<usuario|quintal>`.

Comportamento: cabeçalho com rosto, nome, @ e título do diário (lidos de `users`: `name`, `username`, `diary_title`; bio e capa são da fase 4). Lista pela data do momento, paginada como o diário. Na sua própria página, "Ver como…" lista os membros do seu círculo e "Alguém do Quintal". Com `como`, a lista é `listAuthorDiary` com essa pessoa no lugar de quem lê (ou, para `quintal`, um leitor sem círculo nenhum) e uma faixa diz "Você está vendo como Bia vê." ou "Você está vendo como alguém de fora do círculo vê.", com "Voltar". `como` na página de outra pessoa, ou com alguém de fora do seu círculo, é ignorado.

- [ ] **Step 1: Testes que falham:** `stranger and unknown username get the same 404` (status e corpo iguais, sem o nome da Ana: o Fábio com a Ana só privada, e `@naoexiste`); `/@ana` abre a mesma página; `a member sees only what was given to her`; `ver como shows exactly what she sees` (os ids na página da Ana com `?como=bia` são os da página da Ana aberta pela Bia; o mesmo para `quintal` e o Fábio); `ver como only works on your own page`; a busca da Bia acha o `circulo` da Ana com o nome dela e não acha o `privado`.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** O `usuario` da rota passa por `normalizeUsername` e pelo formato antes de ir ao banco; fora de forma é 404.
- [ ] **Step 4: Rodar e ver passar; conferir com `playwright-cli`, incluindo 320 px com um registro de "domingo,".**
- [ ] **Step 5: Commit** `feat: página-diário de cada pessoa e ver como`.

### Task 8: Novidades

**Files:**

- Create: `models/news.ts`, `app/(app)/novidades/page.tsx`
- Modify: `components/diary/DiaryHeader.tsx` (link "Novidades", sem número)
- Modify: `lib/nav.ts` (`/novidades` conta como "inicio")
- Modify: `tests/integration/models/privacy-matrix.test.ts` (novo caminho)
- Test: `tests/integration/models/news.test.ts`, `tests/integration/pages/novidades.test.ts`

**Interfaces:**

- Consumes: `visibleMomentSql` (T4), `Timeline` com `author` (T7).
- Produces:
  - `NEWS_DAYS = 30`
  - `listNews(viewer: Viewer, options: { cursor?: string | null; limit?: number; now?: Date }): Promise<{ items: Array<Moment & { sharedAt: Date }>; nextCursor: string | null }>`: momentos de outras pessoas que `viewer` lê, com `sharedAt` = o `created_at` mais recente entre as concessões que o alcançam, dentro dos últimos `NEWS_DAYS`; ordem `sharedAt DESC, id DESC`; cursor `sharedAt ISO|id` em base64url, validado como em `moment-list.ts`.

Comportamento: registros como bilhete (rosto, nome, fundo `--bilhete`), agrupados pelo dia em que chegaram. No fim: "Você está em dia." e "O que é mais antigo fica no diário de cada pessoa." Vazio: "Ninguém dividiu nada com você nos últimos 30 dias." com link para `/circulo`.

- [ ] **Step 1: Testes que falham:** `orders by share date, not by moment date`; `widening later brings it to the top` (de `circle` para `quintal`, a concessão nova sobe o momento para todo mundo que lê); `keeps the share date when the audience stays`; `ends after 30 days`; `never lists my own moments`; matriz: `listNews` de cada pessoa é o conjunto da tabela de T4, sem a Ana.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar; conferir com `playwright-cli` nas quatro larguras, claro e escuro.**
- [ ] **Step 5: Commit** `feat: novidades` e abrir o PR 5 (T7 e T8); avisar a sessão-mãe.

### Task 9: Membros convidam (depois do #16)

Só começa com o #16 na `main`.

**Files:**

- Modify: `models/invite.ts` (`INVITE_RULES.membersCanInvite = true`)
- Test: `tests/integration/models/invite.test.ts`

- [ ] **Step 1: Testes que falham:** `a member with quota creates an invite`; `a member without quota cannot`; o teste atual que espera a recusa do membro muda de lado.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar e ver passar.**
- [ ] **Step 5: Commit** `feat: membros convidam com cota` e abrir o PR 6; avisar a sessão-mãe.

---

## Fora desta fase

Métrica semanal (cortada do beta pela pessoa dona: com 3 a 5 pessoas, o critério da M3 vira uso observado), link secreto, "Círculo, exceto" e "Só com", perfis de comunidade na matriz (fase 6), histórico de compartilhamento e recolher em lote, reações, respostas e "guardar" (fase 2), estantes de outras pessoas, bio e capa no perfil (fase 4), mídia privada (fase 3).
