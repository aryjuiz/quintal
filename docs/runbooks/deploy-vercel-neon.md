# Runbook: deploy na Vercel com Neon em São Paulo

Guia da Task 6 da M0 (`docs/superpowers/plans/2026-12-03-m0-fundacao.md`). Quem segue é a pessoa dona do projeto: as contas e as chaves são suas, e **nenhum segredo passa pelo chat nem por um agente**. As URLs do banco vão direto do painel do Neon para o painel da Vercel.

Ao final: o Neon com Postgres 17 em `aws-sa-east-1`, o projeto na Vercel com funções em `gru1`, as migrações rodando no build e `/api/v1/status` respondendo no preview do PR.

## Como as peças se ligam

| Ambiente da Vercel | Branch do Neon               | `DATABASE_URL` (app) | `DATABASE_URL_UNPOOLED` (migrações) |
| ------------------ | ---------------------------- | -------------------- | ----------------------------------- |
| Production         | padrão (`main`/`production`) | URL **com** pooler   | URL direta                          |
| Preview            | `preview`                    | URL **com** pooler   | URL direta                          |
| Development        | nenhum (usa o Docker local)  | não cadastrar        | não cadastrar                       |

- O app abre conexões curtas a cada função, por isso usa o pooler do Neon (o host tem `-pooler`).
- O build roda o script `vercel-build` do `package.json`: primeiro `node-pg-migrate ... --database-url-var DATABASE_URL_UNPOOLED up`, depois `next build`. Migração precisa da conexão direta (o pooler do Neon funciona em modo transação e não segura os locks de uma migração).
- Os previews de todos os PRs dividem o branch `preview` do Neon. Produção nunca é migrada por um preview.

## 0. Antes de começar

- [ ] O repositório `aryjuiz/quintal` está no GitHub e o CI do PR da M0 está verde.
- [ ] Você tem acesso de administrador ao repositório (a Vercel pede para instalar o app dela nele).
- [ ] Um gerenciador de senhas aberto, para guardar a senha do banco se o Neon mostrar.

## 1. Neon: banco em São Paulo

1. Entre em <https://console.neon.tech> e crie a conta (o plano Free basta).
2. **New Project**:
   - **Project name:** `quintal`
   - **Postgres version:** **17**
   - **Cloud provider:** AWS
   - **Region:** **AWS South America East 1 (São Paulo)**, o `aws-sa-east-1`
   - **Database name:** `quintal` (ou deixe o padrão `neondb`; o app não depende do nome)
3. Confirme em **Settings → General** que a região é `aws-sa-east-1`. Região não muda depois: se errar, apague o projeto e crie de novo (ainda não há dados).
4. Anote o nome do branch padrão (o painel chama de `main` ou `production`). Ele é o banco de **produção**.
5. **Branches → Create branch**:
   - **Name:** `preview`
   - **Parent:** o branch padrão
   - Inclua um compute (endpoint) para o branch.

### Pegar as URLs sem expor

Para cada branch (padrão e `preview`), em **Dashboard → Connect**:

1. Escolha o branch, o banco e a role dona (`neondb_owner` ou a que o Neon criou).
2. Com **Connection pooling ligado**, copie a URL: é a `DATABASE_URL` daquele ambiente (o host termina em `-pooler.sa-east-1.aws.neon.tech`).
3. Com **Connection pooling desligado**, copie a URL: é a `DATABASE_URL_UNPOOLED`.
4. **Troque `sslmode=require` por `sslmode=verify-full`** nas duas URLs antes de colar na Vercel. O `pg` 8.23 trata `require` como `verify-full` mas imprime um aviso de depreciação a cada conexão; `verify-full` valida o certificado (o do Neon é de uma CA pública) e não gera ruído no log. Mantenha o `channel_binding=require` se vier.

Cole cada URL direto no passo 2.3. Não salve em arquivo do repositório, não mande no chat, não faça print.

## 2. Vercel: projeto em São Paulo

1. Entre em <https://vercel.com> com a conta do GitHub (plano Hobby; o projeto não é comercial).
2. **Add New → Project → Import Git Repository** e escolha `aryjuiz/quintal`. Se ele não aparecer, autorize o app da Vercel no repositório (só nele, não em todos).
3. Na tela de configuração:
   - **Framework Preset:** Next.js (detectado sozinho).
   - **Root Directory:** `./`
   - **Build Command:** deixe o padrão. A Vercel usa o script `vercel-build` quando ele existe, e é ele que migra o banco.
   - **Environment Variables:** **não** cadastre aqui (essa tela grava para todos os ambientes). Clique em **Deploy** assim mesmo; o primeiro build vai falhar sem as variáveis, e tudo bem.
