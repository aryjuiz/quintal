# Backup e restauração

O Neon Free guarda só 6 horas de histórico. Por isso, todo dia às 04:00 (São Paulo) o workflow [`backup.yaml`](../../.github/workflows/backup.yaml) faz um `pg_dump` do banco de produção, criptografa com `age` e guarda no Cloudflare R2:

```text
pg_dump (Neon, conexão direta) → age (chave pública) → quintal-AAAA-MM-DD.dump.age no bucket quintal-backups
```

- **Retenção:** 14 dias, pela regra de ciclo de vida do bucket.
- **Quem lê:** só quem tem a chave privada `age`. O R2, o GitHub e a Cloudflare guardam apenas o arquivo criptografado.
- **Falha:** qualquer erro deixa o job vermelho, e o GitHub manda e-mail para a pessoa dona do repositório.
- O agendamento só roda a partir do `main`. Antes do merge, dá para disparar o backup à mão (veja o passo 5).

## Preparação (uma vez, feita pela pessoa dona)

O agente não cria contas, chaves nem segredos. Os passos abaixo são seus.

### 1. Gerar as chaves `age`

```bash
brew install age
```

```bash
age-keygen -o quintal-backup.key
```

O comando mostra a linha `Public key: age1pq1...`. O age 1.3 ou mais novo gera por padrão uma chave pós-quântica (ML-KEM-768 + X25519); o workflow instala o age 1.4.0 para entendê-la. Para restaurar, use também o age 1.3 ou mais novo.

- **Chave pública** (`age1...`): vai para o segredo `BACKUP_AGE_RECIPIENT`. Ela só criptografa.
- **Chave privada** (o arquivo `quintal-backup.key`): guarde no gerenciador de senhas, como nota segura ou anexo, e apague o arquivo do computador. Sem ela, nenhum backup pode ser aberto. Se ela vazar, todos os backups ficam legíveis.

```bash
rm quintal-backup.key
```

### 2. Criar o bucket no R2

No painel da Cloudflare, em **R2 Object Storage**:

1. **Create bucket**: nome `quintal-backups`, local automático, classe Standard. O bucket nasce privado; não ligue o acesso público nem um domínio.
2. No bucket, abra **Settings → Object lifecycle rules → Add rule**: aplique a todos os objetos e marque **Delete objects after 14 days**.
3. Anote o **Account ID** (aparece na página do R2). O endpoint é `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`.

### 3. Criar um token só para esse bucket

Em **R2 → Manage API tokens → Create API token**:

- Permissão: **Object Read & Write**.
- Escopo: **Apply to specific buckets only** → `quintal-backups`.
- Validade: sem expiração, ou anote a data para trocar.

Ao criar, a Cloudflare mostra uma única vez o **Access Key ID** e o **Secret Access Key**.

### 4. Cadastrar os segredos no GitHub

Cada comando pede o valor sem mostrá-lo na tela e sem guardá-lo no histórico do terminal:

```bash
gh secret set DATABASE_URL_UNPOOLED
```

```bash
gh secret set BACKUP_AGE_RECIPIENT
```

```bash
gh secret set R2_ACCESS_KEY_ID
```

```bash
gh secret set R2_SECRET_ACCESS_KEY
```

```bash
gh secret set R2_ENDPOINT
```

```bash
gh secret set R2_BUCKET
```

- `DATABASE_URL_UNPOOLED`: a conexão **direta** do Neon (sem `-pooler` no host). O `pg_dump` usa a libpq, que só confere o certificado com `sslrootcert=system`. Termine a URL com `?sslmode=verify-full&sslrootcert=system`. Com só `sslmode=verify-full`, como na Vercel, a libpq procura um `root.crt` que não existe e falha.
- `R2_ENDPOINT`: `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`, sem o nome do bucket.
- `R2_BUCKET`: `quintal-backups`.

O papel do banco usado no backup precisa ler todas as tabelas. O dono padrão do Neon serve. Um papel só de leitura também serve, se tiver `SELECT` em tudo.

