# Admissions Module Frontend Audit Report

Audit date: 2026-12-05

Scope: read-only static audit of the frontend admissions surfaces and their API usage. No frontend code, test, or configuration was changed.

Backend contract used: `Campus_Management_Backend/admission_report.md`.

## 1. Overview

### Folder map

| Area | Files | Responsibility |
|---|---|---|
| Public admissions | `src/pages/public/AdmissionsPage.tsx`, `src/pages/public/ProgrammeDetailPage.tsx`, `src/components/shared/ApplyLink.tsx`, `src/lib/admission.ts`, `src/data/admissions.ts` | Admissions information, public opportunity cards, public Apply Now handoff and programme detail apply state |
| Applicant auth and wizard | `src/pages/student/StudentRegisterPage.tsx`, `src/pages/student/StudentLoginPage.tsx`, `src/pages/student/admission/*`, `src/services/studentAdmissionService.ts`, `src/services/authService.ts` | Legacy/role-specific applicant account and seven-step application form |
| Applicant status and scholarship/international pages | `src/pages/student/StudentApplicationDetailsPage.tsx`, `src/pages/student/InternationalApplicationPage.tsx`, `src/pages/student/ApplicantScholarshipsPanel.tsx`, `src/pages/student/admission/AdmissionBankPaymentPage.tsx` | Application tracking, documents, offers, bank payment, international details and scholarships |
| Public catalog | `src/modules/academic/catalog/api/catalogApi.ts`, `src/modules/academic/catalog/types/catalog.ts`, `src/pages/public/ProgrammeDetailPage.tsx` | Real published-programme catalog and exact Apply target |
| Admin admissions | `src/admin/admissions/AdminAdmissionWorkspacePage.tsx`, `src/admin/admissions/AdminScholarshipsPage.tsx`, `src/admin/admissions/AdmissionAdvertisementsPage.tsx`, `src/admin/admissions/services/adminAdmissionService.ts`, `src/admin/admissions/lib/admissionTimeline.ts` | Admin application queue, direct admission, sessions, offers, enrollments, payments, settings, inquiries and scholarships |
| Legacy ERP admissions | `src/apps/campus-erp/modules/admissions/AdmissionManagementPage.tsx`, `src/apps/campus-erp/store/admissionsSlice.ts`, `src/apps/campus-erp/store/admissionManagementSlice.ts` | Older admission/ERP UI and local Redux slices |
| Routing/sidebar | `src/routes/publicRoutes.tsx`, `src/routes/studentRoutes.tsx`, `src/routes/AppRoutes.tsx`, `src/routes/paths.ts`, `src/config/sidebarCatalog.ts`, `src/admin/routes/AdminRoutes.tsx` | Public/applicant/admin route registration and sidebar entries |

### Public, applicant and admin routes

Public:

- `/admissions`
- `/admissions/international`
- `/international-students`
- `/admissions/tuition-fees`
- `/scholarships`
- `/programs/:id`

Evidence: `src/routes/publicRoutes.tsx:35-61`.

Applicant:

- `/admission/login`
- `/admissions/apply`
- `/student/register`
- `/student/applications/new/:step`
- `/student/applications/checkout`
- `/student/applications/:id`
- `/student/international-application`

Evidence: `src/routes/studentRoutes.tsx:20-62`.

Admin:

- `/admin/admission`
- `/admin/admission/:module`
- `/admin/admission/:module/:id`
- `/admin/admission/advertisements`
- `/admin/scholarships`

Evidence: `src/admin/routes/AdminRoutes.tsx:72-96`, `src/routes/paths.ts:147-169`.

### Sidebar admissions entries

`src/config/sidebarCatalog.ts` exposes Admissions Overview, Applications Queue, Walk-in & Staff Desk, Sessions & Capacity, Programme Advertisements, Admission Offers, Student Enrollments, Scholarships, Fee Verification, Admissions Inquiries, Offer Letters and Bank & Fee Settings.

Only a subset is represented in concrete routes/components:

- `/admin/admission` and dynamic module tabs are implemented.
- `/admin/admission/advertisements` is implemented.
- `/admin/scholarships` is implemented.
- Placeholder paths for offer letters, applicants directory, guardians, reviewers, seat allocation, email templates, SMS alerts, refunds, audit log and settings exist in `src/routes/paths.ts:170-181`, but no matching active routes were found.

### API organization

The intended API layer is `src/shared/api`:

- `src/shared/api/httpClient.ts`
- `src/shared/api/endpoints.ts`
- `src/shared/api/types.ts`
- `src/shared/api/errors.ts`

However, most legacy admissions code imports deprecated compatibility re-exports:

- `src/services/apiClient.ts` re-exports `shared/api/httpClient`
- `src/services/endpoints.ts` re-exports `shared/api/endpoints`

