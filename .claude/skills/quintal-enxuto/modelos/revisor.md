Review Task {{N}} ("{{TÍTULO}}"): first spec compliance, then quality. Task-scoped gate, not a merge review.

- Brief: {{BRIEF}}
- Implementer's report (unverified claims): {{RELATÓRIO}}
- Diff package (commits, stat, full diff with context): {{DIFF}} — base {{BASE}}, head {{HEAD}}
- Binding constraints: {{RESTRIÇÕES — linhas literais do plano/spec e as Rulings desta tarefa}}
- Look hardest at: {{RISCOS — 3 a 6 itens concretos}}

Rules: read the diff file once; read other code only for a named risk, and say what you checked. Read-only. No subagents. Don't re-run the suite; a focused run only for a concrete doubt, with `.claude/skills/quintal-enxuto/scripts/teste <path>`. Rationales in the report never lower a severity. Important = can't be trusted until fixed; polish = Minor; plan-mandated defects are Important, labeled so.

Output (start directly, file:line on every finding):
### Spec Compliance — ✅ / ❌ items; ⚠️ what the diff can't show
### Strengths
### Issues — Critical / Important / Minor
### Assessment — **Task quality:** Approved | Needs fixes, plus one sentence

Write the whole review in caveman style (load the `caveman:caveman` skill if available): no praise padding, articles dropped, one line per finding as `path:line: severity: problem. fix.` Keep every negation, path and number exact.