### 5. Primeiro backup

O GitHub só dispara um workflow manual que já exista no branch padrão: rode depois do merge da M1 na `main`.

```bash
gh workflow run backup.yaml
```

```bash
gh run watch
```

Esperado: o job fica verde, o log termina em `Enviado quintal-AAAA-MM-DD.dump.age (N bytes)` e o arquivo do dia aparece no bucket.

## Restaurar

Restaure sempre num banco novo, nunca por cima de um banco em uso.

1. Baixe o arquivo do dia escolhido. Pelo painel do R2, ou com a AWS CLI e o mesmo token:

   ```bash
   aws s3 cp s3://quintal-backups/quintal-AAAA-MM-DD.dump.age . --endpoint-url https://<ACCOUNT_ID>.r2.cloudflarestorage.com
   ```

2. Recrie a chave privada do gerenciador de senhas num arquivo temporário (`quintal-backup.key`).

3. **No Postgres local** (o do `npm run dev`, container `quintal-postgres`), crie um banco vazio e restaure:

   ```bash
   docker exec quintal-postgres createdb -U local_user quintal_restore
   ```

   ```bash
   age -d -i quintal-backup.key quintal-AAAA-MM-DD.dump.age | docker exec -i quintal-postgres pg_restore --no-owner -U local_user -d quintal_restore
   ```

   `local_user` é o `POSTGRES_USER` do `.env.development`.

4. **Em produção** (desastre real): crie um branch ou banco novo no Neon, rode o mesmo `age -d ... | pg_restore --no-owner -d "<URL direta do banco novo>"` e troque `DATABASE_URL` e `DATABASE_URL_UNPOOLED` na Vercel. O `pg_restore` precisa ser da versão 18 ou mais nova.

5. Apague a chave e o arquivo baixado:

   ```bash
   rm quintal-backup.key quintal-AAAA-MM-DD.dump.age
   ```

## Treino de restauração (uma vez por mês)

1. Siga os passos 1 a 3 de **Restaurar** com o backup mais recente.
2. Compare as contagens:

   ```bash
   docker exec quintal-postgres psql -U local_user -d quintal_restore -c "SELECT count(*) FROM moments"
   ```

   Esperado: igual à contagem da produção no horário do backup (04:00), pelo SQL Editor do Neon.

3. Anote a data e o resultado no fim deste arquivo e apague o banco de treino:

   ```bash
   docker exec quintal-postgres dropdb -U local_user quintal_restore
   ```

## Se algo der errado

| Sintoma no log                                        | Causa provável e correção                                                                  |
| ----------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| `Segredo ausente: NOME`                               | O segredo não foi cadastrado (passo 4).                                                    |
| `R2_ENDPOINT fora do formato ...`                     | Só o Account ID, espaço ou `http://`: use `https://<ACCOUNT_ID>.r2.cloudflarestorage.com`. |
| `R2_ENDPOINT termina com um caminho`                  | A URL "S3 API" da página do bucket traz o nome do bucket no fim: tire-o.                   |
| `root certificate file ... does not exist`            | Falta `sslrootcert=system` na `DATABASE_URL_UNPOOLED`.                                     |
| `server version: 19...; pg_dump version: 18...`       | O Neon subiu de versão: troque `18` por `19` nos dois lugares do workflow.                 |
| `AccessDenied` ou `InvalidAccessKeyId` no `aws s3 cp` | O token expirou ou não tem o bucket no escopo (passo 3).                                   |
| `Backup pequeno demais`                               | O dump saiu vazio: confira se a URL aponta para o banco certo.                             |
| A chave privada se perdeu                             | Os backups antigos não abrem mais. Gere chaves novas (passo 1) e troque o segredo.         |

## Registro dos treinos

| Data | Backup usado | `moments` no backup | `moments` na produção | Resultado |
| ---- | ------------ | ------------------- | --------------------- | --------- |