This is technically through the shared transport but uses `src/services/*` compatibility files rather than new feature APIs.

The newer admissions advertisements and public catalog use `src/shared/api` directly:

- `src/services/admissionAdvertisementService.ts`
- `src/modules/academic/catalog/api/catalogApi.ts`

## 2. Feature audit

### a. Admission configuration

**Status: PARTIAL**

The public admissions page loads real public admission options and advertisements/walk-in centres. The public catalogue has real published intake/Apply target data. The admin advertisement screen manages advertisements using real endpoints.

Session and seat configuration are mostly legacy: `AdminAdmissionWorkspacePage` can load sessions and update sessions/program offerings, but it calls `/admin/admission-sessions` and `/admin/admission-sessions/:id/programs/:offeringId`, while the backend inventory only has `/admin/admissions/cycles`, `/admin/admissions/cycles/:id`, and `/admin/admissions/cycles/:cycleId/program-seats/:programId`. It is not a complete cycle/seat/quotas/eligibility/fee configuration screen.

Evidence: `src/pages/public/AdmissionsPage.tsx:11-20,23-33,88-112`; `src/services/admissionAdvertisementService.ts:1-20`; `src/admin/admissions/AdmissionAdvertisementsPage.tsx:1-31`; `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:110,1604,2393`; `src/admin/admissions/services/adminAdmissionService.ts:183-231`; `src/shared/api/endpoints.ts:293-297,341-342`.

### b. Applicant flow

**Status: PARTIAL**

Applicant registration and login are wired to legacy `/admission/register` and `/admission/login`, and the wizard has seven steps for profile, photo/signature, academic details, fee/specialization, documents, review and submit.

The UI does not use the newer `/api/v1/applicant` auth/application/experience routes in the backend report. It uses legacy `/student/applications`, `/student/applications/draft`, `/student/applications/:id/documents`, submit and progress. Thus registration/profile behavior can differ from the modern backend contract.

Evidence: `src/pages/student/StudentRegisterPage.tsx:45-91`; `src/pages/student/StudentLoginPage.tsx:30-54`; `src/services/authService.ts:18-29`; `src/pages/student/admission/AdmissionWizard.tsx:1-28`; `src/pages/student/admission/Step1ProfileInformationPage.tsx:180-282`; `src/services/studentAdmissionService.ts:20-64`; `src/pages/student/admission/Step5DocumentUploadPage.tsx:83-154`.

Status tracking exists in `StudentApplicationDetailsPage`, but it is based on legacy application fields and offer arrays rather than the backend `/applicant/applications/:id/tracking` published-state response.

Evidence: `src/pages/student/StudentApplicationDetailsPage.tsx:78-128,360-410`.

### c. Application processing

**Status: PARTIAL**

The admin workspace includes application queue/detail, status actions, documents, direct decisions and direct offers. Applicant details show legacy offers and allow accept/decline and enrollment requests.

There are no dedicated frontend screens for modern merit runs, published run entries/cutoffs/comparison, waitlist, seat ledger, conditions, letters, test sessions, mark verification or interview scheduling. The `letters` and `payments` tabs are placeholders or legacy summaries, not complete modern workflows.

Evidence: `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:522-802,2516-2770`; `src/pages/student/StudentApplicationDetailsPage.tsx:360-410`; `src/admin/admissions/lib/admissionTimeline.ts`.

### d. Direct admission and special cases

**Status: PARTIAL**

Walk-in/manual application entry, direct decisions, direct offers and manual activation invitation actions are implemented. International applicant details are implemented on the applicant side and admin has an international details panel.

Quota, transfer/lateral entry and foreign applicant-specific admin workflows are not complete dedicated screens.

Evidence: `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:1903-2190,2393-2516`; `src/admin/admissions/AdminInternationalDetailsPanel.tsx`; `src/pages/student/InternationalApplicationPage.tsx:1-170`; `src/services/internationalAdmissionsService.ts:1-70`.

### e. Fees

**Status: PARTIAL**

The frontend has legacy application vouchers, bank instructions, simulated development card payments and bank receipt upload. It also has an admin fee-verification screen.

Modern applicant challans, receipts, reconciliation, seat-confirmation challans, enrollment invoice preview/create and fee status are not wired. The demo card is explicitly presentation-only and is also described as "accepted automatically" in UI copy, while its backend endpoint is legacy.

Evidence: `src/pages/student/admission/AdmissionBankPaymentPage.tsx:1-202`; `src/pages/student/admission/Step7SubmitApplicationPage.tsx:128-145`; `src/services/studentAdmissionService.ts:40-88`; `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:2940-3000`.

### f. Scholarships and refunds

**Status: PARTIAL**

Scholarship scheme CRUD/lifecycle and application/award review are implemented, and applicant-facing scholarship eligibility/application UI exists. Refund configuration/request UI is incomplete or placeholder-oriented in the admin workspace.

