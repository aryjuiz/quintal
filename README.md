# Quintal

Seu diário de momentos e gostos, e cada página escolhe quem pode ler.

Tudo nasce privado ("Só eu"). Depois, cada momento pode ser dividido com o círculo, com pessoas escolhidas, com uma comunidade ou por um link secreto. Os gostos (livros, filmes, discos, viagens) viram os **Cômodos**: Biblioteca, Locadora, Discoteca e Varal. É mais caderno do que vitrine: sem streaks, sem números de popularidade, sem feed algorítmico.

> "Quintal" é o codinome do repositório; o nome do produto pode mudar.

## Pré-requisitos

- [nvm](https://github.com/nvm-sh/nvm) com Node 24 (o mesmo do CI e da Vercel).
- Docker com `docker compose` (OrbStack ou Docker Desktop). O Postgres local usa a porta **5433**.

## Como rodar

```bash
nvm use
npm install
npm run dev
```

`npm run dev` sobe o Postgres 17 no Docker, espera ele responder, aplica as migrações e roda o `next dev` em <http://localhost:3000>. A rota <http://localhost:3000/api/v1/status> mostra a versão do banco e as conexões abertas.

```bash
npm test
```

`npm test` sobe o Postgres e o `next dev` e roda o Jest de ponta a ponta (testes unitários e de integração com banco real). A cobertura sai em `coverage/`.

Antes de abrir um PR:

```bash
npm run lint:prettier:check && npm run lint:eslint:check && npm run typecheck
```

Outros comandos úteis: `npm run services:stop` (para o Postgres), `npm run services:down` (remove o contêiner) e `npm run migrations:create -- nome` (nova migração em SQL).

## Estrutura

| Pasta                  | O que tem                                                         |
| ---------------------- | ----------------------------------------------------------------- |
| `app/`                 | Páginas (App Router) e a API em `app/api/v1/**`                   |
| `models/`              | Regras do domínio; toda leitura recebe quem está lendo (`viewer`) |
| `models/authorization` | O único lugar que decide quem vê o quê                            |
| `infra/`               | Banco (`pg`), migrações SQL, scripts, e-mail e erros              |
| `lib/`                 | Funções puras                                                     |
| `components/`          | Componentes de interface                                          |
| `design/`              | Tokens (`tokens.css`, modos Café e Vinho) e as telas de exemplo   |
| `tests/`               | `unit/` e `integration/` (Jest)                                   |
| `docs/`                | Design, planos, ADRs e runbooks                                   |

`models/` e `components/` chegam com a M1. Imports partem da raiz: `import database from "infra/database"`.

## Documentação

- **Design aprovado** (a autoridade): [`docs/superpowers/specs/2026-12-03-quintal-design.md`](docs/superpowers/specs/2026-12-03-quintal-design.md)
- **Planos de execução**: [`docs/superpowers/plans/`](docs/superpowers/plans/)
- **Decisões de arquitetura (ADRs)**: [`docs/adr/`](docs/adr/), a começar pela [stack](docs/adr/0001-stack.md)
- **Telas de exemplo do visual**: [`design/mockups/`](design/mockups/) (sirva a pasta com `python3 -m http.server` para abrir no navegador)
- **Deploy (Vercel + Neon)**: [`docs/runbooks/deploy-vercel-neon.md`](docs/runbooks/deploy-vercel-neon.md)

## Como os agentes trabalham

O código do Quintal é escrito por agentes de IA, com uma pessoa dona do projeto revisando e decidindo. O jeito de trabalhar segue o Extreme Programming, e está todo no [`CLAUDE.md`](CLAUDE.md), a spec viva que todo agente lê antes de começar:

- **Papéis:** a pessoa dona decide o quê e o porquê (escopo, prioridade, visual, privacidade) e faz todos os merges; o agente decide o como, e diz quando um pedido superengenheira ou abre risco de privacidade.
- **Teste antes do código** e **commits pequenos e sempre verdes**: cada commit passa em Prettier, ESLint, typecheck e testes.
- **Um branch por frente e PRs pequenos.** Frentes diferentes (fundação, design, M1) rodam em paralelo, cada uma no seu branch.
- **Segurança é hábito:** validação nas bordas, o predicado de visibilidade em toda leitura, 404 (nunca 403) para o que a pessoa não pode ver, logs sem conteúdo nem segredos. O CI roda `npm audit` e análise estática de segurança em todo PR.
- **Obstáculos conhecidos:** cada problema descoberto vira uma entrada no `CLAUDE.md`, para a próxima sessão não tropeçar de novo.
- **Segredos nunca passam pelo chat.** Contas e chaves são criadas pela pessoa dona, direto nos painéis.

As regras de Next.js específicas da versão instalada estão em [`AGENTS.md`](AGENTS.md).
