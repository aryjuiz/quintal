# Roteiro do beta

> **Para agentes:** este é um roteiro de fases, não um plano de tarefas. Cada fase ganha o próprio plano (`superpowers:writing-plans`) antes de começar e é executada com `superpowers:subagent-driven-development`. Leia este arquivo, a spec e o `CLAUDE.md` antes do plano da fase.

**Objetivo:** abrir o Quintal para 3 a 5 pessoas próximas, só com convite, por 2 a 4 semanas, sem nenhum vazamento de privacidade.

**Spec:** `docs/superpowers/specs/2026-12-03-quintal-design.md`. Este roteiro muda duas coisas da spec, decididas pela pessoa dona em 09/12/2026: a música toca inteira dentro do site (fase 5) e entram no beta a personalização (M7) e as comunidades (M6). As duas mudanças precisam de ADR.

## Onde estamos (09/12/2026)

Em produção (`quintal-xi.vercel.app`, `gru1`), com a suíte verde (98 arquivos de teste) e deploys prontos:

| Área     | O que funciona                                                                                                            | Como foi conferido                                            |
| -------- | ------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------- |
| Entrar   | Link por e-mail, passkey e senha (mínimo de 10, recusa vazadas, limite, "esqueci"); sessão de 30 dias renovada a cada uso | Testes; link e passkey testados pela pessoa no preview        |
| Começo   | Boas-vindas, consentimento LGPD, termos e privacidade                                                                     | Testes                                                        |
| Diário   | Escrever pensamentos e ideias, data retroativa, editar e apagar, linha do tempo, busca em português                       | Testes; uso real da pessoa                                    |
| Gostos   | Música (iTunes/Deezer), livro (Open Library) e filme ou série (TMDB) no momento, com nota e status                        | Testes. A busca de filmes em produção espera o `TMDB_API_KEY` |
| Cômodos  | Discoteca, Biblioteca e Locadora com os seus registros                                                                    | Testes e capturas; Varal só em protótipo                      |
| Conta    | Perfil (nome, título, bio), exportar e excluir conta, passkeys e senha                                                    | Testes                                                        |
| Operação | Backup diário criptografado no R2, banco por PR no Neon                                                                   | Primeiro backup conferido; restauração ainda não treinada     |