Evidence: `src/admin/admissions/AdminScholarshipsPage.tsx:54-322`; `src/pages/student/ApplicantScholarshipsPanel.tsx:1-100`; `src/services/studentAdmissionService.ts`/`src/shared/api/endpoints.ts` applicant scholarship endpoint entries.

Refund calls exist in endpoint registry and legacy code references, but no complete dedicated validated refund workflow screen was found.

Evidence: `src/shared/api/endpoints.ts:341-357`; `src/admin/admissions/AdminAdmissionWorkspacePage.tsx` contains refund/adjustment placeholders or legacy tabs. Exact live refund implementation: not found - please verify.

### g. Student activation and hand-over

**Status: PARTIAL**

Admin enrollment list/approve/reject and activation summary UI exist. Student activation is implemented via a legacy activation page, and the admin can create manual activation invitations.

No frontend uses Student ID format management, academic batch/section preview, enrollment blockers, bulk enrollment or undo enrollment. SIS hand-over visibility is limited to student status/records in separate SIS screens.

Evidence: `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:2622-2770`; `src/pages/student/StudentAccountActivationPage.tsx`; `src/admin/admissions/services/adminAdmissionService.ts:115-175,235-260`.

### h. Notifications and email settings

**Status: MISSING**

Legacy in-app student notifications are available through the applicant/student status details only through general notification services. No admissions-specific template, outbox, retry, resend or email-preference UI was found.

Evidence: `src/routes/paths.ts:177-181` has placeholder settings/SMS entries; `src/admin/admissions/AdminAdmissionWorkspacePage.tsx` has no template/outbox screen. `not found - please verify` a frontend use of `admissionEmailOutbox`.

### i. Admin tooling

**Status: PARTIAL**

The admin admissions workspace has overview, application queue/detail, manual entry, sessions, offers, enrollments, payment verification, inquiries, letters and settings tabs. It loads some dashboard data and performs list/review actions.

Dedicated admissions reports/export, dashboard real action queue, modern sidebar badges, CSV export and audit timeline are not complete. The general access audit page is separate and not integrated as an admissions audit trail.

Evidence: `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:288-520,2940-3125`; `src/admin/access/AdminAccessAuditLogPage.tsx`; `src/shared/api/endpoints.ts:358-359`.

## 3. Backend coverage matrix

The matrix is grouped to cover the backend route inventory in `admission_report.md`. "Used" means a frontend call or navigation component can be traced to the backend path. "Unused" means no frontend call was found.

### Applicant auth

| Backend endpoint | Frontend usage |
|---|---|
| POST `/api/v1/applicant/register` | **Not used.** Frontend uses legacy POST `/api/v1/admission/register` in `src/services/authService.ts:25` |
| POST `/api/v1/applicant/otp/verify` | Not used |
| POST `/api/v1/applicant/otp/resend` | Not used |
| POST `/api/v1/applicant/login` | Not used. Frontend uses legacy `/api/v1/admission/login` |
| POST `/api/v1/applicant/refresh` | Not used |
| POST `/api/v1/applicant/logout` | Not used |
| POST `/api/v1/applicant/forgot-password` | Not used; forgot password link goes to Contact page |
| POST `/api/v1/applicant/reset-password` | Not used |
| POST `/api/v1/applicant/change-password` | Not used |
| GET/PATCH `/api/v1/applicant/profile` | Not used |
| POST `/api/v1/applicant/delete-account-request` | Not used |

Legacy applicant auth calls that do exist:

| Frontend call | Backend |
|---|---|
| `loginAdmission` → POST `/api/v1/admission/login` | `src/modules/auth/accounts/routes/authRoutes.ts:15` exists |
| `registerAdmission` → POST `/api/v1/admission/register` | `src/modules/auth/accounts/routes/authRoutes.ts:14` exists |
| `getCurrentAdmission` → GET `/api/v1/admission/me` | `src/modules/auth/accounts/routes/authRoutes.ts:25` exists |

### Applicant applications and experience

| Backend endpoint | Frontend usage |
|---|---|
| GET `/api/v1/applicant/cycles` | Not used |
| GET `/api/v1/applicant/cycles/:cycleId/form-definition` | Not used |
| GET/POST `/api/v1/applicant/applications` | Not used. Frontend uses legacy `/api/v1/student/applications` |
| GET `/api/v1/applicant/applications/:id` | Not used |
| PATCH `/api/v1/applicant/applications/:id/sections/:section` | Not used |
| PUT `/api/v1/applicant/applications/:id/preferences` | Not used |
| POST/PATCH/DELETE `/education-records` | Not used |
| POST `/documents` | Not used. Frontend uses legacy `/student/applications/:id/documents` |
| POST `/submit` | Not used. Frontend uses legacy `/student/applications/:id/submit` |
| POST `/withdraw` | No frontend |
| `/applicant/inquiries` | No frontend |
| `/applicant/public/results` | No frontend |
| Payment/challan/receipt endpoints under `/applicant` | No frontend |
| Tracking/roll-slip/result/merit endpoints under `/applicant` | No frontend |
| Offer get/letter/accept/decline/confirm-seat endpoints under `/applicant` | No frontend. Legacy student offer endpoints are used |
| Enrollment status under `/applicant/applications/:id/enrollment` | No frontend |
| Grievance endpoints under `/applicant` | No frontend |
| `/applicant/notification-preferences` | No frontend |

