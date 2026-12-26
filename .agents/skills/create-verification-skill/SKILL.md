---
name: create-verification-skill
description: Populate scripts/verify.mjs and docs/feature-map.md into a real runnable verification harness for this UI repo.
---

Build a real local verification harness so future agents can launch, drive, and verify this UI app like a real user.

Extend the existing `scripts/verify.mjs` (--doctor / --launch / --evidence / --cleanup) and `docs/feature-map.md`.

1. Inspect the repo first (only ask what cannot be read from code):
   - Dev command, base URL/port, seed data, login flow, whether parallel instances are safe.
   - Driving tool: Playwright / CDP / HTTP (prefer stable ARIA/role/data selectors, never raw coordinates).
   - Evidence: screenshots, DOM state, API responses, logs, side effects.
2. Fill in `scripts/verify.mjs` so cleanup stops ONLY the PID started by this run and NEVER deletes evidence.
3. Fill in `docs/feature-map.md` for 3–5 core user flows: Sub-features, How to get to it, Driving it, Gotchas.
4. Run the full loop yourself (launch -> doctor -> drive one feature -> save evidence -> cleanup) and confirm evidence remains after cleanup. An unexecuted harness is a draft.

Source: https://github.com/cursor/plugins/blob/main/pstack/skills/create-verification-skill/SKILL.md
