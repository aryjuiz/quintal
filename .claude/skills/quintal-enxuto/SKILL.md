---
name: quintal-enxuto
description: Use ao executar planos do Quintal com subagentes (superpowers:subagent-driven-development) ou ao rodar testes neste repositório. Economiza tokens com testes de saída curta, prompts de implementador e revisor em arquivo, e uma tabela de modelos por tipo de tarefa.
---

# Quintal enxuto

Complementa `superpowers:subagent-driven-development`; não substitui o processo dela (ledger, briefs, revisão por tarefa, revisão final). Só corta o que gasta tokens sem trazer segurança.

## 1. Testes com saída curta

```bash
.claude/skills/quintal-enxuto/scripts/teste                       # suíte inteira
.claude/skills/quintal-enxuto/scripts/teste tests/unit/lib        # só esses caminhos
.claude/skills/quintal-enxuto/scripts/teste tests/integration/models/moment.test.ts
```

Pega a trava `/tmp/quintal-npm-test.lock` antes de tocar no banco e solta no fim, mesmo com erro (obstáculo 35). Não embrulhe a chamada com outro `until mkdir`: o script esperaria uma trava que o embrulho segura. Quem já segura a trava por fora exporta `QUINTAL_TRAVA_PEGA=1`. Depois faz o `nvm use`, sobe Postgres e Mailpit, sobe um `next dev` com o mesmo `PWNED_PASSWORDS_URL` do `npm test` se a porta 3000 estiver livre (e derruba no fim) e roda o Jest em série com `--silent`. Imprime só o resumo e o detalhe das falhas; o código de saída é o do Jest. Resolve o obstáculo 11 (`npm test -- <caminhos>` não filtra).

- Para iterar, use sempre este script com os caminhos da tarefa.
- Antes de cada commit, ainda rode a suíte inteira (pelo script) mais Prettier, ESLint e typecheck.
- Nunca rode arquivos de integração em paralelo: eles apagam o banco uns dos outros.

## 2. Despachos por caminho, não por texto

Os prompts ficam em `modelos/`. O despacho cola o modelo e troca só os campos `{{…}}`; tudo o mais vai por caminho de arquivo:

- `modelos/implementador.md`: brief, `context.md`, relatório e as Rulings da tarefa.
- `modelos/revisor.md`: brief, relatório, pacote de diff e as restrições que valem para a tarefa.
- `modelos/re-revisor.md`: os achados, o relatório e o diff do conserto.

Restrições globais e Rulings ficam em arquivo no workspace do plano (`global-constraints.md`, `progress.md`); o despacho cita as linhas que importam, não o plano inteiro.

## 3. Modelo por tipo de tarefa

| Trabalho | Modelo |
| --- | --- |
| Tarefa com o código pronto no plano, funções puras, docs | sonnet |
| Páginas e componentes seguindo uma tela de referência | sonnet |
| Revisor de diff pequeno ou mecânico; toda re-revisão | sonnet |
| `models/authorization/`, autenticação, sessão, exclusão de conta | opus |
| Revisor de autorização ou autenticação; revisão final do branch | opus |
| Rodadas 4 e 5 do loop de conserto | um nível acima do implementador |

## 4. Regras que poupam turnos

- Não agende avisos (`ScheduleWakeup`) enquanto um subagente roda: o fim dele chega sozinho.
- Capturas de tela: o implementador tira e olha; o controlador só lê o que o relatório diz. O revisor abre duas ou três, no máximo.
- Achados menores vão direto para o ledger (`Task N: minor (deferred)`), sem rodada extra. A revisão final faz a triagem.
- O controlador não lê código de produção; quem lê é o revisor. Exceção: o que a pessoa vai revisar com você (ex.: o predicado), e só o trecho.
- Relatórios dos subagentes: o arquivo tem o detalhe, a resposta tem no máximo 15 linhas.

## 5. Caveman só nos subagentes

O plugin Caveman (`caveman@caveman`) liga sozinho em toda sessão. Neste repositório, `.caveman/config.json` deixa `defaultMode: "off"`: a conversa com a pessoa continua em pt-BR normal. Os subagentes recebem o estilo pelos modelos (`modelos/*.md` pedem a resposta curta e a revisão em caveman); o arquivo de relatório continua em prosa, porque o revisor lê. Para ligar na conversa principal, a pessoa usa `/caveman`.