Legacy used applicant endpoints:

| Frontend function | Backend endpoint |
|---|---|
| `getAdmissionOptions` | GET `/api/v1/student/admission/options` |
| `getMyApplications` | GET `/api/v1/student/applications` |
| `getApplication` | GET `/api/v1/student/applications/:id` |
| `getApplicationProgress` | GET `/api/v1/student/applications/:id/progress` |
| `saveApplicationDraft` | POST `/api/v1/student/applications/draft` |
| `uploadApplicationDocument` | POST `/api/v1/student/applications/:id/documents` |
| `submitApplication` | POST `/api/v1/student/applications/:id/submit` |
| `getApplicationPayments` | GET `/api/v1/student/applications/:id/payments` |
| `getApplicationVouchers` | GET `/api/v1/student/applications/:id/vouchers` |
| `submitBankPaymentEvidence` | POST `/api/v1/student/applications/:id/bank-payment-evidence` |
| `simulateAdmissionCardPayment` | POST `/api/v1/student/applications/:id/simulated-card-payment` |
| `getMyAdmissionOffers` | GET `/api/v1/student/offers` |
| `respondToAdmissionOffer` | POST `/api/v1/student/offers/:offerId/respond` |
| `requestEnrollment` | POST `/api/v1/student/offers/:offerId/enrollment` |
| `activateStudentAccount` | POST `/api/v1/student/enrollment/activate-account` |
| `getMyEnrollment` | GET `/api/v1/student/enrollment` |
| `getAdmissionBankInstructions` | GET `/api/v1/admission/bank-instructions` |

### Public and catalog

| Backend endpoint | Frontend usage |
|---|---|
| GET `/api/v1/admission/options` | Used in `src/pages/public/AdmissionsPage.tsx` via `getPublicAdmissionOptions` |
| POST `/api/v1/admission/inquiries` | Public admissions no direct frontend submission; public programme lead uses `/public/program-leads`, which differs from admission inquiry |
| POST `/api/v1/admission/activate-manual-applicant` | `src/services/studentAdmissionService.ts:activateManualApplicant`, but no visible activation page route matching this endpoint was found |
| GET `/api/v1/public/admission-advertisements` | Used in `AdmissionsPage` |
| GET `/api/v1/public/admission-advertisements/:id` | No frontend detail call found |
| GET `/api/v1/public/walk-in-centers` | Used in `AdmissionsPage` |
| Public catalogue `/api/v1/public/programs*` | Used by catalogue/program detail |
| `/api/v1/public/scholarships` | Used by public scholarships page |

### Admin setup, cycles and quotas

| Backend endpoint | Frontend usage |
|---|---|
| `/admin/admissions/lookups`, `/cycles` and cycle list/get/create/update/delete/open/close/transition/clone | No direct frontend usage found. Legacy `/admin/admission-sessions` is used instead |
| `/admin/admissions/cycles/:id/seat-summary` | No frontend |
| `/admin/admissions/cycles/:id/readiness` | No frontend |
| `/admin/admissions/quota-types*` | No frontend |
| `/admin/admissions/program-seats*` | No frontend |
| `/admin/admissions/cycles/:cycleId/program-seats/:programId` | No frontend |
| `/admin/admissions/offerings/:offeringId/quotas` | Endpoint registry but no working service call found; setup route is retired in backend |
| `/admin/admissions/offerings/:offeringId/seats` | No frontend; legacy registry entry exists |

### Eligibility and merit

| Backend endpoint | Frontend usage |
|---|---|
| All `/eligibility/rule-sets*` endpoints | No frontend |
| POST `/applications/:id/eligibility/evaluate` and GET eligibility | No frontend |
| `/merit-formulas*` | No frontend |
| `/merit-runs*`, cutoffs, compare, export and merit position | No frontend |

### Applicants, applications and documents

