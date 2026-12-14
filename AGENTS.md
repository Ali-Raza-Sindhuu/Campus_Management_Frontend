# Agent rules — Campus Management Frontend

**Single source of truth: `docs/`** (plus the backend system docs). Read before writing any code:

1. `../Campus_Management_Backend/docs/01-SYSTEM_ARCHITECTURE.md` — portals, identity, modules, flows
2. `../Campus_Management_Backend/docs/03-API_AND_ACCESS_CONTROL.md` — URLs, envelope, errors, permissions
3. `docs/10-DESIGN_SYSTEM.md` — tokens, typography, every component (buttons included)
4. `docs/11-FRONTEND_STRUCTURE_AND_CLEANUP.md` — folder layout, rules, cleanup steps
5. `docs/12-PAGES_PUBLIC_AND_APPLICANT.md`, `docs/13-PAGES_ADMIN.md`, `docs/14-PAGES_STUDENT_AND_TEACHER.md` — every page

Hard rules:
- Build each page exactly from its spec ID (e.g. `A-105`). If the spec is missing or wrong, update the doc first in the same change.
- No colours, font sizes, shadows or button styles outside `src/styles/tokens.css` and `src/shared/ui`.
- No hard-coded data; all data from the API through `src/features/<module>/api.js` + TanStack Query.
- Do not create new report/handoff/plan markdown files in the repo root. `docs/archive/` is history only — do not follow it.
- Plain JavaScript only (`.js` / `.jsx`). No TypeScript files.
- Before finishing: `npm test` and `npm run build`.