Em revisão: convites por link (PR #16), só o admin convida.

**O que não existe:** ninguém vê o registro de outra pessoa (`models/authorization/moments.ts` só libera o autor), não há foto, lugar, conversa, aviso, comunidade nem domínio próprio. Nenhuma tela passou por um teste manual de ponta a ponta em produção.

## Decisões da pessoa dona (09/12/2026)

- Só com convite. Quem recebe cria a conta com e-mail e senha.
- O básico de rede social no jeito do Quintal: linha do tempo do círculo, respostas e conversa, reações (só o autor vê) e "guardar", avisos e @menções. Sem números públicos e sem feed por algoritmo.
- TabCoins como na spec: só dentro das comunidades, sem saldo à vista.
- Fotos no momento, foto de perfil e capa editáveis, e lugar no momento.
- Tocar no disco toca a música inteira.
- Perfil com "Agora" integrado ao desenho, diário personalizável e estantes temáticas com luz (abajur na Biblioteca, RGB na Locadora, luz e som na Discoteca) e controle de luminosidade.
- Comunidades e instalar no celular (PWA) entram no beta.
- Beta com 3 a 5 pessoas.

## Fases

A ordem segue a dependência. A fase 1 destrava a 2 e a 6. As fases 3, 4 e 5 mexem em arquivos diferentes da 1 e podem correr em paralelo a ela, cada uma no seu worktree.

### Fase 0: preparação (pessoa dona, com guia) · P

- Comprar o domínio, apontar na Vercel e verificar no Resend. Sem isso, nenhum convidado recebe e-mail ("esqueci a senha", link de acesso).
- Recriar as passkeys no domínio novo e trocar o `BETTER_AUTH_URL`.
- Cadastrar o `TMDB_API_KEY` e criar as chaves que as fases pedirem (YouTube Data API na fase 5; bucket e token R2 só para fotos na fase 3).
- Trocar a senha do `neondb_owner`, que apareceu em conversa, e atualizar a Vercel e o segredo do backup.
- Fazer os previews do Neon pararem de copiar dados reais antes de chegarem os convidados (obstáculo 36).
- Atualizar a `/privacidade` com todos os fornecedores: Vercel, Neon, Cloudflare, Resend, iTunes, Deezer, Open Library, TMDB, YouTube e o mapa.
- Fazer o primeiro treino de restauração do backup.

### Fase 1: círculo · G

O coração social (M3). Arquivos: `models/authorization/**`, migrações novas, composer, perfil.

- `circles`, `circle_members`, `moment_grants` (allow e deny, o deny sempre vence), como na spec.
- O predicado único de visibilidade em `visibleMomentSql`, valendo para todo caminho de leitura: diário, perfil, busca, Cômodos, export.
- "Quem pode ler?" no composer: Só eu, Círculo, Escolher; selo de plateia em todo momento; confirmação ao ampliar.
- Novidades do círculo (pela data de compartilhamento, com "Você está em dia") e página-diário de cada pessoa.
- Perfil: estranho recebe 404; "Ver como…".
- Convites para membros ligados (`INVITE_RULES.membersCanInvite`), com cota.
- A matriz de testes de privacidade da spec, cruzando cada perfil com cada caminho de leitura. É o portão do beta.
- Métrica semanal própria, só com contagens.
- Link secreto: fica para depois do beta, salvo pedido.

### Fase 2: conversa e avisos · M (depende da 1)

- Respostas privadas (autor e leitor) e comentários para a mesma plateia, em fio, com escopo.
- Reações que só o autor vê e "guardar no meu diário", creditando quem indicou.
- Página de avisos com fim (respostas, reações, menções) e @menção a alguém do círculo.

### Fase 3: fotos e lugar · G (paralela à 1)

- Fotos (M4): upload direto ao R2 privado por URL pré-assinada, HEIC no navegador, `sharp` com `rotate()`, sem EXIF e GPS, variantes e blurhash, URL assinada curta. Um teste garante que nenhuma imagem servida tem GPS.
- Foto no momento, foto de perfil e capa. O Varal sai do protótipo com as fotos de verdade.
- Lugar no momento: Photon por proxy, com precisão escolhida (cidade, bairro, ponto) e nunca em tempo real.
- Export e exclusão de conta com as fotos.

### Fase 4: perfil e estantes vivas · M (paralela à 1)

- Perfil redesenhado: capa e foto editáveis, "Agora" (ouvindo, lendo, vi por último) dentro do desenho do perfil, não numa caixa à parte.
- Diário personalizável (M7 leve): cor, capa, título e par tipográfico dentro dos tokens, sem quebrar o contraste AA.
- Estantes temáticas: abajur e luz quente ou baixa na Biblioteca, RGB e neon na Locadora, luz e som na Discoteca, objetos entre os itens e um controle de luminosidade. Som desligado por padrão, tudo parado sob movimento reduzido.
- Precisa de proposta visual aprovada pela pessoa (capturas em formulário) antes do código.

### Fase 5: música inteira · M (paralela à 1)

- Só os players oficiais tocam a música inteira. O YouTube é o único que toca inteira para todo mundo, sem conta. Spotify e Deezer tocam inteira só para quem assina.
- Proposta: ao guardar a música, buscar o vídeo oficial no YouTube (Data API, chave da pessoa, cota de 10 mil unidades por dia, uma busca custa 100), guardar o id no item e tocar pelo player `youtube-nocookie` ao tocar no disco. Colar um link do Spotify, Deezer ou YouTube também vale.
- Limite dos termos do YouTube: o player precisa ficar visível, com pelo menos 200 × 200 px, e não pode separar o áudio do vídeo. O desenho da Discoteca precisa mostrar o player, por exemplo dentro da capa do disco. A prévia de 30 s do iTunes continua no visual do Quintal.
- Avisar na `/privacidade` que o YouTube vê quem toca. ADR da mudança na spec.

### Fase 6: comunidades e TabCoins · G (depende da 1)

- M6 inteira: criar e convidar, pedido aprovado, papéis, página própria com "Postar aqui", Recentes, Relevantes e Melhores notas, perfil com escopo, denúncia e moderação.
- TabCoins como na spec, sem saldo à vista.
- Estende a matriz de privacidade aos perfis de comunidade.

### Fase 7: instalar no celular · P

- PWA: manifesto, ícones, instalar na tela inicial e receber compartilhamento de foto ou link de música de outro app direto num momento.

### Fase 8: portão do beta · M

- Teste manual de ponta a ponta em produção, por um agente com `playwright-cli`, em 390 e 1280: convite, cadastro, escrever, plateia, conversa, foto, música, comunidade.
- Matriz de privacidade verde; auditoria de acessibilidade; páginas de erro; alertas de falha (Vercel) e do backup.
- Backlog conhecido antes de convidar: título do livro e do filme na busca, cache comum de buscas (risco aceito, rever), títulos de /conta em caixa alta.
- Convidar 3 a 5 pessoas. Critério de sucesso da M3: 2 a 4 semanas de uso, zero vazamentos, retenção lida na métrica própria.

## Depois do beta

Link secreto, "Neste dia", "Minha semana", retrospectivas, mapa só seu e dicas de viagem, clima, listas "para ver com…", importar Letterboxd e Goodreads, push.

## Riscos

- **Privacidade:** o beta multiplica os caminhos de leitura. Nenhuma fase entra sem a matriz de testes atualizada.
- **Tamanho:** três fases G. Com sessões em paralelo, o banco de dev e a porta 3000 são divididos (obstáculo 35).
- **Termos de terceiros:** YouTube, TMDB e OSM têm regras de exibição; cada fase confere as suas antes do código.
- **Custo:** fotos e cota do YouTube são as primeiras despesas que crescem com uso; Neon Free tem 10 branches e 1 GB.
