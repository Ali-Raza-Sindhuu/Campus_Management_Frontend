# QA_BUGS_FIXED.md — NorthBridge University CMS
**QA Engineer:** Automated QA + Code Review  
**Date:** 2026-11-18  
**Build Status After All Fixes:** ✅ PASS (`npm run build` exit code 0)

---

## Summary

| # | File | Severity | Type | Status |
|---|------|----------|------|--------|
| 1 | `SISGraduationPage.tsx` | High | TS error (crash) | ✅ Fixed |
| 2 | `SISStudentProgressionPage.tsx` | High | TS error (crash) | ✅ Fixed |
| 3 | `CoursesTab.tsx` (5 errors) | High | TS error (crash) | ✅ Fixed |
| 4 | `ProgramsTab.tsx` | High | TS error (crash) | ✅ Fixed |
| 5 | `FeeTab.tsx` (4 errors) | High | TS error + missing store reducer | ✅ Fixed |
| 6 | `SlabTab.tsx` | High | TS error (missing store reducer) | ✅ Fixed |
| 7 | `admissionsSlice.ts` | High | TS error (addCase overload) | ✅ Fixed |
| 8 | `erpSlice.ts` (5 errors) | High | TS error (addCase overloads) | ✅ Fixed |
| 9 | `programMasterSlice.ts` (3 errors) | High | TS error (addCase overloads) | ✅ Fixed |
| 10 | `store/index.ts` | High | Missing `finance` reducer registration | ✅ Fixed |
| 11 | `AdminPortalShell.tsx` | High | Sidebar cannot be reopened after collapse | ✅ Fixed |
| 12 | `admin-shell.css` | High | Flyout submenus clipped by overflow:hidden | ✅ Fixed |

---

## Bug Details

### BUG-001 — SISGraduationPage.tsx: `Property 'name' does not exist on type 'Program'`

**File:** `src/admin/sis/SISGraduationPage.tsx`  
**Line:** ~19  
**Error:** `TS2339: Property 'name' does not exist on type 'Program'` — `Program` uses `title`, not `name`.  
**Root cause:** The ERP `Program` type uses `title` for the program name, but the code referenced `p.name`.  
**Fix:** Changed `p.name` → `p.title`  
**Result:** TypeScript error resolved.

---

### BUG-002 — SISStudentProgressionPage.tsx: Type assignment error

**File:** `src/admin/sis/SISStudentProgressionPage.tsx`  
**Line:** ~46  
**Error:** `TS2322: Type 'string' is not assignable to type '"Good Standing" | "Academic Probation" | "Insufficient Records"'`  
**Root cause:** Variable `standing` was inferred as `string` from a conditional expression, not the specific union type.  
**Fix:** Added explicit type annotation: `const standing: "Good Standing" | "Academic Probation" | "Insufficient Records" = ...`  
**Result:** TypeScript error resolved.

---

### BUG-003 — CoursesTab.tsx: `prereq` property does not exist (5 errors)

**File:** `src/apps/campus-erp/modules/step1/CoursesTab.tsx`  
**Error:** `TS2339: Property 'prereq' does not exist on type 'Course'` — the type uses `prereqs: string[]`, not `prereq`.  
**Root cause:** Wrong property name used throughout the component.  
**Fix:** Replaced all `prereq` references with `prereqs` (array property). Updated blank object to include `prereqs: []`.  
**Result:** All 5 TypeScript errors resolved.

---

### BUG-004 — ProgramsTab.tsx: Missing required properties on blank Program

**File:** `src/apps/campus-erp/modules/step1/ProgramsTab.tsx`  
**Error:** Missing properties `dept`, `hecCode`, `minPct`, `seats` in the blank program object.  
**Root cause:** The `Program` type required additional fields not present in the blank state initializer.  
**Fix:** Added `dept: ""`, `hecCode: ""`, `minPct: 50`, `seats: 50` to the blank object constant.  
**Result:** TypeScript error resolved.

---

### BUG-005 — FeeTab.tsx: `s.finance` property does not exist + implicit `any` params

**File:** `src/apps/campus-erp/modules/step2/FeeTab.tsx`  
**Errors:**
- `TS2339: Property 'finance' does not exist on type 'RootState'`
- Implicit `any` type on `map` callback parameters

**Root cause:** The `finance` reducer from `financeSlice.ts` was never registered in `store/index.ts`, so `state.finance` didn't exist in the Redux root state type.  
**Fix:**
1. Added explicit type annotations `(s: number, i: number)` to map callbacks.
2. Registered `finance` reducer in `store/index.ts`.  
**Result:** All errors resolved.

---

### BUG-006 — SlabTab.tsx: `s.finance` property does not exist

**File:** `src/apps/campus-erp/modules/step2/SlabTab.tsx`  
**Error:** `TS2339: Property 'finance' does not exist on type 'RootState'`  
**Root cause:** Same as BUG-005 — `finance` reducer not in store.  
**Fix:** Resolved by registering `finance` in `store/index.ts` (same fix as BUG-005).  
**Result:** Error resolved.