4. **Settings → Build and Deployment → Node.js Version:** **24.x** (o `engines` do `package.json` já pede 24.x; confira que o painel concorda).
5. **Settings → Functions → Function Region:** **São Paulo, Brazil (gru1)**. Quando o `vercel.json` da Task 6 (com `"regions": ["gru1"]`) entrar no repositório, ele passa a mandar; a configuração do painel fica de reserva.
6. **Settings → Environment Variables**, uma variável por vez, marcando **Sensitive** (o valor não pode ser lido de volta depois de salvo):

   | Key                     | Environments | Value                              |
   | ----------------------- | ------------ | ---------------------------------- |
   | `DATABASE_URL`          | Production   | URL com pooler do branch padrão    |
   | `DATABASE_URL_UNPOOLED` | Production   | URL direta do branch padrão        |
   | `DATABASE_URL`          | Preview      | URL com pooler do branch `preview` |
   | `DATABASE_URL_UNPOOLED` | Preview      | URL direta do branch `preview`     |

   Não marque **Development**: no local o app usa o Postgres do Docker (`.env.development`), e um `vercel env pull` traria a URL de um banco real para a sua máquina.

7. **Settings → Deployment Protection:** deixe **Vercel Authentication** ligada para os previews (é o padrão). Os previews ficam atrás do seu login da Vercel.

## 3. Publicar e verificar

1. Em **Deployments**, abra o último deploy do branch do PR da M0 e clique em **Redeploy** (ou faça um push qualquer no branch).
2. No log do build, procure as linhas do `node-pg-migrate`: a migração `..._extensions` aplicada (ou "No migrations to run!" a partir do segundo deploy). Se aparecer erro de conexão, veja **Problemas comuns** abaixo.
3. Abra `<url-do-preview>/api/v1/status` no navegador (logado na Vercel). O esperado é um JSON com:
   - `dependencies.database.version` começando com **17**;
   - `max_connections` e `opened_connections` com números;
   - nenhum erro 500.
4. Em **Deployments → (o deploy) → Functions**, confira que a região é **gru1**.
5. Quando a Task 6 entrar no código, rode também:

   ```bash
   npm run smoke -- https://<projeto>.vercel.app
   ```

   Esperado: `ok` e código de saída 0. Esse comando só busca a rota pública de status; não precisa de nenhuma chave.

6. Depois do merge no `main`, a produção sobe sozinha e migra o branch padrão do Neon. Repita o passo 3 na URL de produção.

## Problemas comuns

- **`DATABASE_URL não definida`** no build ou na função: a variável não foi cadastrada para aquele ambiente (Production ou Preview). O app nunca imprime o valor, só o nome.
- **Erro de migração com `DATABASE_URL_UNPOOLED`**: a URL direta não foi cadastrada, ou foi colada a URL com pooler no lugar dela (o host não pode ter `-pooler`).
- **`SECURITY WARNING` ou aviso de `sslmode` no log**: a URL ainda está com `sslmode=require`. Troque por `verify-full` (passo 1, item 4) e faça redeploy.
- **Primeira requisição lenta (alguns centésimos de segundo a mais)**: o Neon Free suspende o compute depois de 5 minutos sem uso e acorda na primeira conexão. Esperado no plano grátis.
- **Um PR abandonado deixou uma migração no branch `preview`**: no Neon, **Branches → preview → Reset from parent** volta o `preview` ao estado da produção. Os previews seguintes migram de novo.
- **Região errada nas funções**: confira o passo 2.5 e, depois da Task 6, o `vercel.json`.

## Se uma URL vazar

Se uma `DATABASE_URL` aparecer em log, chat, print ou commit:

1. No Neon, **Roles → (a role) → Reset password**. A senha antiga para de funcionar na hora.
2. Copie as novas URLs (passo 1) e atualize as variáveis da Vercel daquele ambiente.
3. Faça **Redeploy** do último deploy daquele ambiente.
4. Se foi num commit, reescrever o histórico não basta (o repositório é público e pode ter sido clonado): a troca de senha é o que resolve.

## Fica para depois

- **Backup:** o Neon Free guarda só 6 h de restore. O `pg_dump` diário criptografado para o R2, pelo GitHub Actions, entra antes de haver dados de outras pessoas.
- **Domínio próprio:** antes da M3, junto com as passkeys e o domínio verificado no Resend.
- **Vercel Pro e licenças comerciais:** só antes de cobrar qualquer coisa (ver o [ADR 0001](../adr/0001-stack.md)).
