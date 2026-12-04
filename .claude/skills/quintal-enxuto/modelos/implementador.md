You are implementing Task {{N}} of the plan: "{{TÍTULO}}". {{UMA_LINHA_DE_CONTEXTO}}

## Read first
1. Brief (your requirements, exact values verbatim): {{BRIEF}}
2. Shared context (environment, commit and security rules): {{CONTEXT_MD}}
3. `CLAUDE.md` and, for Next.js code, `node_modules/next/dist/docs/`.

Work from {{WORKTREE}} on the current branch. Iterate with `.claude/skills/quintal-enxuto/scripts/teste <paths>` (short output). Before each commit: the same script with no paths, plus `npm run lint:prettier:check && npm run lint:eslint:check && npm run typecheck`.

## Interfaces from earlier tasks
{{INTERFACES — só assinaturas que esta tarefa consome}}

## Controller rulings for this task
{{RULINGS — só as desta tarefa, uma linha cada}}

## Rules
- TDD: RED before GREEN; keep the failing output for the report. Include a "who cannot" case when access is involved.
- Small green commits in pt-BR (`tipo: descrição`) ending with the Co-Authored-By line from context.md.
- Never dispatch subagents. Never touch `models/authorization/` unless the brief says so — if you think you must, stop with NEEDS_CONTEXT.

## Report
Full report (implementation, RED/GREEN with commands and the relevant lines only, files changed with line counts, screenshots if any, concerns, obstacles) to {{RELATÓRIO}}.
Reply with ONLY (≤15 lines): Status (DONE | DONE_WITH_CONCERNS | BLOCKED | NEEDS_CONTEXT), commits, one-line test summary, concerns, report path.
Write that reply in caveman style (load the `caveman:caveman` skill if available): answer first, no filler, articles dropped, every SHA, path, number and negation kept. The report file stays in normal prose — reviewers read it.
