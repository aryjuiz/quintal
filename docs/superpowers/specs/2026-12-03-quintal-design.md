# Design: Quintal — diário social intimista

> "Quintal" é o codinome do repositório; o nome do produto pode mudar depois.

> Aprovado em 03/12/2026. Baseado em 3 frentes de pesquisa (mercado, arquitetura e UX aconchegante), nos formulários respondidos e numa revisão de construtor (builder check). As fontes completas estão em `/Users/aryjuiz/Documents/Projects/reports/Rede social diário intimista.md`.

## Contexto

**Por que existe:** um lugar para guardar momentos (pensamentos, fotos, ideias, dicas de viagem, livros, filmes e músicas) e compartilhá-los **quando e com quem quiser**. É o oposto do Instagram: mais caderno do que vitrine.

Objetivos da fase 1:

1. Ser seu diário de uso diário.
2. Ser dividido com um círculo de até ~15 pessoas.
3. Ser um projeto full-stack de aprendizado (revisando cada etapa) e portfólio.

Escalar é um caminho possível, não uma meta agora.

**O que a pesquisa mostrou:**

- **Há uma lacuna:** ninguém junta diário privado por padrão, plateia escolhida a cada momento e cartões de gosto de várias categorias, na web e em português.
  - O Day One compartilha o diário inteiro.
  - O Locket compartilha com uma lista fixa de 20 amigos.
  - O Instagram (Close Friends, Notes) apaga tudo em 24 h.
- **Redes íntimas morreram por quatro motivos:**
  - os amigos não chegaram (Path, Cocoon);
  - a confiança quebrou (Path/FTC; o Twitter Circle mostrou posts privados a estranhos e foi encerrado em 2023);
  - o hype não virou hábito (Peach, Ello);
  - o custo de guardar fotos (Lapse).
- **Intimidade vem de saber quem lê:** a proximidade da plateia imaginada, e não o tamanho dela, prevê o quanto a pessoa se abre (Yao et al., 2024). 71% das pessoas já desistiram de postar algo (Das & Kramer), e quase metade do que não foi postado seria compartilhado com controle preciso de plateia (Sleeper, 2013).
- **WhatsApp:** 94% dos internautas brasileiros usam. Um link que abre sem cadastro é a porta de entrada.
- **Spotify:** desde fev/2026 a API aceita só 5 usuários por app e o dono precisa de Premium. Por isso a música entra por busca manual.
- **LGPD:** diário é dado sensível. Exige consentimento específico e destacado, e o app deve ser tratado como de alto risco.

## Visão e diferencial

> **"Seu diário de momentos e gostos — e cada página escolhe quem pode ler."**

1. **Plateia por momento.** Todo momento nasce "Só eu". No próprio composer você escolhe, com um toque:
   - Só eu;
   - Meu círculo;
   - Círculo, exceto…;
   - Só com… (pessoas escolhidas);
   - um link secreto, num link discreto. Comunidade não entra aqui: tem página própria.

   A leitura é assimétrica: ler alguém não dá a essa pessoa acesso a você (modelo Dreamwidth).

2. **Diário de gosto completo.** Filmes, séries, livros, músicas e viagens viram cartões com capa, nota em ½ estrela, status (vi/li/ouvi/quero, revi/reli) e o que você achou. O perfil tem abas e filtros por tipo.
3. **Comunidades de gosto fechadas.** Entrada por convite ou pedido aprovado. Só membros veem e filtram o que foi compartilhado ali.
4. **Contexto do momento.** Data e hora (inclusive retroativas), música (busca manual com capa) e lugar escolhido à mão, com a precisão que você definir.

**Por que isso se sustenta:** o arquivo pessoal vai se acumulando, o que cria custo de troca. Junto vem um pacto público: sem anúncios, sem venda de dados, exportação total e o diário nunca usado para treinar IA.

**Anti-metas:**

- feed algorítmico;
- pressão para postar (streaks, notificações insistentes);
- exposição a estranhos.

**Fora da fase 1:** perfis públicos, app nativo, criptografia ponta a ponta, IA e monetização.

## Decisões (formulários + pesquisa)