| Backend endpoint | Frontend usage |
|---|---|
| `/admin/admissions/applicants*` | No dedicated frontend call in the admissions workspace |
| GET/GET export/PATCH/PUT/PATCH timeline `/admin/admissions/applications*` | List/detail/edit actions in `AdminAdmissionWorkspacePage` use legacy `/admin/admissions/applications` and application detail/action endpoints |
| `/applications/:id/submit,under-scrutiny,correction-required,resubmit,verified,rejected,withdrawn,reopen` | Dynamic `applicationAction` is used for actions; exact target coverage is determined in component action mapping |
| Bulk verify/reject | No frontend call found |
| `/documents/scrutiny*`, versions, assign, accept/reject/request resubmission, bulk accept, signed download | Legacy `runReviewCommand/document` and direct document URL exist for verify/reject; modern scrutiny routes are unused |
| `/leads*` | Admin admissions inquiries use `/admin/admissions/inquiries`, not modern `/leads` routes |

### Tests, marks and interviews

| Backend endpoint family | Frontend usage |
|---|---|
| `/admin/admissions/tests*` | No frontend |
| `/test-sessions*`, venues, allocation, candidates and roll slips | No frontend |
| `/marks-grid`, entry1/2, mismatch, verify, lock, amendments, import, publish, statistics | No frontend |
| `/interviews/shortlist`, rounds, slots, scores, lock/amendments | No frontend |

### Merit, offers, waitlist and letters

| Backend endpoint family | Frontend usage |
|---|---|
| `/admin/admissions/merit-runs*` | No frontend |
| `/admin/admissions/offers*` | Legacy `getAdminAdmissionOffers`, direct issue and withdraw are used |
| `/admin/admissions/applications/:id/letters` | Legacy endpoint registry and student letters exist but no complete modern letter workflow screen |
| `/admin/admissions/waitlist*`, `/seat-ledger*` | No frontend |
| `/admin/admissions/letters*` | Placeholder Offer Letters tab only |

### Payments, enrollment and scholarships

| Backend endpoint | Frontend usage |
|---|---|
| Modern `/admin/admissions/payments*` and challan routes | Legacy admin payment verify/reject and legacy student voucher/evidence routes are used |
| Refund routes `/refunds*` | No complete frontend |
| `/payments/admissions/webhook` | Never called from frontend |
| `/enrollment-fee*` and deferments | No frontend |
| `/enrollment/list`, blockers, preview, enroll/bulk/undo | Legacy admin approve/reject enrollment calls are used; modern blockers/preview/bulk/undo are unused |
| `/scholarship-schemes*` | Used in `AdminScholarshipsPage` |
| `/scholarship-applications*` and award endpoints | Used in `AdminScholarshipsPage` and applicant panel |

### Grievances, reports, dashboard

| Backend endpoint | Frontend usage |
|---|---|
| `/admin/admissions/grievances*` | No frontend |
| `/admin/admissions/reports/:name` and export | Endpoint registry exists; no admissions report/workflow screen |
| `/admin/admissions/dashboard` | Legacy `getAdminDashboard` uses `/api/v1/admin/dashboard`, not `/admin/admissions/dashboard` |
| `/admin/admissions/sidebar-badges` | No frontend |

### Advertisements and configuration

| Backend endpoint | Frontend usage |
|---|---|
| `/public/admission-advertisements*` | Used |
| `/public/walk-in-centers` | Used |
| `/admin/admission-advertisements*` | Used in `AdmissionAdvertisementsPage` |
| `/admin/walk-in-centers*` | No dedicated page call found |
| `/admin/admissions/settings` | Used in legacy settings tab |
| `/admin/fee-heads*`, `/exchange-rates*`, `/fee-structures*`, `/installment-plans*`, `/fee-sponsors*` | No complete admissions fee configuration UI |
| `/admin/scholarship-schemes*` | Used |
| `/admin/refund-policies*` | No frontend |
| `/admin/student-id-formats*` | No frontend |

### Legacy and SIS endpoints

The frontend uses some legacy routes directly:

- `/api/v1/admission/register`, `/login`, `/me`
- `/api/v1/student/admission/options`, `/student/applications*`, `/student/offers*`, `/student/enrollment*`
- `/api/v1/admin/admissions/applications*`, `directDecision`, `issueOffer`, `withdrawOffer`, `enrollments*`
- `/api/v1/admin/admissions/bank-instructions`, inquires, settings, scholarships
- `/api/v1/admin/students*` for SIS screens

Unusable or broken frontend registry endpoints:

| Frontend call | Verdict |
|---|---|
| `/api/v1/admin/admission-sessions` and `/admin/admission-sessions/:id/programs/:offeringId` | Backend inventory does not contain these admin routes; likely broken contract |
| `/api/v1/admin/admissions/application-assessments/fee endpoints` and several legacy endpoints in `shared/api/endpoints.ts:348-357` | No backend route match found in admissions inventory |
| `/api/v1/admin/admissions/duplicate-flags`, `/student-records`, `/student-ids` | No exact backend route match found |

### Frontend calls to endpoints that do not exist

Confirmed broken/mismatched registry entries:

1. `endpoints.admin.admissionSessions`, `admissionSession`, `admissionSessionProgram` call `/admin/admission-sessions*`. No exact backend route was found; modern backend routes use `/admin/admissions/cycles*` and `/admin/admissions/cycles/:cycleId/program-seats*`.
2. `endpoints.admin.applicationAssessments`, `assessmentIssue`, `applicationFees`, `applicationDeferrals`, `creditTransfer`, `withdrawals`, `refunds`, `deferrals`, `studentRecords`, `studentIds`, `duplicateFlags` have no exact backend inventory match. They are registered but static usage is uncertain.
3. Frontend offer record type in `studentAdmissionService.ts` does not include modern `ACCEPTED_PENDING_FEE` status and has no seat fee challan fields. Shape mismatch.
4. Frontend application draft type is legacy (`admissionSessionId`, `programAdmissionSessionId`, `profile`, `guardian`, `academics`) and does not match the modern `/applicant/applications` section/version routes.
5. Frontend registration payload uses `name/passwordConfirmation/phone`, which differs from modern `/applicant/register` schema (`no passwordConfirmation`, `consent` required, optional `name/nationalIdNumber`).

## 4. Cross-cutting checks

### All backend calls through shared/api

**Verdict: IMPLEMENTED**

The API boundary lint passes: no `fetch`, Axios or `XMLHttpRequest` outside `src/shared/api`. Legacy admissions services use compatibility re-exports that point back to the shared HTTP client. `src/shared/api/httpClient.ts` contains the central transport implementation.

Evidence: `src/services/apiClient.ts:1-10`, `src/services/endpoints.ts:1-2`, `src/shared/api/httpClient.ts:116,196`; lint raw output passed.

### Loading, empty, error and permission states

**Verdict: PARTIAL**

Public admissions and public catalog use loading/error/empty states. Most admin workspace sections also have loading/error/empty text. Permission-denied UI is inconsistent; the admin shell loads group permissions, and the route guard checks role, but individual admissions module tabs do not consistently map backend 403 to a specific permission state.

Evidence: `src/pages/public/AdmissionsPage.tsx:31-33,88-112`; `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:298-520`; `src/admin/layouts/AdminLayout.tsx:31-98`; `src/admin/access/AdminRouteGuard.tsx`.

### Form validation vs backend schemas

**Verdict: PARTIAL**

Registration, international application and step 1 perform client-side validation, but the newer backend `/applicant` schemas are not the contract used by the legacy wizard. `AdmissionStepper` and local Zod schemas cover international details, but field-error mapping is not fully consistent for all backend 422 issues.

Evidence: `src/pages/student/StudentRegisterPage.ts:45-91`; `src/services/internationalAdmissionsService.ts:1-70`; `src/pages/student/admission/Step1ProfileInformationPage.tsx:230-282`; `src/pages/student/admission/Step5DocumentUploadPage.tsx:83-154`.

### Hardcoded/demo data

**Verdict: AT FAULT**

The admissions page is mostly API-backed. The demo card in `AdmissionBankPaymentPage` is explicitly development-only and does not transfer funds, but it is still a demo payment UI. The legacy ERP admissions slice and admin workspace contain static/fake fallback fields or placeholder labels.

Evidence: `src/pages/student/admission/AdmissionBankPaymentPage.tsx:128-180`; `src/apps/campus-erp/store/admissionsSlice.ts`; `src/apps/campus-erp/store/admissionManagementSlice.ts`; placeholder routes in `src/routes/paths.ts:170-181`.

The fixed 4242 demo card number is intentional test data; no real payment credentials are included.

### Route and permission guards

**Verdict: PARTIAL**

Public routes are public. Applicant wizard routes use `ProtectedRoute role="ADMISSION"`. Student portal routes use `ProtectedRoute role="STUDENT"`. Admin admission routes use `ProtectedRoute role="ADMIN"` and the shared `AdminRouteGuard`.

No granular admission permissions are attached to sidebar entries or tabs in `sidebarCatalog.ts` or `AdminAdmissionWorkspacePage`. Individual backend permissions are not represented in the frontend route guard, so unauthorized users may reach UI controls and receive API 403 responses.

Evidence: `src/routes/studentRoutes.tsx:20-62`; `src/admin/routes/AdminRoutes.tsx:72-96`; `src/admin/layouts/AdminLayout.tsx:31-98`; `src/config/sidebarCatalog.ts:admissions group`.

### File upload

**Verdict: IMPLEMENTED**

Applicant document and bank-payment uploads check PDF/JPEG/PNG and 5 MiB, show preview/progress/error states and call the legacy multipart endpoints.

Evidence: `src/pages/student/admission/Step5DocumentUploadPage.tsx:83-154`; `src/pages/student/admission/Step2PhotoSignaturePage.tsx`; `src/pages/student/admission/AdmissionBankPaymentPage.tsx:44-105,193-205`; `src/admin/admissions/services/adminAdmissionService.ts:uploadManualDocument`.

