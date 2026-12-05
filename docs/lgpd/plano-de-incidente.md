# Plano de resposta a incidentes

Para qualquer suspeita de que dados do Quintal foram acessados, alterados, perdidos ou expostos sem autorização. Base: LGPD, art. 48, e Regulamento de Comunicação de Incidente de Segurança (Resolução CD/ANPD nº 15/2024).

## Quem faz o quê

O Quintal é mantido por uma pessoa só, que é ao mesmo tempo controladora e encarregada (o contato está em `PRIVACY_CONTACT_EMAIL` e na página `/privacidade`). Ela faz todos os passos abaixo. Agentes de código podem ajudar a investigar e corrigir, mas não comunicam a ANPD nem as pessoas afetadas, e não apagam dados ou registros sem a confirmação dela.

## Como um incidente chega

- Alerta de erro ou comportamento estranho nos logs da Vercel ou do Neon.
- Job de backup vermelho, ou backup que não abre.
- Aviso de um fornecedor (Vercel, Neon, Resend, Cloudflare, GitHub).
- Segredo exposto: em commit, log, captura de tela ou alerta de varredura de segredos do GitHub.
- Relato de uma pessoa usuária ("vi algo que não era meu", "recebi um link que não pedi").

**O relógio começa quando você fica sabendo** que o incidente envolve dados pessoais. Anote data e hora desse momento.

## 1. Conter (primeiras horas)

Escolha o que se aplica, do mais rápido para o mais lento:

| Situação                               | Ação                                                                                                                                         |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Sessões possivelmente roubadas         | `DELETE FROM sessions;` no Neon: todo mundo precisa entrar de novo.                                                                          |
| `BETTER_AUTH_SECRET` exposto           | Gere outro (`openssl rand -base64 32`), troque na Vercel e faça um novo deploy. Invalida todas as sessões.                                   |
| Senha do banco exposta                 | Troque a senha do papel no Neon, atualize `DATABASE_URL` e `DATABASE_URL_UNPOOLED` na Vercel e no GitHub e faça um novo deploy.              |
| Chave do Resend, R2 ou `CRON_SECRET`   | Revogue no painel do fornecedor, gere outra e troque onde ela é usada.                                                                       |
| Chave privada `age` exposta            | Gere chaves novas (runbook de backup), troque `BACKUP_AGE_RECIPIENT` e apague do R2 os backups feitos com a chave antiga.                    |
| Falha no código (vazamento de leitura) | Tire do ar a rota afetada (ou volte o deploy anterior na Vercel), corrija com um teste que reproduz o vazamento e só então publique de novo. |
| Ataque em andamento                    | Ative o modo de ataque da Vercel ou pause o projeto.                                                                                         |

Preserve as evidências antes de corrigir: exporte os logs relevantes e anote o que viu. Nunca copie conteúdo de momento para as anotações.

## 2. Avaliar o risco (até o fim do primeiro dia útil)

Responda por escrito:

1. Que dados foram envolvidos? E-mail, nome, texto dos momentos (que podem ser dados sensíveis), consentimentos, dados de sessão.
2. Quantas pessoas, e quais?
3. Os dados ficaram legíveis? Um backup cifrado com `age` cuja chave não vazou não expõe nada.
4. Qual o dano possível? Exposição de intimidade, discriminação, golpe por e-mail.

**Há risco ou dano relevante** quando o incidente pode afetar significativamente os interesses e direitos das pessoas e envolve, por exemplo, dados sensíveis ou dados em larga escala. No Quintal, **qualquer acesso indevido ao texto de momentos de outra pessoa conta como risco relevante**, porque um diário guarda dados sensíveis.

Se não houver risco relevante, siga para o passo 4 e registre o porquê.

## 3. Comunicar (em até 3 dias úteis)

Quando há risco relevante, comunique **à ANPD e às pessoas afetadas em até 3 dias úteis** a partir do momento em que ficou sabendo. Se faltar alguma informação, comunique no prazo com o que tiver e complemente depois (a resolução dá mais 20 dias úteis para isso).

- **ANPD:** pelo formulário de comunicação de incidente de segurança no site da ANPD (gov.br/anpd).
- **Pessoas afetadas:** por e-mail, um a um, em linguagem simples. Nunca em lista com os endereços visíveis.

A comunicação diz: o que aconteceu e quando; que dados foram envolvidos; quantas pessoas; os riscos; o que já foi feito e o que a pessoa pode fazer; e o contato do encarregado.

### Modelo: e-mail para as pessoas afetadas

> **Assunto:** Um problema de segurança no Quintal envolveu seus dados
>
> Oi, [nome].
>
> No dia [data], descobrimos que [o que aconteceu, em uma frase]. Isso envolveu [que dados: por exemplo, o texto de N momentos que você tinha deixado só para você].
>
> O que já fizemos: [contenção: por exemplo, encerramos todas as sessões e corrigimos a falha].
>
> O que você pode fazer: [por exemplo, entrar de novo pelo link mágico; conferir em /conta; exportar ou excluir seus dados].
>
> Comunicamos o caso à Autoridade Nacional de Proteção de Dados (ANPD). Se tiver qualquer dúvida, responda este e-mail ou escreva para [e-mail do encarregado].
>
> Sentimos muito. Um diário só funciona se for um lugar seguro, e vamos contar aqui o que mudou para isso não se repetir.

### Modelo: resumo para o formulário da ANPD

> **Agente de tratamento:** Quintal (pessoa física, projeto pessoal sem fins comerciais). Encarregado: [nome], [e-mail].
> **Ciência do incidente:** [data e hora].
> **Descrição:** [o que aconteceu, como foi descoberto, causa provável].
> **Dados envolvidos:** [categorias; se há dados sensíveis].
> **Titulares afetados:** [número; maiores de 18 anos].
> **Riscos:** [consequências possíveis].
> **Medidas:** [contenção já feita e medidas para evitar repetição].
> **Comunicação aos titulares:** [feita em data, por e-mail / motivo de não ter sido feita].

## 4. Registrar e aprender

Todo incidente entra no registro abaixo, **mesmo sem risco relevante** e mesmo sem comunicação. O registro é guardado por pelo menos 5 anos.

Depois:

- Um teste que reproduz a falha entra no repositório.
- O obstáculo vai para o `CLAUDE.md`, se servir para outras sessões.
- Revise este plano se algum passo não funcionou.

## Registro de incidentes

| Ciência (data e hora) | O que aconteceu | Dados e pessoas | Risco relevante? | ANPD e titulares | Medidas |
| --------------------- | --------------- | --------------- | ---------------- | ---------------- | ------- |