| Tema          | Decisão                                                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Modelo social | Cada um tem seu diário; leitura assimétrica                                                                                          |
| Plateia       | "Só eu" sempre como padrão; um único círculo (limite suave de ~15 com aviso, teto técnico de 25); "exceto" e "só com" a cada momento |
| Leitura       | Conta para quem é do círculo + link secreto opcional, com prazo e revogável, que abre sem conta (WhatsApp)                           |
| Música        | Busca manual com capa (iTunes/Deezer) ou link colado; Last.fm depois                                                                 |
| Comunidades   | Fechadas: convite ou pedido aprovado                                                                                                 |
| Interações    | Reação (só o autor vê) · resposta privada · comentário para a mesma plateia · "guardar no meu diário" · engajamento estilo TabCoins  |
| Ordem         | Básico → cartões de gosto → círculo → fotos e lugares → comunidades                                                                  |
| Visual        | Minimalista acolhedor; personalização leve depois (talvez premium)                                                                   |
| Construção    | Eu (Claude) escrevo o código; você revisa cada etapa e faz o merge                                                                   |
| Contas        | Só por convite, com cota (ex.: 3 por pessoa) que você controla                                                                       |
| Domínio       | `*.vercel.app` até a M2; domínio próprio e passkeys antes de convidar o círculo (M3)                                                 |

## Arquitetura

**Stack:**

- **App:** Next.js 16 (App Router) + TypeScript, com atualização mensal obrigatória (houve uma CVE crítica, a React2Shell, em dez/2025).
- **Banco:** Postgres no Docker Compose local, Neon em `aws-sa-east-1` em produção; acesso com `pg` + node-pg-migrate, sem ORM.
- **Login:** Better Auth, com link mágico. As passkeys entram junto com o domínio próprio, antes da M3, porque ficam presas ao domínio em que foram criadas.
- **Hospedagem:** Vercel, região `gru1` (Hobby enquanto o projeto for não comercial).
- **Fotos:** Cloudflare R2 privado + `sharp`.
- **E-mail:** Resend.
- **Testes e manutenção:** Jest (testes unitários e de integração com Postgres real), GitHub Actions e Renovate.
- **Integrações externas:**
  - TMDB (filmes e séries);
  - Open Library (livros);
  - iTunes/Deezer (música);
  - Photon/OSM (lugares) + MapLibre/OpenFreeMap (mapa);
  - Open-Meteo (clima, opcional).

Descartados: Supabase "tudo em um" (o plano grátis tem 500 MB, pausa após uma semana sem uso e não tem backup) e local-first com criptografia ponta a ponta desde o início (inviabiliza busca no servidor, compartilhamento simples e recuperação de conta; vira um "cofre" opcional na M7).

**O que reaproveitar do `/Users/aryjuiz/clone-tabnews`:**

- `infra/compose.yaml` e `.env.development`;
- o padrão `infra/database.js`, que deve evoluir para um `Pool` e **não registrar a senha no console** como o original faz hoje;
- a rota `api/v1/status` e o teste de integração `tests/integration/api/v1/status/get.test.js`;
- os scripts `services:*`.

**Estrutura de pastas:**

- `app/` — páginas e `app/api/v1/**`;
- `models/` — domínio; toda leitura recebe o `viewer`;
- `models/authorization` — o único lugar que decide "quem vê o quê";
- `infra/` — banco, migrações, e-mail, storage, erros;
- `tests/integration/`;
- `docs/adr/`.

**Modelo de dados (núcleo):**

- **`moments`:**
  - autor, `kind` (thought, idea, photo, film, series, book, music, travel) e `body`;
  - tempo: `occurred_at`/`tz`/`precision` (quando aconteceu) separado de `created_at` (quando foi escrito);
  - gosto: `taste_item_id`, `rating`, `taste_status`;
  - contexto: `place_id` + `place_precision`, `context_song` (jsonb), `mood` (opcional, só o autor vê);
  - `archived_at` (a "caixa"), `search_tsv` e `deleted_at`.
- **Catálogos compartilhados:** `taste_items` (provider + id externo, snapshot com `fetched_at`; o TMDB exige atualizar em até 6 meses) e `places`.
- **Mídia:** `moment_media`.
- **Círculo:** `circles` + `circle_members` + `circle_invites`. O modelo aceita vários círculos; a v1 mostra só um.
- **Quem vê:**
  - `moment_grants` com `effect` allow ou deny. Um allow aponta para exatamente um destino (pessoa, círculo ou comunidade); um deny aponta só para uma pessoa. O deny sempre vence, e é ele que faz o "Círculo, exceto…". Sem nenhum allow, o momento é "Só eu".
  - `share_links`: hash do token, prazo e revogação; recompartilhar gera um link novo.
