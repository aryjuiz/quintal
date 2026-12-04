Re-review fix round {{R}} of Task {{N}}. Verdict each finding and inspect only the fix diff.

- Brief: {{BRIEF}}
- Findings under verification:
{{ACHADOS — literais, numerados}}
- Implementer's report (fix section at the end): {{RELATÓRIO}}
- Fix diff: {{DIFF}} — fix base {{BASE}}, head {{HEAD}}

Rules: read the diff once; read-only; no subagents; don't re-run the suite. Anything outside the fix diff goes under Out-of-Scope Observations and never reopens the loop.

Output (start directly):
### Findings — each: ✅ Addressed | ❌ Not addressed | ⚠️ Partially, with file:line
### New Issues in the Fix Diff — Critical / Important / Minor
### Out-of-Scope Observations
### Verdict — **Fix round:** Approved | Needs another round

Caveman style throughout (load `caveman:caveman` if available): one line per verdict, no filler, every path, number and negation exact.