Modern upload content-signature/scanner requirements are not represented because the frontend uses legacy upload endpoints.

### Sensitive data

**Verdict: PARTIAL**

The applicant wizard collects CNIC/B-Form, guardian and address data. Admin applications expose it in the application detail UI. No secret or real personal data is stored in the report.

Document download URLs are built by the shared API client and may use URL query parameters for signed downloads. No raw token or secret was found in static source. No admissions localStorage domain persistence was found.

Evidence: `src/pages/student/admission/Step1ProfileInformationPage.tsx:494-532`; `src/admin/admissions/AdminAdmissionWorkspacePage.tsx:2063,2393`; `src/services/studentAdmissionService.ts:getStudentDocumentUrl`.

No frontend document logs or localStorage admission-domain writes were found.

### Applicant UX

**Verdict: PARTIAL**

The applicant login, registration and wizard use responsive Tailwind classes and labeled fields. Status clarity is improved by application detail and submitted confirmation states. Missing applicant UX includes OTP/reset profile flows, new applicant session refresh/logout, merit and published roll/result pages, modern offer seat fee step and enrollment blockers.

Evidence: `src/pages/student/StudentRegisterPage.tsx`, `src/pages/student/StudentLoginPage.tsx`, `src/pages/student/admission/AdmissionWizard.tsx`, `src/pages/student/StudentApplicationDetailsPage.tsx`.

### Duplicate/dead code

**Verdict: AT FAULT**

The frontend has two admissions architectures:

1. Legacy student/admission services and seven-step wizard.
2. Modern public catalogue/advertisement shared API implementation.

Legacy ERP Redux admissions slices coexist with active Redux/API screens.

Evidence: `src/apps/campus-erp/store/admissionsSlice.ts`, `src/apps/campus-erp/store/admissionManagementSlice.ts`, `src/apps/campus-erp/modules/admissions/AdmissionManagementPage.tsx`; placeholder route constants in `src/routes/paths.ts:170-181`.

No dedicated applicant route tests were found.

### Tests

**Status: PARTIAL**

Existing admissions-related tests:

- `src/modules/academic/catalog/tests/ProgrammeDetailPage.test.tsx`: Apply target, disabled reasons, public lead, slug redirects and public programme filters.
- `src/modules/academic/catalog/tests/catalogApi.test.ts`: public programme/short-course API and Apply URL source cleanup.

No frontend tests were found for:

- applicant registration/login
- applicant wizard
- document upload
- application submission
- legacy offer accept/decline
- bank receipt/demo payment
- international application
- admin application queue/actions
- admissions sessions/seats
- scholarships
- advertisements
- route permission guards
- modern `/api/v1/applicant/*` endpoints

## 5. Summary

### Status counts

| Status | Count |
|---|---:|
| IMPLEMENTED | 3 |
| PARTIAL | 6 |
| MISSING | 1 |
| IRRELEVANT | 0 |
| AT FAULT | 2 |

Feature and cross-cutting items were counted at section level.

### Top 10 priority gaps

| Priority | Gap | Evidence | Suggested fix |
|---|---|---|---|
| 1 | Frontend does not use the modern applicant API. | Legacy `studentAdmissionService.ts` vs `/api/v1/applicant/*` inventory | Migrate wizard/auth/status/payments/offers to applicant APIs |
| 2 | Legacy and modern application models differ. | Draft body vs section/version routes | Introduce typed applicant DTOs and version conflict handling |
| 3 | Admissions admin cannot manage modern cycle/eligibility/merit/seat workflows. | Admin workspace only legacy tabs | Add dedicated workflow screens backed by modern admin endpoints |
| 4 | Broken `/admin/admission-sessions` frontend registry calls. | `src/shared/api/endpoints.ts:293-297` vs backend `/admin/admissions/cycles*` | Replace with cycle/program-seat endpoints and remove legacy URLs |
| 5 | Modern challan/receipt/seat-fee/enrollment invoice UI is missing. | Backend payment and enrollment-fee inventory unused | Add applicant challan, receipt, seat-fee and enrollment invoice views |
| 6 | Waitlist/seat ledger/test/mark/interview/merit screens are missing. | Backend route inventory unused | Add focused admin screens and role-gated routes |
| 7 | Demo bank payment is labeled as a presentation-only development flow. | `AdmissionBankPaymentPage.tsx:128-180` | Keep demo visibly test-only or remove from non-development builds |
| 8 | Admin tab sidebar lacks granular admission permission metadata. | `sidebarCatalog.ts` admissions group no permission fields | Map each tab to backend admission permissions and hide unauthorized controls |
| 9 | Refund and admissions report/export workflows are incomplete. | Report endpoints and refund routes unused | Add report CSV exports and refund request/approval status screens |
| 10 | Admissions-specific frontend test coverage is absent except public catalogue. | No applicant/admin admissions test files found | Add route, API contract and workflow tests |