- **Interações:**
  - `reactions` (só o autor vê quem reagiu);
  - `replies` (conversa privada entre autor e leitor);
  - `comments`, com **escopo de plateia**: um fio pessoal e um fio por comunidade, para um comentário do círculo nunca vazar para uma comunidade;
  - `saved_items`, com `from_moment_id` para creditar quem indicou.
- **Comunidades:** `communities`, `community_members` (papéis e status), `community_invites`, `reports`.
- **Contas e convites:** `users.role` (você é admin), `users.invited_by`, `users.invite_quota` e `invites` (hash do token, prazo, revogação). Convidar para o círculo alguém que ainda não tem conta gera os dois convites e gasta um da cota.
- **Preferências:** `user_prefs` (notificações, resumo, lembrete, tema) e `memory_mutes` ("não mostrar mais" por momento, pessoa ou período).
- **Confiança e LGPD:** `audit_events` (aparece para você como "histórico de compartilhamento"), `consents`, `export_jobs`, `deletion_requests`.

**Autorização — o coração do produto:**

- Um único predicado SQL de visibilidade: você é o dono, OU algum allow alcança você e nenhum deny alcança. Ele vale para todos os caminhos de leitura: linha do tempo, perfil, busca, calendário, comunidade, mídia, comentários e exportação. O link secreto tem um caminho separado (hash válido, não revogado, não expirado).
- **Privado inclui metadados:** quem não tem acesso não vê datas, contagens, buracos no calendário nem sinal de que algo existe. A resposta é 404, nunca 403.
- **"Ver como [pessoa]"** roda o mesmo predicado com essa pessoa como leitor, sem caminho especial.
- **Círculo:** entrar exige convite aceito; sair ou ser removido não avisa ninguém; contatos nunca são importados.
- **Cadastro fechado:** o link mágico só é enviado para quem já tem conta ou traz um convite válido, com rate limit, para ninguém esgotar a cota de e-mails.
- **Plateia editável depois de publicar**, inclusive em lote (por período ou por pessoa), com aviso sobre respostas já recebidas.
- **Ordem das listas:**
  - "Novidades do círculo" segue a **data de compartilhamento**, com fim explícito e sem rolagem infinita;
  - o diário próprio e a página-diário de cada pessoa seguem a **data do momento**.
- **Perfil:** um estranho recebe 404; no círculo, cada pessoa vê só o que lhe foi concedido; numa comunidade, o perfil mostra só o que foi compartilhado ali.
- **Mídia privada:** URL assinada de 5 a 15 min e `Cache-Control: private, no-store`.
- **Matriz de testes:**
  - perfis: dono, pessoa concedida, pessoa excluída, membro, ex-membro, membro de comunidade, ex-membro de comunidade, estranho, link válido, link revogado, link expirado;
  - cruzar cada perfil com cada caminho de leitura;
  - incluir testes negativos de escrita e checar que "Ver como" mostra exatamente o que a pessoa vê.

**Mídia e integrações:**

- **Fotos:**
  - upload direto ao R2 por URL pré-assinada;
  - HEIC convertido no navegador;
  - `sharp` aplica `rotate()`, remove EXIF/GPS, gera variantes e blurhash, rodando via `after()`;
  - um teste garante que nenhuma imagem servida tem GPS.
- **Lugar:** Photon atrás de um proxy no servidor, com debounce, cache e atribuição ao OSM. O Nominatim não pode ser usado para autocomplete. Nunca em tempo real; o mapa mostra só os seus momentos e as dicas de viagem compartilhadas, nunca onde os amigos estão.
- **Música:** proxy com cache para o iTunes, Deezer como reserva, ou link colado; sempre guardando só um snapshot. Prévias de áudio nunca são armazenadas.
- **Link secreto:** `noindex` e prévia neutra no WhatsApp ("Alguém dividiu um momento com você"), sem texto nem foto.

**LGPD e segurança, desde a M1:**

- consentimento de dado sensível, separado dos termos;
- idade mínima de 18 anos, confirmada por cada convidado junto com o consentimento;
- política de privacidade, com você como encarregado;
- exportação em ZIP e exclusão de conta com carência;
- logs sem o conteúdo dos momentos;
- CSP e rate limit;
- `pg_dump` diário criptografado para o R2, via GitHub Actions (o Neon Free só guarda 6 h de restore);
- plano de incidente com prazo de 3 dias úteis;
- mapa de fornecedores nos EUA.

