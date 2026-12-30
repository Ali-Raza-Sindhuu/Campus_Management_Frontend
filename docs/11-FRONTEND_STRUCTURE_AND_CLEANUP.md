# 11 — Frontend Structure, Rules & Cleanup Plan

> Status: **FINAL v1.0** — 2026-12-13. Supersedes `FRONTEND_ARCHITECTURE.md`, `agent.md`, `*_report.md`, `admission_flow.md`, `sidebar_behavior_report.md` (removed; see git history).

## 1. Stack (locked)

| Concern | Choice | Remove |
|---|---|---|
| Framework | React 18 + **plain JavaScript (JSX, ES modules)** + Vite 6 — decision 2026-12-13: no TypeScript; legacy TS code removed (backup in `../recovery-artifacts/legacy-ts-2026-12-13/`) | TypeScript, `tsconfig.json` |
| Routing | react-router-dom 6 (data routers, lazy routes per portal) | — |
| Server state | **TanStack Query 5** (only place server data lives) | Redux Toolkit, react-redux (`src/store`, `apps/campus-erp/store`) |
| Client UI state | React context + URL query params | — |
| Forms & runtime validation | react-hook-form + zod 3 (zod schemas replace TS types at the API boundary) | — |
| Styling | Tailwind CSS v4 + CSS variables from `styles/tokens.css` | Per-page CSS files (`admin-shell.css`, `academic-design.css`, `campus-erp/index.css`, `admin.css`) |
| Components | shadcn/Radix primitives wrapped in `shared/ui` | `@base-ui/react`, `cn` package (use local `cn` in `shared/lib`), duplicate `radix-ui` + `@radix-ui/*` mix → keep `radix-ui` only |
| Motion | `motion` | `framer-motion` |
| Charts | Recharts 3 | — |
| Toasts | sonner (one `<Toaster/>`) | `glass-toaster`, `px-toaster`, `toast.jsx`, `NotificationToaster` |
| Icons | lucide-react | — |
| Tests | Vitest + Testing Library | — |

## 2. Target folder structure

```
src/
  main.jsx                       # mounts <App/>
  app/
    App.jsx                      # providers: QueryClient, Router, Toaster, AuthProvider
    router.jsx                   # composes portal route trees (lazy)
    providers/
  styles/
    tokens.css                   # ONLY place for colours/typography/radius/shadow (doc 10)
    globals.css                  # Tailwind import, @theme mapping, base resets
    public.css                   # public website only — every rule scoped to .site-public (doc 10 §13)
  shared/
    ui/                          # design-system components (Button, DataTable, Dialog …) — doc 10 §5
      public/                    # public-website kit only (PageHero, Section, SectionHeading, CoverArt) — import '@/shared/ui/public'; never from portals
    layout/                      # PortalShell, Sidebar, Topbar, PageHeader, PublicShell, AuthLayout
    api/                         # httpClient, endpoints, ApiError, query helpers (keep current files)
    auth/                        # AuthProvider, useSession, RequirePortal, Can (permission gate)
    lib/                         # cn, format (money/date), status map, url-state helpers
    hooks/
  features/                      # domain logic shared across portals — one folder per backend module
    campus/        { api.js, queries.js, schemas.js, types.js, components/ }
    academic/      …
    admissions/    …
    students/      …
    registration/  …
    exams/         …
    finance/       …
    hr/            …
    library/ hostel/ transport/ content/ comms/ reports/ access/ settings/
  portals/
    public/       { routes.jsx, pages/…, components/ }          # doc 12
    applicant/    { routes.jsx, pages/… }                       # doc 12
    admin/        { routes.jsx, nav.js, pages/<module>/… }      # doc 13
    student/      { routes.jsx, nav.js, pages/… }               # doc 14
    teacher/      { routes.jsx, nav.js, pages/… }               # doc 14
  test/                          # test utils, MSW handlers
```

### 2.1 Rules

