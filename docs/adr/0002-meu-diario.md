# ADR 0002: Meu diário (M1)

- **Status:** aceito
- **Data:** 05/12/2026
- **Fonte:** plano [`2026-12-03-m1-meu-diario.md`](../superpowers/plans/2026-12-03-m1-meu-diario.md) e seções Autorização e LGPD da [spec](../superpowers/specs/2026-12-03-quintal-design.md)

## Contexto

A M1 transforma a fundação da M0 no diário de uso diário de uma pessoa só: entrar, aceitar os consentimentos, escrever com data retroativa e música, ver a linha do tempo e o calendário, buscar, exportar e excluir a conta. Ninguém além da dona tem conta ainda, mas as regras de privacidade e a LGPD valem desde já, para a M3 (círculo e convites) não precisar reconstruir a base.

## Decisões

### Entrada: link mágico com cadastro fechado

- Login só por link mágico do Better Auth, válido por 15 minutos e de uso único. Passkeys esperam o domínio próprio (M3).
- **Cadastro fechado:** na M1, só o `ADMIN_EMAIL` e quem já tem conta recebem o link. Um e-mail desconhecido recebe a mesma resposta, no mesmo tempo, e nenhum e-mail. O envio roda depois da resposta (`after()`), então nem o tempo denuncia quem tem conta.
- O e-mail é normalizado antes da validação (`Admin@X ` vira `admin@x`).
- Limite de 3 pedidos de link por minuto por IP, guardado no Postgres com `consume` atômico, para ninguém esgotar a cota do Resend.
- `/update-user` do Better Auth fica fechado: o nome só muda pelo `updateProfile`, que valida na borda.
- **Por quê:** sem senha para vazar e sem formulário de cadastro aberto. A cota de e-mails do Resend sem domínio só entrega para a dona, o que já combina com a M1.

### Tabelas do Better Auth em `snake_case`, criadas pelas nossas migrações

O Better Auth usa o mesmo `Pool` do `pg`, mas as tabelas (`users`, `sessions`, `accounts`, `verifications`) nascem nas nossas migrações SQL, com nomes em `snake_case` mapeados na configuração. **Por quê:** o banco continua um só, revisável em SQL, sem a CLI de migração de terceiros. Uma migração do Better Auth vira uma migração nossa, lida e testada.

### Consentimentos separados e um portão único

- Três consentimentos obrigatórios e separados, versão `2026-12`: `age_18`, `terms` e `sensitive_data` (art. 11, I).
- Toda página, ação e rota do diário chama `requireConsentedViewer()`. O layout sozinho não basta: ele não roda de novo em navegação no cliente nem cobre Server Actions.
- `/conta` (exportar e excluir) exige só a sessão: os direitos do art. 18 valem mesmo para quem retirou um consentimento.

### Visibilidade: um predicado, e 404

- Leitura só por `visibleMomentSql`; escrita, exclusão e restauração por `authoredMomentSql`. Os dois vivem em `models/authorization/moments.ts`, o único lugar que decide quem vê o quê.
- Na M1 só o autor lê. Sem acesso, a resposta é 404 e nenhum metadado (nem data, nem contagem).
- A exportação filtra pelos dois predicados, para concessões de leitura da M3 nunca trazerem momentos dos outros para "o que você escreveu".

### Datas no fuso de quem escreveu

Momentos guardam o instante em UTC e o fuso (`occurred_tz`). Dia, grupo e calendário são calculados no fuso, com `America/Sao_Paulo` de padrão e relógio de 24 h. Data inexistente (31/02) é recusada na borda, nunca "rolada" para março. Um fuso inválido vindo do aparelho cai para São Paulo.

### Busca por POST

A busca em português (`tsvector` com a configuração `pt_unaccent`: o `portuguese` do Postgres sem acentos) roda por Server Action. **Por quê:** o termo de busca nunca vai para a URL, o histórico do navegador, o `Referer` ou os logs. Entrada hostil (aspas, `&`, `:*`, emoji, só espaços) nunca dá 500; busca vazia devolve lista vazia.

### Música: snapshot, e capas pelo `next/image`

- Busca no iTunes (`country=BR`) com o Deezer de reserva, sempre pelo servidor, 30 pedidos por minuto por pessoa. O momento guarda só um snapshot (título, artista, álbum, capa, link); prévia de áudio, nunca.
- **Capas pelo `next/image`:** o navegador pede `/_next/image` ao Quintal, e o servidor busca na CDN (mzstatic, dzcdn). **Por quê:** a CDN nunca vê o IP de quem lê, e a CSP não precisa liberar host de imagem nenhum. Os hosts ficam em `images.remotePatterns`, sem query string. O protótipo do feed usa o mesmo caminho para Open Library e Wikimedia.

### CSP com nonce

O `proxy.ts` gera um nonce por requisição e aplica a CSP e os cabeçalhos estáticos em toda rota (menos `_next/static`, `_next/image` e o favicon):