Antes de cobrar qualquer coisa: Vercel Pro, licenças comerciais do TMDB e do Open-Meteo, e revisão jurídica.

## Experiência aconchegante

O princípio: saber exatamente quem vai ler, sem pressa e sem plateia de estranhos.

**Plateia sem medo**

- Selo de plateia em todo momento e no composer, com cor, ícone e texto.
- Antes de publicar para alguém, uma confirmação com rostos e nomes, sem timer (lembrete com rostos funciona sem atrito, segundo Wang, 2014).
- "Ver como [pessoa]": erros de configuração de privacidade foram universais num estudo (65 de 65 pessoas, Madejski).
- Ampliar a plateia pede confirmação, compartilhar tem "desfazer" e o histórico de compartilhamento mostra quem recebeu o quê. Como a vontade de manter algo compartilhado cai com o tempo (Ayalon & Toch), dá para fechar momentos antigos em lote.

**Sem pressão**

- Sem streaks: quebrar uma sequência desmotiva (Silverman & Barasch) e pular um dia não atrapalha o hábito (Lally). No lugar, um calendário só para navegar ("Voltar a um dia"), aberto por um ícone, sem contador e sem marca de dia vazio.
- Sem números no diário e no círculo; reações só o autor vê.
- "Novidades do círculo" cronológico e finito, terminando em "você está em dia" (Guess, 2023), mais a página-diário de cada pessoa, no estilo blog.
- Notificações desligadas por padrão. Há um resumo diário ou semanal opcional e aviso imediato só para respostas a você: agrupar ajuda, e zero absoluto aumenta o medo de ficar de fora (Fitz, 2019).
- Lembrete opcional ancorado na rotina ("depois do café"), em tom gentil, com uma pequena celebração ao salvar.
- Ritual opcional "Minha semana": no domingo, escolher de 3 a 5 momentos para o círculo, sem "postar para ver" (o ritual semanal do Locket faz mais de 25% dos usuários ativos postarem).

**Memória que respeita**

- "Neste dia" opcional, com prévia, filtros por pessoa e data, "não mostrar mais" e uma **caixa** para guardar sem apagar. Evita a "crueldade algorítmica" relatada por Eric Meyer e respeita o esquecimento intencional (Sas & Whittaker).
- Retrospectivas mensais e anuais privadas, com opção de mandar um cartão ao círculo.
- Sugestões opcionais: "três coisas boas" à noite e gratidão semanal (o efeito durou 6 meses em Seligman, 2005).
- Humor opcional: um toque e uma palavra, com consentimento destacado; só você vê.

**Visual e detalhes**

- Minimalista acolhedor: segurança, abundância e suavidade (Project Horseshoe); papel e Polaroid só como detalhe; serifada para ler; animações curtas e respeito a movimento reduzido.
- WCAG 2.2 AA: contraste 4,5:1, alvos de pelo menos 24 px (44 px de preferência) e foco visível. Modo claro como padrão e escuro seguindo o sistema.
- Um único composer com chips de contexto e atalhos em português (`/filme`, `/música`, `/lugar`), com o botão de captura na zona do polegar.
- Datas em pt-BR: relativas quando recentes ("há 2 h", "ontem"), absolutas quando antigas ("12 de março de 2025"), relógio de 24 h e valor exato em `<time>`.
- Estado vazio acolhedor: explica que tudo é privado, mostra um exemplo e leva direto a "Escrever meu primeiro momento".
- PWA: no Android (75–79% dos celulares no Brasil), receber pelo menu "compartilhar"; no iPhone, colar ou enviar arquivo, e push só depois de instalar na Tela de Início.
- Exportação em formatos abertos (Markdown, JSON e fotos), no espírito POSSE: o diário é seu.

## Ajustes de design depois da aprovação (03/12/2026)

Vieram da revisão das telas de exemplo (`design/mockups/index.html`) e valem sobre o que estiver diferente acima.

> A parte visual (modos, identidade e componentes) foi substituída em 04/12/2026 por `2026-12-04-caderno-com-margem-design.md`: claro ou escuro por escolha da pessoa, e Café e Vinho viram cores de cômodo.