1. **Pages are thin.** A page composes `shared/ui` + `features/<x>` hooks. No `fetch`, no business rules, no hard-coded data.
2. **One API function per endpoint** in `features/<x>/api.js`, using `shared/api/httpClient`. Query keys in `features/<x>/queries.js` (`campusKeys.rooms.list(filters)`).
3. **Portal isolation:** `portals/student/**` may not import `portals/admin/**` (enforced by `scripts/check-api-boundary.mjs` extension + ESLint `no-restricted-imports`).
3a. **Public / portal styling isolation (2026-12-18):** public pages import `@/shared/ui/public`; portals must not. Public-only CSS goes in `styles/public.css` under `.site-public`. Restyling the public site must not edit shared components (`Button` base, `Card`, `Badge`, `Field`) — use public components or `public-*` variants.
4. **Permissions:** `<Can permission="campus.rooms.create">` wraps actions; nav items declare `permission`. No role-name checks in UI.
5. **Routes:** every route path is declared once in `portals/<p>/routes.jsx` with a matching doc page ID comment (`// A-105`).
6. **URL is state** for filters, pagination, tabs, selected term.
7. **No `localStorage` for domain data** (only UI prefs: sidebar collapsed, table columns).
8. **Files ≤ 400 lines**; split otherwise. Document component props with JSDoc `@param` blocks.
9. **Naming:** components `PascalCase.jsx`, hooks `useX.ts`, everything else `kebab-case.js`.
10. Definition of done per page: matches doc 13/14/12 spec · loading/empty/error states · permission gated · responsive 375–1536 · keyboard accessible · test for happy path + one error path.

## 3. Legacy audit (2026-12-13, code since removed — kept to explain decisions)

| Finding | Evidence | Severity |
|---|---|---|
| **449 uncommitted modified files** + 10 untracked | `git status` | 🔴 Must snapshot before any cleanup |
| **9 files with collapsed line breaks** (whole file on 0–2 lines) | `src/index.css` (42 KB), `src/admin/styles/admin-shell.css` (97 KB), `src/admin/academic/academic-design.css`, `src/admin/styles/admin.css`, `src/apps/campus-erp/index.css`, `src/apps/campus-erp/modules/org/OrgShared.tsx`, `src/data/admissions.ts`, `src/data/programmes.ts`, `src/data/scholarships.ts` | 🔴 Unreviewable; CSS is replaced anyway by tokens (§1) |
| Type-check passes | `npx tsc --noEmit` exit 0 | ✅ baseline |
| **Three admin implementations** | `src/admin/**` (243 files, 26k lines), `src/apps/campus-erp/**` (82 files, 8k lines, own Redux store & `main.tsx`), `src/modules/**` (45 files, 10.6k lines) | 🔴 |
| **Three admin shells** | `AdminPortalShell.tsx`, `AdminPortalShellLegacy.tsx`, `AdminPortalShellUnified.tsx` | 🔴 |
| Duplicate route trees | `academic/*` **and** `academics/*`; `admission/*` **and** `admissions/*`; `campus-erp/:page`; `student-lms`, `teacher-lms` inside admin | 🟠 |
| Student & teacher portals are stubs | `apps/student-portal` (4 files), `apps/teacher-portal` (2 files) | 🟠 build from doc 14 |
| Duplicate UI primitives | 4 toasters, 4 date inputs (`date-input`, `date-input-dmy`, `date-picker`, `date-time-picker`), 2 EmptyStates (`components/ui`, `shared/ui`), 2 selects (`select`, `indevui-select`, `select-portal`), DataTable in `components/ui/data-table` **and** `admin/academic/shared/DataTable.tsx` | 🟠 |
| Three font families declared | Inter, Manrope, Montserrat in `index.css` | 🟡 → Manrope + Geist |
| Deprecated API re-exports still imported | 31 files import `@/services/apiClient` or `@/services/endpoints` | 🟡 |
| Hard-coded sample data | `src/data/*` used by public pages & admission wizard | 🟠 violates "backend is source of truth" |
| Mixed JS | `src/layouts/AppLayout.jsx` + `.d.ts` | 🟡 |
| Dead code folder | `src/components/home/_unused` | 🟡 |
| Build output committed locally | `dist/` | 🟡 ensure in `.gitignore` |

## 4. Old → new mapping (legacy reference)