---

### BUG-007 — admissionsSlice.ts: TS2769 addCase overload error

**File:** `src/apps/campus-erp/store/admissionsSlice.ts`  
**Error:** `TS2769: No overload matches this call` on `builder.addCase("some/action", ...)` using string literals.  
**Root cause:** Redux Toolkit's `addCase` does not accept untyped string action type literals when the reducer is typed with `PayloadAction`. Must use a typed `createAction` result.  
**Fix:** Created `updateApplicationAction = createAction<AdmissionApplication>("admissionManagement/updateApplication")` and used the typed action in `addCase`.  
**Result:** TS error resolved.

---

### BUG-008 — erpSlice.ts: TS2769 addCase overload errors (5 errors)

**File:** `src/apps/campus-erp/store/erpSlice.ts`  
**Error:** `TS2769: No overload matches this call` on 5 cross-slice `builder.addCase` calls using string literals.  
**Root cause:** Same as BUG-007.  
**Fix:** Created 5 typed `createAction` instances for all cross-slice actions referenced via string literals.  
**Result:** All 5 TS errors resolved.

---

### BUG-009 — programMasterSlice.ts: TS2769 addCase overload errors (3 errors)

**File:** `src/apps/campus-erp/store/programMasterSlice.ts`  
**Error:** `TS2769: No overload matches this call` on 3 cross-slice `builder.addCase` calls.  
**Root cause:** Same as BUG-007.  
**Fix:** Created 3 typed `createAction` instances.  
**Result:** All 3 TS errors resolved.

---

### BUG-010 — store/index.ts: `finance` reducer not registered

**File:** `src/apps/campus-erp/store/index.ts`  
**Error:** Runtime: `state.finance` was `undefined`; TypeScript: `Property 'finance' does not exist on type 'RootState'`  
**Root cause:** `financeSlice.ts` exported a reducer but it was never added to `combineReducers` in `index.ts`. Code in `FeeTab.tsx` and `SlabTab.tsx` accessed `s.finance` which was `undefined`.  
**Fix:** Added `finance: financeReducer` to `combineReducers` in `store/index.ts`.  
**Result:** `state.finance.plans` and `state.finance.slabs` now resolve correctly.

---

### BUG-011 — AdminPortalShell.tsx: Sidebar cannot be reopened after collapsing

**File:** `src/admin/layouts/AdminPortalShell.tsx`  
**Symptoms:**
- Clicking the collapse button hid the sidebar permanently.
- No visible control allowed re-expanding the sidebar.
- After page refresh in collapsed state, sidebar remained permanently hidden.

**Root cause:**
- The collapse button toggled `sidebarCollapsed` bidirectionally, but the collapsed state had no visible "open" button.
- Collapsed state was not persisted to localStorage, so collapsing + refreshing left the sidebar in an indeterminate initial state.

**Fix:**
1. Added `SIDEBAR_COLLAPSED_KEY = "northbridge-admin-sidebar-collapsed"` for localStorage persistence.
2. Added `readSidebarCollapsed()` function that safely reads the stored value.
3. The sidebar collapse button always collapses (sets to `true`).
4. Added a hamburger menu button in the top bar that always shows and toggles the sidebar.
5. Added `isMobile` detection with resize listener to implement drawer mode on mobile.
6. Added `useEffect` to persist `sidebarCollapsed` state to localStorage on change.
**Result:** Expand → collapse → expand works consistently, hamburger visible in collapsed state, refresh preserves state.

---

### BUG-012 — admin-shell.css: Flyout submenus clipped by overflow:hidden

**File:** `src/admin/styles/admin-shell.css`  
**Symptoms:** Navigation flyout submenus (shown on hover of collapsed rail entries) were clipped/invisible because parent containers had `overflow: hidden`.  
**Root cause:** `.nb-navigation`, `.nb-app-rail`, `.nb-rail-items` had default `overflow: hidden`, preventing absolutely-positioned flyout panels from being visible.  
**Fix:**
1. Added `overflow: visible` to `.nb-navigation`, `.nb-app-rail`, `.nb-rail-items`, `.nb-rail-bottom`, `.nb-rail-entry`.
2. Set `.nb-rail-flyout` `z-index: 100` and correct `top: -4px` positioning.
3. Added `::after` bridge element to prevent flyout from closing when moving mouse.
4. Added `.nb-rail-entry:nth-last-child(-n+5) .nb-rail-flyout` rule to flip flyout position for bottom nav items.
**Result:** Flyouts are now visible and don't get clipped.

---

## Build Verification

```
✓ 2875 modules transformed.
✓ built in 12.22s
TypeScript check: exit code 0 (no errors)
```

**All 12 bugs have been fixed. Build passes with zero TypeScript errors.**