- **Dois modos com nome:** Café (claro), para ler e escrever com calma, e Vinho (escuro), para filmes e conversas. A marca muda junto: no Café o Q é uma xícara vista de cima, com vapor; no Vinho o t é uma taça. Os textos também mudam de tom ("Puxa uma cadeira." / "Serve uma taça."; "O café pode esfriar." / "Saideira por hoje.").
- **Identidade:** marrom-café e creme de leite (`--brand`, `--brand-soft`), textura leve de papel e o anel de xícara como detalhe. Datas como margem de caderno, pequenas e discretas.
- **Perfil pessoal:** foto (iniciais e cor até as fotos chegarem), nome, título do diário, bio de até 160 caracteres, capa e "Agora" (ouvindo, lendo, viu por último), com plateia própria e "Ver como…".
- **"Seus dias" virou "Voltar a um dia":** saiu da tela inicial e do perfil; é um ícone de calendário que abre o mês para ir direto a um dia, sem rolar. Dias vazios não ganham nenhuma marca.
- **"Quem pode ler?" com três escolhas:** Só eu, Círculo ou Escolher (tocar nos rostos para pôr ou tirar alguém). Uma frase diz quem vai ler e há um único botão, "Guardar". Por baixo, continuam as concessões allow/deny.
- **Comunidade com página própria**, como no TabNews: você entra, lê e posta direto ali ("Postar aqui"), com ordem por Relevantes, Recentes ou Melhores notas. O post continua sendo um momento seu, com a concessão para aquela comunidade.
- **Música com capa do álbum**, como livros e filmes, no diário, no composer e no "Agora".
- **Quadro de referências de interface** (`design/referencias/`): prints de apps que inspiram (padrões, não a cara de um app), mandados junto a cada tela nova. Veio da revisão de um fluxo de criação de apps com IA; Mobbin e outras ferramentas pagas não são necessárias.
- **Métrica semanal própria, sem terceiros** (entra na M3): calculada direto no nosso banco, só com contagens e sem ler conteúdo — pessoas que escreveram na semana, leitores que chegaram por link ou convite e viraram autores, e retenção semanal do círculo. Nada de PostHog ou outro rastreador no navegador; é o que responde ao critério de seguir ou parar da M3.

## Engajamento estilo TabCoins (confirmado)

- **Onde vale:** só dentro de cada comunidade. Diário e círculo continuam sem números, e não existe ranking global.
- **O que rende pontos:**
  - alguém guardou sua dica no próprio diário (+2, o sinal mais forte);
  - voto +1/−1 de outros membros, como no TabNews: um voto por pessoa por post, nunca no próprio post.

  Os pesos são um ponto de partida, a calibrar com uso real.

- **Para que servem:**
  - ordenar a aba "Relevantes", com decaimento no tempo para o que é novo também aparecer (a aba padrão continua cronológica);
  - selos por categoria, como "boas dicas de livro", quando suas dicas de um tipo somam pontos naquela comunidade.
- **O que ninguém vê:** saldo em número, contagem de votos e quem votou. Só o autor vê, para si, quantas pessoas guardaram a dica.
- **Proteção:** só membros aprovados votam, e a moderação vê quando alguém concentra votos negativos em outra pessoa.

## Milestones

Tamanho relativo (P, M, G) do trabalho de código e de revisão. Cada milestone termina publicado, testado, com um ADR e uma demo.