| Current | Goes to | Action |
|---|---|---|
| `src/shared/api/*` | `src/shared/api/*` | Keep (already correct) |
| `src/services/apiClient.ts`, `endpoints.ts` | — | Replace 31 imports, delete |
| `src/services/<domain>*.ts` | `features/<domain>/api.ts` | Move & type |
| `src/modules/academic/<feature>/api` | `features/academic/` | Move |
| `src/modules/academic/<feature>/pages` | `portals/admin/pages/academic/` | Move, restyle to templates |
| `src/admin/<area>/**` pages | `portals/admin/pages/<module>/` | Move module-by-module; rebuild against doc 13 |
| `src/admin/layouts/*` (3 shells, Topbar) | `shared/layout/PortalShell`, `Topbar`, `Sidebar` | Keep the best one (Unified), delete Legacy & wrapper |
| `src/admin/access/AdminRouteGuard.tsx`, `adminAccess.ts` | `shared/auth/RequirePortal.tsx`, `Can.tsx` | Rewrite to permission codes (backend doc 03 §6) |
| `src/admin/hrms/**` | `portals/admin/pages/hr/` + `features/hr/` | Move |
| `src/admin/academic/shared/*` (DataTable, ConfirmDialog, StatusBadge, LookupSelect…) | `shared/ui/` | Merge into single versions |
| `src/apps/campus-erp/**` | — | Harvest any screen not present in `src/admin`, then **delete** (incl. its Redux store and second `main.tsx`) |
| `src/apps/student-portal/**` | `portals/student/` | Rebuild per doc 14 (reuse `StudentRegistrationPanel`, `StudentFinancePanel` logic) |
| `src/apps/teacher-portal/**` | `portals/teacher/` | Rebuild per doc 14 |
| `src/apps/finance/utils` | `features/finance/` | Move |
| `src/pages/public/**` | `portals/public/pages/` | Move, swap `src/data` for API queries |
| `src/pages/student/**` (applicant wizard) | `portals/applicant/pages/` | Move, rename routes to `/apply/*` |
| `src/pages/teacher/TeacherLoginPage.tsx` | `portals/teacher/pages/LoginPage.tsx` | Use shared AuthLayout |
| `src/components/{home,careers,library,layout,shared}` | `portals/public/components/` | Move |
| `src/components/ui/*` | `shared/ui/*` | Merge, keep one of each |
| `src/components/auth/*` | `shared/auth/` | Move |
| `src/layouts/*` | `shared/layout/` | Merge; delete `AppLayout.jsx` |
| `src/store/**` | — | Delete (Redux removed) |
| `src/data/**` | — | Delete after public pages use API |
| `src/index.css`, `src/styles/*`, `src/admin/styles/*`, `academic-design.css`, `campus-erp/index.css` | `styles/tokens.css` + `styles/globals.css` | Rewrite from doc 10; delete the rest |
| `src/types/*` | `features/<x>/types.ts` | Move per domain |

## 5. Cleanup sequence (each step = one commit, build + tests green)

| Step | Work | Done when |
|---|---|---|
| F0 | **Safety snapshot:** commit current working tree on branch `snapshot/2026-12-13-pre-cleanup` (as-is, even collapsed files); push. Then create `cleanup/frontend` branch | Nothing can be lost |
| F1 | Remove deps: redux, framer-motion, `@base-ui/react`, `cn`; one toaster | `npm run build` green |
| F2 | Create `styles/tokens.css` + `globals.css` from doc 10; set fonts; Tailwind `@theme` mapping | Visual tokens available |
| F3 | Build `shared/ui` final set (Button, inputs, DataTable, Dialog, Drawer, PageHeader, StatusBadge, EmptyState, ErrorState, Skeleton, Tabs, Stepper, Timeline, TimetableGrid) + Storybook-like `/admin/design-check` page | Every doc-10 component exists once |
| F4 | `shared/layout`: one PortalShell (config-driven nav), PublicShell, AuthLayout | One shell for 3 portals |
| F5 | `shared/auth`: AuthProvider (`GET /auth/me`), RequirePortal, `Can` | Guards use permission codes |
| F6 | Create `portals/*/routes.tsx` and `app/router.tsx`; redirect old paths (`/admin/academics/*` → `/admin/academic/*`, `/admin/admission/*` → `/admin/admissions/*`, `/student/applications/*` → `/apply/*`) | Old bookmarks still work |
| F7 | Migrate modules in phase order (backend doc 01 §8): Access & Settings → Campus → Academic → Public site → Admissions/Applicant → Students → Registration → Student portal → Teacher portal → Finance → HR → Exams → Library/Hostel/Transport → Content/Comms/Reports | Each module's pages match doc 13/14 |
| F8 | Delete `apps/`, `admin/`, `modules/`, `pages/`, `components/`, `layouts/`, `store/`, `data/`, `services/`, old CSS | `src/` matches §2 exactly |
| F9 | Lint rules: import boundaries, no raw colours (stylelint/ESLint rule banning hex outside tokens.css) | CI guards the structure |

`features/manual/` holds the User Manual: API hooks, the module drawings (`art.js`), the pages' components, and `pdf/` with one document per chapter (jsPDF, loaded on demand; `pdf/fonts/` is Geist as TrueType, SIL Open Font License). What a screen and its PDF both need is derived once, in `guide.js`, `systemPlan.js` and `erd.js`.
