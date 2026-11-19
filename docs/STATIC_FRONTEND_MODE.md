# Static Frontend Mode & Admin Panel Consolidation

## What changed

### Public website

- Public routes, page components, layout components, navigation and public styles are preserved.
- Public programme, department and scholarship reads now return local data from `src/data`.
- The contact form stores a local demo submission in browser storage rather than sending it to a server.

### Admin Panel

- The active Admin Panel is consolidated under `src/admin`.
- The old duplicate admin implementation under `src/pages/admin`, its duplicate route file, old layout files and old admin style files have been removed.
- The new responsive Admin shell has a light-blue theme, collapsible navigation groups, page search, notifications, profile controls and mobile navigation.
- The dashboard now shows university administration metrics, recent admissions, programme activity, review queues and quick links instead of the previous unrelated AI observatory content.
- Unimplemented placeholder links are hidden from the sidebar so users do not navigate to missing routes.

### Static data only

- `src/lib/dataMode.ts` locks the application to demo mode. There is no API mode toggle.
- `src/services/localDataClient.ts` provides local collection reads and browser-persisted create/update/delete operations. It does not use `fetch`, `XMLHttpRequest`, Axios or HTTP.
- Existing service function signatures were retained where needed so the existing pages can continue using their service layer while all records are local.
- Public content is seeded in `src/data`.
- Admission and scholarship demo records are seeded in `src/services/providers/demo/demoState.ts`.
- Academic, course, offering, cohort, grading and policy demo records are seeded in `src/services/localDataClient.ts`.
- CRUD data is stored in browser `localStorage` under `northbridge-static-demo-api-v1` and `campus-management-demo-v1`.

## Demo administrator login

- Email: `admin@northbridge-university.edu`
- Password: `AdminDemo2026!`

Other demo accounts are defined in `src/services/providers/demo/demoState.ts`.

## Run

```bash
npm install
npm run dev
```

## Reset

Clear the browser local storage for the running site to restore the original sample records. `resetStaticDemoData()` in `src/services/localDataClient.ts` clears the local data-client collection store; the application demo session and admissions state use their own storage key.

## Scope and limitations

This package was supplied as `src.rar`, containing only the source directory. A minimal Vite project manifest and configuration have been added so the source can be run as a standalone frontend project.

All data is illustrative and local to one browser. Login is simulated. File uploads, payment verification, email delivery, notifications and official academic records are not connected to real university services. The frontend has not been connected to a backend and should not be used for real student or financial records.
