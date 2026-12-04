# ADR 0001: Stack do Quintal

- **Status:** aceito
- **Data:** 03/12/2026
- **Fonte:** seção Arquitetura de [`docs/superpowers/specs/2026-12-03-quintal-design.md`](../superpowers/specs/2026-12-03-quintal-design.md)

## Contexto

O Quintal é um diário de momentos e gostos em que cada página escolhe quem pode ler. O produto vive de uma regra só: **ninguém vê o que não foi dividido com ele**, nem os metadados (datas, contagens, buracos no calendário). Isso pede:

- um banco relacional em que a regra de visibilidade seja **um único predicado SQL**, testável contra uma matriz de perfis;
- busca em português, compartilhamento simples e recuperação de conta no servidor;
- custo perto de zero enquanto o círculo tiver cerca de 10 pessoas, e um caminho claro para crescer;
- dados perto de quem usa (Brasil) e um conjunto pequeno de peças que uma pessoa sozinha, com agentes, consiga manter.

## Decisão

| Camada         | Escolha                                                                             |
| -------------- | ----------------------------------------------------------------------------------- |
| App            | Next.js 16 (App Router) + TypeScript `strict`, monólito com `app/api/v1/**`         |
| Banco          | Postgres 17: Docker Compose no local, **Neon `aws-sa-east-1`** em produção          |
| Acesso a dados | `pg` (um `Pool`) + **node-pg-migrate** com migrações em SQL, sem ORM                |
| Login          | **Better Auth** com link mágico; passkeys junto com o domínio próprio (antes da M3) |
| Hospedagem     | **Vercel**, funções em **`gru1`** (São Paulo), plano Hobby                          |
| Fotos          | **Cloudflare R2** privado + `sharp` (sem EXIF/GPS), a partir da M4                  |
| E-mail         | Resend                                                                              |
| Qualidade      | Jest (unitário e integração com Postgres real), GitHub Actions, Renovate            |

Detalhes que vêm junto com a decisão:

- O app usa uma única variável de conexão, `DATABASE_URL` (com pooler em produção). As migrações em produção usam `DATABASE_URL_UNPOOLED`, a conexão direta.
- As migrações rodam **no build da Vercel** (`vercel-build`), antes do `next build`.
- Nenhuma credencial vai para log: o acesso ao banco reescreve os erros sem senha nem string de conexão.

## Alternativas descartadas

**Supabase "tudo em um" (banco, login, storage).** Resolveria três peças de uma vez, mas o plano grátis tem 500 MB, pausa o projeto depois de uma semana sem uso e não tem backup. Além disso, a autorização ficaria espalhada em políticas RLS ligadas ao login do fornecedor, e o Quintal precisa de um único predicado que a gente teste de ponta a ponta.

**Local-first com criptografia ponta a ponta desde o início.** É a opção mais privada, mas inviabiliza busca no servidor, torna o compartilhamento com o círculo e com comunidades muito mais complexo e impede recuperar a conta de quem perde a chave. Fica como um "cofre" opcional na M7.

**ORM (Prisma, Drizzle).** O predicado de visibilidade é SQL puro e precisa ser lido e revisado como SQL. Um ORM esconderia exatamente a parte que mais importa revisar.

## Consequências

- **Atualização mensal do Next.js é obrigatória.** Houve uma CVE crítica (React2Shell) em dez/2025; o Renovate abre os PRs de `next` e `react` a qualquer hora, e o CI precisa estar verde para entrarem.
- **Migrações no build:** um deploy com migração quebrada falha antes de subir, o que é bom, mas as migrações precisam ser compatíveis com a versão anterior do app (o deploy antigo continua servindo enquanto o novo builda). Previews migram o branch `preview` do Neon, nunca o de produção.
- **Hobby só enquanto não houver cobrança.** Antes de qualquer receita: Vercel Pro, licenças comerciais do TMDB e do Open-Meteo e revisão jurídica.
- **Backup é nosso:** o Neon Free guarda só 6 h de restore, então um `pg_dump` diário criptografado para o R2 entra pelo GitHub Actions.
- **Dependência de fornecedores nos EUA** (Vercel, Neon, Cloudflare, Resend), mesmo com dados em São Paulo; vai para o mapa de fornecedores da LGPD.
- **node-pg-migrate 9 é só ESM:** o Jest roda a CLI num processo separado (ver os obstáculos conhecidos no `CLAUDE.md`).
- **Caminho de crescimento:** monólito → fila → réplica de leitura → Photon próprio → app nativo só se for preciso.
