# ADR 0003: A plateia do beta (fase 1, o círculo)

- **Status:** aceito
- **Data:** 09/12/2026
- **Fonte:** plano [`2026-12-09-fase1-circulo.md`](../superpowers/plans/2026-12-09-fase1-circulo.md) (tabela "Decisões da pessoa dona") e seção Autorização da [spec](../superpowers/specs/2026-12-03-quintal-design.md)

## Contexto

Até a fase 1 só o autor lia um momento. O beta abre o Quintal para outras pessoas, e cada momento passa a escolher quem lê. A spec previa um modelo mais largo: plateias com "Círculo, exceto" e "Só com", Público aberto e círculo com convite aceito. A pessoa dona decidiu um beta menor, e três dessas decisões mudam a spec. Este ADR registra as três, o porquê de cada uma e o que volta depois.

## Decisões

### Um predicado só, com dois destinos

- Toda leitura de momento passa por `visibleMomentSql` (`models/authorization/moments.ts`): lê o autor; quem está no círculo **do autor**, quando o momento tem a concessão `circle`; e quem tem conta, quando tem a concessão `quintal`. Apagado ninguém lê.
- Uma concessão de círculo que aponta para o círculo de outra pessoa não abre nada: o predicado exige `circles.owner_id = moments.author_id`.
- `ownMomentSql` separa o que é só seu: diário, calendário, exportação e as estantes leem o predicado **e** a autoria. Ler alguém nunca traz os momentos dela para as suas páginas.
- `canSeePerson` decide se uma pessoa existe para quem olha: é você, você está no círculo dela ou lê pelo menos um momento dela. Senão, a página dela é o mesmo 404 de quem não existe.
- Escrita continua só do autor (`authoredMomentSql`). Concessão de leitura nunca dá escrita.
- A matriz `tests/integration/models/privacy-matrix.test.ts` confere, por tabela, cada pessoa do elenco em cada caminho de leitura. É o portão do beta: mudar uma célula exige nova confirmação da pessoa dona.

### D1: só três plateias, sem "exceto" e sem "só com"

- **Muda a spec:** as plateias são Só eu, Círculo e Público, numa lista pequena de ícones. "Círculo, exceto" e "Só com" não existem por enquanto.
- **Por quê:** a pessoa dona quer um seletor que não ocupe espaço nem peça decisão a cada momento. Sem deny e sem concessão por pessoa, o predicado tem dois destinos e a matriz cobre tudo o que abre um momento (YAGNI).
- **O que volta depois:** "exceto" (uma negação que vence o círculo) e "só com" (concessão por pessoa) entram com uma migração em `moment_grants` e linhas novas na matriz, quando a pessoa dona pedir.

### D2: Público é todo o Quintal, nunca a web aberta

- **Muda a spec:** Público quer dizer quem tem conta no Quintal. Nada abre sem login, nada vai para buscadores (o `noindex` continua em todas as páginas).
- **Por quê:** é um diário. Mesmo o que a pessoa divide com todos fica entre quem entrou por convite, e uma conta invadida ou um link vazado não viram leitura pública.
- **O que volta depois:** o link secreto (ler um momento sem conta, por um link que se revoga) continua fora desta fase.

### D3: a dona põe alguém no círculo pelo @, sem aceite

- **Muda a spec:** a spec dizia "entrar exige convite aceito". No beta, a pessoa adiciona direto, pelo nome de usuário com @, sem a outra aceitar. Ninguém é avisado de entrar nem de sair.
- **Por quê:** o círculo é de quem escreve: é a lista de quem lê você, não uma amizade. Continua assimétrico: quem você adiciona lê você, e isso não dá a você acesso a nada dela. Quem não quer ler pode sair (`leaveCircle`).
- **Consequências da regra (D4 e D5):** sair ou ser tirado corta tudo o que era do círculo, e os públicos continuam lidos. Quem entra depois lê os momentos "Círculo" antigos: a plateia vale para o círculo de hoje.

## Alternativas descartadas

- **Guardar a plateia como coluna do momento** (`audience text`): mais simples hoje, mas "exceto" e "só com" exigiriam outra modelagem depois. As linhas em `moment_grants` crescem com uma migração.
- **Congelar o círculo na hora de escrever** (só lê quem estava no círculo naquele momento): a pessoa dona preferiu o círculo de hoje (D5), que é o que a tela mostra.
- **Um predicado por página** (um para a busca, outro para o diário de alguém): dois lugares para errar. O diário, a busca, a página de alguém e as Novidades usam o mesmo trecho de SQL.

## Consequências

- Todo caminho novo de leitura entra na matriz como uma linha, com o caso de quem **não** pode ver.
- `Moment.author` traz só o nome e o @ de quem escreveu, para quem lê saber de quem é. Nunca o e-mail.
- A fase 4 usa `visibleMomentSql` com `ownMomentSql` nas estantes e `canSeePerson` no perfil.
- Previews com banco copiam a produção (obstáculo 36): antes de abrir o beta para mais gente, os previews precisam de dados que não sejam reais.