- `script-src 'self' 'nonce-…' 'strict-dynamic'`: o Next põe o nonce nos próprios scripts, e as páginas já são dinâmicas porque o layout lê o cookie do tema. Em desenvolvimento entra `'unsafe-eval'` (React) e sai o `upgrade-insecure-requests`.
- `style-src 'self' 'unsafe-inline'`, **sem nonce**: o `motion` escreve `style` inline, e um nonce em `style-src` faria o navegador ignorar o `'unsafe-inline'`. O risco de estilo injetado é bem menor que o de script, e os scripts seguem travados.
- `img-src 'self' blob: data:`, `font-src 'self'` (`next/font` serve as fontes do próprio Quintal), `connect-src 'self'`, `frame-ancestors 'none'`, `base-uri 'none'`, `form-action 'self'`, `object-src 'none'`.
- `Referrer-Policy: no-referrer`, `X-Frame-Options: DENY`, `nosniff`, HSTS de 2 anos e `Permissions-Policy` sem geolocalização, câmera, microfone e `browsing-topics`.
- Conferida sem violações em dev e num build de produção: `/entrar`, `/diario` (com capa de música), `/diario/novo`, `/busca`, `/conta`, os Cômodos e `/prototipos/feed`.

### Exportação e exclusão

- Exportação em ZIP com Markdown (um arquivo por momento, front matter seguro contra `---` no texto) e JSON, com `Cache-Control: private, no-store`.
- **Exclusão com carência de 7 dias:** pedir encerra todas as sessões e manda um e-mail. Entrar de novo **não** cancela; só o botão "Cancelar exclusão". **Por quê:** um clique errado ou uma conta invadida não apagam um diário de anos na hora, e entrar por engano não desfaz um pedido consciente.
- Uma rotina diária (cron da Vercel, 03:00 em São Paulo, `Bearer CRON_SECRET`) apaga as contas vencidas e os momentos excluídos há mais de 30 dias. O `vercel.json` usa a chave `crons` (legada); migrar para Vercel Schedules fica para depois.

### Backup próprio

`pg_dump` diário, cifrado com `age` pela chave pública, no R2 privado com 14 dias de retenção, via GitHub Actions. A chave privada fica fora de qualquer servidor. Passo a passo em [`docs/runbooks/backup-e-restauracao.md`](../runbooks/backup-e-restauracao.md).

### Logs sem conteúdo

Os logs levam rota, status, duração e contagens. Nunca levam texto de momento, e-mail, token, termo de busca, cookie ou URL com query.

## Alternativas descartadas

- **Senha ou login social:** mais uma credencial para vazar, ou um terceiro sabendo quem usa um diário.
- **Busca por GET (`/busca?q=`):** o termo apareceria no histórico, no `Referer` e nos logs de acesso.
- **Liberar os hosts das capas na CSP:** mais simples, mas entregaria o IP de quem lê a cada CDN e alargaria a CSP a cada fonte nova.
- **Nonce também em `style-src`:** bloquearia os estilos inline do `motion`, ou exigiria `'unsafe-hashes'` e hashes frágeis.
- **Exclusão imediata:** irreversível diante de um clique errado ou de uma conta invadida.

## Consequências

- Todo código novo de leitura passa pelo predicado e precisa de um teste de quem **não** pode ver.
- Toda imagem nova de fora entra em `images.remotePatterns`, nunca na CSP.
- Um backup restaurado pode trazer de volta contas excluídas depois da data dele: refaça as exclusões vencidas antes de reabrir o app.
- O cadastro fechado da M1 vira convite na M3, em `models/access.ts`.

## Verificação da M1

| Verificação                                                                                            | Resultado                                                     |
| ------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------- |
| `npm test`, Prettier, ESLint e typecheck                                                               | Verdes em 07/12/2026 (72 suítes, 335 testes)                  |
| CSP no navegador (dev e build de produção)                                                             | Sem violações                                                 |
| Lighthouse, Acessibilidade ≥ 95: `/entrar`, `/diario`, `/diario/novo`, claro e escuro                  | 100 nas seis medições (07/12/2026, abaixo)                    |
| Deploy de preview: link chega, consentimentos, escrever, buscar, exportar, pedir e cancelar a exclusão | **Pendente** (depende das variáveis da Vercel e do Resend)    |
| Backup: job verde e treino de restauração                                                              | **Pendente** (depende do R2, das chaves `age` e dos segredos) |

### Notas do Lighthouse

Medidas em 07/12/2026 com o Lighthouse do Chrome DevTools (desktop, modo navegação), num `next build && next start` local, com uma sessão de teste em `@example.com` e um registro no diário.

| Página         | Acessibilidade (claro) | Acessibilidade (escuro) | Boas práticas |
| -------------- | ---------------------- | ----------------------- | ------------- |
| `/entrar`      | 100                    | 100                     | 100           |
| `/diario`      | 100                    | 100                     | 100           |
| `/diario/novo` | 100                    | 100                     | 100           |

- **SEO 60 é de propósito:** `robots: noindex, nofollow` em todas as páginas; um diário não entra em buscador.
- **Rótulo no nome (WCAG 2.5.3):** a primeira medição apontou, sem tirar nota, `label-content-name-mismatch` no link do perfil do menu e no avatar do cabeçalho, que tinham `aria-label` diferente do texto visível. Corrigido em `beb8b19`: os dois tomam o nome do próprio texto (no menu recolhido, o texto some só da vista). Depois disso, `/diario` não tem mais o aviso no desktop nem no celular.