| #                     | Entrega                                                                                                                                                                                                                                                                                                                                                                                                                     | Pronto quando                                                                                 | Tamanho |
| --------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------- | ------- |
| M0 Fundação           | Repo, Next 16 + TS, Docker Postgres, migrations, Jest, CI, deploy (Vercel + Neon), `/api/v1/status`, 3 telas de exemplo do visual + tokens de design                                                                                                                                                                                                                                                                        | CI verde e preview no ar                                                                      | P       |
| M1 Meu diário         | Login por link mágico (só você), consentimento LGPD, composer com atalhos, pensamentos e ideias, data retroativa, linha do tempo, "Voltar a um dia", perfil (nome, título do diário, bio), modos Café e Vinho, busca em português, música do momento, estado vazio, exportar e excluir conta                                                                                                                                | 1 semana de uso real                                                                          | M       |
| M2 Cartões de gosto   | TMDB, Open Library e iTunes; nota, status (inclusive revi/reli), lista "quero", abas e filtros no perfil                                                                                                                                                                                                                                                                                                                    | 2 semanas registrando o que vê, lê e ouve                                                     | M       |
| M3 Círculo            | Domínio próprio, passkeys e convites com cota; seletor de plateia com "exceto" e "só com"; confirmação com rostos; "Ver como"; novidades finitas e página-diário; link secreto com prévia neutra; reações, respostas, comentários com escopo e "guardar"; histórico e recolhimento em lote; resumo opcional; métrica semanal própria (escritores ativos, leitores que viraram autores, retenção); matriz de testes completa | 3–5 pessoas usando por 2–4 semanas, zero vazamentos, retenção semanal lida na métrica própria | G       |
| M4 Fotos e lugares    | R2 sem GPS, lugares com precisão, dicas de viagem, mapa só seu, clima                                                                                                                                                                                                                                                                                                                                                       | Uma viagem compartilhada; teste de EXIF passa                                                 | M       |
| M5 Memórias e rituais | "Neste dia" com controles e caixa, retrospectivas mensal e anual, "Minha semana", sugestões e lembrete opcionais, humor opcional, PWA com share target e push opt-in                                                                                                                                                                                                                                                        | Primeiro "Neste dia" chega                                                                    | M       |
| M6 Comunidades        | Criar e convidar, papéis, feed com filtros e busca, perfil com escopo, TabCoins (guardadas, votos, "Relevantes" e selos), denúncia e moderação                                                                                                                                                                                                                                                                              | 1 mês de uma comunidade moderada                                                              | G       |
| M7 Crescer            | Personalização leve (cor, capa, título e par tipográfico, talvez premium), listas privadas compartilháveis ("para ver com a Ana"), planos em reais, importar Letterboxd/Goodreads, Last.fm, cofre ponta a ponta, livro impresso, demo com dados fictícios para o portfólio                                                                                                                                                  | Quando houver uso real                                                                        | —       |

Com o código comigo, o ritmo passa a depender da sua revisão e das janelas de uso real de cada marco. Na prática, M0 a M3 (o círculo usando) cabem em cerca de 2 a 3 meses, quase tudo esperando uso real.

**Custos estimados:**

- ~10 pessoas: ~US$ 0, mais o domínio (~R$ 40 por ano no registro.br) a partir da M3;
- ~1.000: US$ 20–50 por mês;
- ~100.000: US$ 600–1.500+ por mês.

Caminho de crescimento: monólito → fila → réplica de leitura → Photon próprio → app nativo só se for preciso.

## Como vamos trabalhar

- Eu escrevo o código; você revisa, pergunta e decide. O merge é sempre seu.
- Um branch por milestone e um PR pequeno por etapa, com testes escritos antes do código e uma explicação curta do porquê de cada decisão.
- A autorização tem revisão dedicada: antes de você aprovar, explico o predicado de visibilidade e mostro o teste que prova cada regra da matriz.
- Você cuida do que é seu: contas nos serviços (Vercel, Neon, Cloudflare, Resend), segredos e a compra do domínio. Eu guio cada passo e nunca peço senha ou chave no chat.

## Logo após a aprovação

1. Criar `research_notes/Rede social diário intimista/` e `reports/` em `/Users/aryjuiz/Documents/Projects`.
2. Salvar as 3 notas de pesquisa (mercado, arquitetura e UX): um script copia os textos completos das notificações dos agentes, que estão no histórico desta sessão, direto para os arquivos. Depois, um agente redator gera `reports/Rede social diário intimista.md` (fontes + formulário completo de ideias), e eu envio o relatório.
3. Criar `/Users/aryjuiz/Documents/Projects/quintal`, rodar `git init`, salvar este design em `docs/superpowers/specs/2026-12-03-quintal-design.md` e fazer o primeiro commit. O repositório no GitHub fica para quando você quiser publicar; pergunto antes de criar. Sua pasta pessoal (`/Users/aryjuiz`) é um repositório git sem nenhum commit; o projeto novo terá repositório próprio, e eu não mexo no da pasta pessoal.
4. Escrever o plano de implementação de M0 e M1 em tarefas prontas para execução: arquivos, código, comandos e testes primeiro.
5. Montar as 3 telas de exemplo do visual e mostrar no navegador.

## Verificação

- `npm run dev` e `npm test`, local e no CI.
- Smoke test do deploy: `/api/v1/status` responde no preview.
- Matriz de permissões a cada PR, incluindo pessoa excluída, 404 sem vazar metadados e "Ver como" igual à visão real.
- Testes de EXIF/GPS e de link revogado ou expirado.
- Lighthouse de acessibilidade ≥ 95.
- Teste manual no WhatsApp: a prévia do link não mostra conteúdo.

## Em aberto

Nada bloqueia o começo. Antes da M3: escolher o nome do produto e comprar o domínio.
