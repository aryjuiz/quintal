# Registro das operações de tratamento

Registro exigido pelo art. 37 da LGPD, na versão da M1 (só a pessoa dona do projeto tem conta). Atualize a cada milestone que trouxer dado novo (círculo e convites na M3, fotos e lugares na M4).

- **Controlador e encarregado:** a pessoa dona do Quintal, projeto pessoal e sem fins comerciais. Contato em `PRIVACY_CONTACT_EMAIL` e em `/privacidade`.
- **Titulares:** pessoas com conta, todas maiores de 18 anos (confirmado no consentimento `age_18`).
- **Operadores:** veja [`fornecedores.md`](fornecedores.md).

## Categorias de dados, finalidade e base legal

| Dado                                                                                 | Onde (tabela)                            | Finalidade                                               | Base legal                                                                                                                                                                         |
| ------------------------------------------------------------------------------------ | ---------------------------------------- | -------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| E-mail                                                                               | `users`, `verifications` (link pendente) | Enviar o link de entrada e avisos da conta               | Execução do serviço pedido pela pessoa (art. 7º, V)                                                                                                                                |
| Nome, título do diário e bio                                                         | `users`                                  | Mostrar o perfil                                         | Execução do serviço (art. 7º, V)                                                                                                                                                   |
| **Texto dos momentos**, data, fuso e música escolhida                                | `moments`                                | O diário em si                                           | **Dado que pode ser sensível** (saúde, crença, vida sexual...): consentimento específico e destacado `sensitive_data` (art. 11, I). Para o resto, execução do serviço (art. 7º, V) |
| Consentimentos dados e retirados, com versão e data                                  | `consents`                               | Provar o consentimento                                   | Cumprimento de obrigação legal (art. 7º, II; art. 8º, § 2º)                                                                                                                        |
| Histórico da conta (exportou, pediu ou cancelou exclusão), sem conteúdo dos momentos | `audit_events`                           | Transparência para a pessoa e segurança                  | Legítimo interesse (art. 7º, IX) e exercício regular de direitos (art. 7º, VI)                                                                                                     |
| IP e navegador da sessão                                                             | `sessions`                               | Manter a pessoa conectada e reconhecer sessões estranhas | Legítimo interesse (art. 7º, IX)                                                                                                                                                   |
| IP (limite de pedidos de link) e id da pessoa (limite da busca de música)            | `auth_rate_limits`, `app_rate_limits`    | Conter abuso e proteger a cota de e-mails                | Legítimo interesse (art. 7º, IX)                                                                                                                                                   |
| Pedido de exclusão                                                                   | `deletion_requests`                      | Cumprir o pedido de exclusão com carência                | Exercício de direito do titular (art. 18, VI)                                                                                                                                      |
| Logs técnicos (rota, status, duração, contagens)                                     | Vercel                                   | Operar e corrigir o app                                  | Legítimo interesse (art. 7º, IX). **Nunca** levam texto de momento, e-mail, token, termo de busca, cookie ou URL com query                                                         |

Os três consentimentos (`age_18`, `terms`, `sensitive_data`, versão `2026-12`) são pedidos separados nas boas-vindas. Sem eles, o diário não abre.

Nada é usado para publicidade, perfilamento ou venda. Não há rastreador de terceiros no navegador.

## Retenção

| O quê                         | Quanto tempo                                                                                                     |
| ----------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Conta e tudo o que ela guarda | Enquanto a conta existir                                                                                         |
| Conta com pedido de exclusão  | **7 dias** de carência; a rotina diária apaga a conta e tudo em cascata                                          |
| Momento excluído              | Some da interface na hora; **30 dias** depois, a rotina diária apaga de vez                                      |
| Backups                       | **14 dias** (regra de ciclo de vida do R2); cifrados com `age`                                                   |
| Sessão                        | 30 dias, renovada a cada 24 h de uso; apagada ao sair ou ao pedir exclusão                                       |
| Link de entrada               | 15 minutos, uso único                                                                                            |
| Limites de pedidos            | Os de link por IP são podados depois da janela de um minuto; os da busca de música (por pessoa) saem com a conta |

Depois da exclusão, a conta ainda pode existir nos backups por até 14 dias. Se um backup for restaurado nesse período, as exclusões vencidas desde a data dele precisam ser refeitas antes de reabrir o app.

## Direitos do titular (art. 18) e como são atendidos

| Direito                           | Como                                                                                                                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Confirmação e acesso              | O próprio diário; exportação em `/conta`                                                                                                                                                         |
| Correção                          | Editar momentos e perfil no app                                                                                                                                                                  |
| Portabilidade                     | Exportação em ZIP com Markdown e JSON (`/conta`)                                                                                                                                                 |
| Eliminação                        | "Excluir minha conta" em `/conta`, com 7 dias para desistir                                                                                                                                      |
| Informação sobre compartilhamento | `/privacidade` e [`fornecedores.md`](fornecedores.md)                                                                                                                                            |
| Revogação do consentimento        | Pedido ao encarregado, que registra a retirada (`revokeConsent`). Sem os três consentimentos o diário não abre; a pessoa pode exportar e excluir a conta. Ainda não há botão para retirar no app |
| Qualquer outro pedido             | E-mail do encarregado, com resposta em até 15 dias                                                                                                                                               |

## Segurança (art. 46)

CSP com nonce e cabeçalhos de segurança; login só por link mágico de uso único; cadastro fechado; limites de pedidos; um único predicado de visibilidade, com resposta 404 para o que a pessoa não pode ver; logs sem conteúdo; backup cifrado. Incidentes seguem o [plano de incidente](plano-de-incidente.md).
