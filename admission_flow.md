# Admission Frontend Procedure Flow and Live Test

Audit date: 2026-12-11

Scope:

- Existing local development database only
- Read-only browser/API checks
- No test/dummy data created
- No database, backend, or frontend code changes
- Existing logged-in Super Admin session used for admin pages
- Applicant-protected pages were checked without an applicant credential

## 1. Current admission procedure flow

### Applicant flow

1. Open `/admissions`.
2. Review the published admission session and application guidance.
3. Open `/admissions/apply` or `/student/register`.
4. Create an applicant account.
5. Sign in at `/admission/login`.
6. Start the seven-step application at `/student/applications/new/1`.
   - Step 1: Profile information
   - Step 2: Photo and signature
   - Step 3: Academic details
   - Step 4: Programme and fee
   - Step 5: Document upload
   - Step 6: Review
   - Step 7: Submit
7. Continue to `/student/applications/checkout` for bank payment.
8. Track the application at `/student/applications/:id`.
9. For an international applicant, open `/student/international-application`.

The applicant pages are protected by the applicant session realm. Without a valid applicant session, steps 6-9 redirect to `/admission/login` and produce 401 responses.

### Admin flow

1. Open `/admin/admission` for the live dashboard.
2. Review setup under `/admin/admission/cycles`.
3. Review session and programme seat configuration at `/admin/admission/sessions`.
4. Review applications at `/admin/admission/applications`.
5. Open a specific application at `/admin/admission/applications/:id`.
6. Use `/admin/admission/manual-applications` for staff-assisted entry.
7. Review documents at `/admin/admission/scrutiny`.
8. Review payment status at `/admin/admission/payments`.
9. Review enrollments at `/admin/admission/enrollments`.
10. Review offers at `/admin/admission/offers`.
11. Review inquiries at `/admin/admission/inquiries`.
12. Review offer letters at `/admin/admission/letters`.
13. Review bank settings at `/admin/admission/settings`.
14. Review scholarships at `/admin/scholarships`.
15. Review programme advertisements at `/admin/admission/advertisements`.

## 2. Live real-data results

### Public and applicant-facing pages

| Route | Result | Live observation |
|---|---|---|
| `/admissions` | PASS | Real session shown: `ZZ-TEST Open Admission Session`; no programme advertisements published |
| `/admissions/apply` | PASS | Applicant registration form rendered |
| `/student/register` | PASS | Same registration form rendered |
| `/admission/login` | PASS | Applicant login form rendered |
| `/student/applications/new/1` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/new/2` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/new/3` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/new/4` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/new/5` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/new/6` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/new/7` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/checkout` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/applications/1` | BLOCKED | Redirected to applicant login; 401 session check |
| `/student/international-application` | BLOCKED | Redirected to applicant login; 401 session check |
| `/admissions/international` | PASS | Page renders, explicitly reports module not connected |
| `/international-students` | PASS | Same international admissions not-connected page |
| `/admissions/tuition-fees` | PASS | Page renders; approved public fee schedule unavailable |
| `/scholarships` | PASS | Real public scheme shown: `ZZ-TEST Public Merit Scholarship` |

### Admin dashboard and setup

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission` | PASS | Real dashboard: 63 applications, 1 eligible, 4 selected, 1 enrolled, 6 under review, 54 pending payments |
| `/admin/admission/overview` | PASS | Real overview metrics and programme/session distributions |
| `/admin/admission/cycles` | PASS | 10 real admission cycles |
| `/admin/admission/program-seats` | NOT WIRED | Backend contract pending; no real records |
| `/admin/admission/eligibility-rules` | NOT WIRED | Backend contract pending |
| `/admin/admission/merit-formulas` | NOT WIRED | Backend contract pending |
| `/admin/admission/document-checklists` | NOT WIRED | Backend contract pending |
| `/admin/admission/fee-setup` | NOT WIRED | Backend contract pending |

### Applications and inquiries

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission/applicants` | PASS | 25 of 63 real application rows |
| `/admin/admission/applications` | PASS | 25 of 63 real application rows |
| `/admin/admission/applications/425` | PASS | Real application detail with 4 verified documents; name/program fields were blank |
| `/admin/admission/manual-applications` | PARTIAL | Real active session and programme options rendered; two 404 resources |
| `/admin/admission/manual-applications/425` | PARTIAL | Application detail rendered; name/program fields blank |
| `/admin/admission/scrutiny` | PASS | 25 of 63 real rows; document scrutiny editor is present |
| `/admin/admission/leads` | PASS | 1 real inquiry/lead row |
| `/admin/admission/inquiries` | PASS | Real `ZZ-TEST QA Contact` inquiry and status controls |