### Combined backend gap table

| Frontend need | Missing or mismatched endpoint/field | Evidence |
|---|---|---|
| Modern applicant register/login/profile/OTP | `/api/v1/applicant/register`, OTP, profile, refresh/logout/reset | Frontend calls legacy `/admission/*` |
| Modern draft form and correction scope | `/api/v1/applicant/cycles/:id/form-definition`, section PATCH, education/preferences/documents/submit | Frontend uses legacy draft wizard |
| Published tracking/slips/results/merit | `/applicant/applications/:id/tracking`, `/roll-slips`, `/results`, `/merit` | No frontend calls |
| Modern offer letter/accept/decline/seat fee | `/applicant/offers*`, `/confirm-seat-fee`, offer status `ACCEPTED_PENDING_FEE` | Frontend uses legacy offers and record omits modern statuses |
| Enrollment blockers/status | `/applicant/applications/:id/enrollment`, modern `/enrollment-blockers`, preview/bulk/undo | No modern frontend usage |
| Modern challans and receipts | `/applicant/payments`, `/challans/:id/pdf`, `/payments/:id/receipt.pdf` | Legacy voucher/payment UI only |
| Modern cycle/seat configuration | `/admin/admissions/cycles*`, quota/program seat endpoints | Frontend calls nonexistent `/admin/admission-sessions*` |
| Merit/ranking | `/admin/admissions/merit-runs*`, cutoff, export, applicant position | No frontend |
| Conditions/test/interview/marks | `/applications/:id/conditions*`, test/marks/interview routes | No frontend |
| Waitlist/seat ledger/letters | `/waitlist*`, `/seat-ledger*`, `/letters*` | Only placeholder letters tab |
| Modern payment reconciliation and fines | `/admin/admissions/payments*`, challan, reconcile, fine routes | Legacy payment verify/reject only |
| Grievances/reports/dashboard | `/admin/admissions/grievances*`, reports, modern dashboard/badges | No frontend or legacy dashboard mismatch |
| Fee structures and student-ID formats | `/admin/fee-*`, `/admin/student-id-formats*` | No complete frontend |

## 6. Open questions

1. Is the legacy `/admission` and `/student/applications` API intentionally permanent, or will frontend migration target `/applicant` only?
2. Should `/admin/admission-sessions` legacy calls be treated as broken and replaced by `/admin/admissions/cycles`/seat endpoints?
3. Which admissions tab placeholders are in active scope, and can route constants be removed or replaced?
4. Is demo-card payment only for local presentation, or should it remain available in any production build?
5. Which admission permissions should protect each sidebar tab and mutation action?
6. Are applicant status tracking and offer handling intended to use legacy or modern backend fields and enums?
7. Is there an approved scanner/provider contract for the frontend to expose scan status?
8. Which reports and CSV exports are required from the 13 modern admission report names?
9. Is enrollment invoice and installment-plan UI required in this frontend milestone?
10. Should the frontend keep or remove the legacy ERP Redux admission slices?

## Appendix: raw validation output

### Build

```text
npm notice run northbridge-university-frontend@1.0.0 build
npm notice run tsc --noEmit && vite build
src/admin/academic/AcademicDesignPage.tsx(13,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicDesignPage.tsx(21,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicDesignPage.tsx(29,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicDesignPage.tsx(489,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicDesignPage.tsx(493,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicDesignPage.tsx(497,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicResourcePage.tsx(15,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicResourcePage.tsx(17,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicResourcePage.tsx(19,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicResourcePage.tsx(54,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicResourcePage.tsx(56,1): error TS1185: Merge conflict marker encountered.
src/admin/academic/AcademicResourcePage.tsx(60,1): error TS1185: Merge conflict marker encountered.
src/shared/api/endpoints.ts(534,1): error TS1185: Merge conflict marker encountered.
src/shared/api/endpoints.ts(546,1): error TS1185: Merge conflict marker encountered.
src/shared/api/endpoints.ts(568,1): error TS1185: Merge conflict marker encountered.
```

Exit status: 2.

### Lint/API boundary

```text
npm notice run northbridge-university-frontend@1.0.0 lint
npm notice run node scripts/check-api-boundary.mjs
API boundary check passed: no fetch/axios/XMLHttpRequest outside src/shared/api.
```

Exit status: 0.

### Test suite

```text
npm notice run northbridge-university-frontend@1.0.0 test
npm notice run vitest run --run

 Test Files 20 failed | 5 passed (25)
 Tests 9 passed (9)

20 suites failed to transform because src/shared/api/endpoints.ts and academic page files contain merge conflict markers.
```
