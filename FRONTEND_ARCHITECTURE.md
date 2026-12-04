# Frontend Architecture

## API layer

- `src/shared/api/httpClient.ts` is the only network transport. It reads `VITE_API_BASE_URL`, includes session credentials, serializes query parameters, applies timeouts and abort handling, parses response bodies, and normalizes network/HTTP failures as `ApiError`.
- `src/shared/api/endpoints.ts` is the canonical URL registry. Add endpoint paths and builders there; do not embed backend URLs in pages or components.
- `src/shared/api/types.ts`, `errors.ts`, and `hooks.ts` hold shared response types, error helpers, and React Query helpers.
- Domain API functions belong next to their feature under `src/modules/<domain>/<feature>/api/`. Cross-feature services that do not yet have a feature module live in `src/services/`.
- `src/services/apiClient.ts` and `src/services/endpoints.ts` are deprecated compatibility re-exports. New code should import from `@/shared/api/httpClient` and `@/shared/api/endpoints`.

## Folder conventions

| Location | Responsibility |
|---|---|
| `src/routes/` | Public/admin route definitions and route path constants |
| `src/pages/` | Public pages and role-specific admission pages |
| `src/admin/<area>/` | Admin shell, shared admin views, and admin feature entry points |
| `src/modules/<domain>/<feature>/api/` | Typed feature API functions and payload/response models |
| `src/modules/<domain>/<feature>/components/` | Reusable feature-level UI |
| `src/modules/<domain>/<feature>/pages/` | Route-level feature screens |
| `src/modules/<domain>/<feature>/tests/` | Focused feature API and UI tests |
| `src/apps/campus-erp/` | Campus ERP workspace pages and its Redux store |
| `src/components/` | Reusable UI shared across domains |
| `src/services/` | Existing cross-feature domain services and compatibility code |
| `src/types/` | Shared domain types where feature-local types are not appropriate |

Prefer a focused feature folder over extending a large generic page when a workflow has distinct API behavior or state.

## Adding an endpoint

1. Confirm the backend route, HTTP method, permissions, request schema, response envelope, and error behavior. Do not infer a contract from a screen label.
2. Add a typed path to the relevant group in `src/shared/api/endpoints.ts`.
3. Add a typed API function in the feature's `api/` folder. Use `apiDataClient`; unwrap the response envelope at this boundary and return a domain type.
4. Call the function through TanStack Query. Use stable query keys, invalidate affected queries after mutations, and preserve backend error messages (including 403, 409, and field-level validation errors).
5. Render explicit loading, error/retry, and empty states. Do not substitute sample records or persist domain data in browser storage.
6. Add focused tests for URL/method/params/body and UI behavior, including the relevant success and failure states.
7. Verify with `npx tsc --noEmit`, `npm run lint`, `npm run build`, and `npm test`.

Example:

```ts
// src/shared/api/endpoints.ts
weeklyGrid: `${API}/admin/academic/timetable/weekly-grid`,

// src/modules/academic/teaching/api/teachingApi.ts
export async function getWeeklyGrid(filters: WeeklyGridFilters): Promise<WeeklyGrid> {
  const response = await apiDataClient.get<ApiEnvelope<WeeklyGrid>>(
    apiEndpoints.academic.teaching.weeklyGrid,
    { params: filters },
  );
  return response.data.data;
}
```

Keep transport concerns in `src/shared/api`; the API-boundary lint check rejects direct `fetch`, Axios, or `XMLHttpRequest` usage elsewhere.