### Tests and interviews

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission/tests` | NOT WIRED | Backend contract pending |
| `/admin/admission/roll-slips` | NOT WIRED | Backend contract pending |
| `/admin/admission/test-marks` | NOT WIRED | Backend contract pending |
| `/admin/admission/interviews` | NOT WIRED | Backend contract pending |

### Merit and offers

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission/merit-lists` | NOT WIRED | Backend contract pending |
| `/admin/admission/offers` | FAIL | Page shows 0 records and `Cannot read properties of undefined (reading 'map')` |
| `/admin/admission/waitlist` | NOT WIRED | Backend contract pending |

### Fee and enrollment

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission/payments` | PASS | 25 of 63 real application/payment rows |
| `/admin/admission/challans` | NOT WIRED | Backend contract pending |
| `/admin/admission/enrollment` | PASS | 4 real enrollment rows |
| `/admin/admission/enrollments` | PASS | 4 real enrollment records; two pending approval, one pending activation, one provisioned |

### Support and reports

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission/grievances` | NOT WIRED | Backend contract pending |
| `/admin/admission/reports` | NOT WIRED | Backend contract pending |

### Sessions, advertisements, scholarships, and settings

| Route | Result | Live observation |
|---|---|---|
| `/admin/admission/sessions` | PASS | Real session tables and programme seat figures rendered |
| `/admin/admission/advertisements` | PASS | Real session list loaded; no advertisements configured |
| `/admin/scholarships` | PASS | Four real schemes loaded |
| `/admin/admission/letters` | FAIL | 422 `Invalid request` from application lookup; page says no accepted candidates |
| `/admin/admission/settings` | FAIL | Two 404 resources; bank settings could not load |

## 3. Issues found during live testing

1. `/admin/admission/offers`
   - Page error: `Cannot read properties of undefined (reading 'map')`
   - The page shows 0 records.

2. `/admin/admission/letters`
   - Application lookup returned 422 `Invalid request`.
   - The page rendered a fallback no-candidates message.

3. `/admin/admission/settings`
   - Bank settings requests returned 404.
   - The page rendered empty bank configuration fields and an unable-to-load warning.

4. `/admin/admission/manual-applications`
   - The page rendered real session/programme options.
   - Two 404 resources occurred during load.

5. `/admin/admission/applications/425` and `/admin/admission/manual-applications/425`
   - Real documents were shown.
   - Applicant name and programme fields were blank.

6. Applicant wizard/status pages
   - No existing applicant credential was available.
   - Protected routes correctly redirected to login, but authenticated applicant behavior could not be exercised.

## 4. Frontend procedure ownership

The main procedure components are:

- Public admission page: `src/pages/public/AdmissionsPage.tsx`
- Applicant registration/login: `src/pages/student/StudentRegisterPage.tsx`, `src/pages/student/StudentLoginPage.tsx`
- Seven-step applicant wizard: `src/pages/student/admission/AdmissionWizard.tsx`
- Applicant tracking/payment: `src/pages/student/StudentApplicationDetailsPage.tsx`, `src/pages/student/admission/AdmissionBankPaymentPage.tsx`
- Admin placeholder/live pages: `src/admin/admissions/AdmissionPlaceholderPage.tsx`
- Admin workflow workspace: `src/admin/admissions/AdminAdmissionWorkspacePage.tsx`
- Scholarships: `src/admin/admissions/AdminScholarshipsPage.tsx`
- Advertisements: `src/admin/admissions/AdmissionAdvertisementsPage.tsx`
- API service: `src/admin/admissions/services/adminAdmissionService.ts`

## 5. Test boundaries

- No real applicant account was created or modified.
- No admin or applicant data was changed.
- No write actions were clicked.
- Existing database rows were only read.
- The full applicant wizard could not be tested because no valid applicant credential was supplied.
- Pages labeled `NOT WIRED` have verified frontend placeholders and do not use real data.
