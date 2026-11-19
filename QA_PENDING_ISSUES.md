# QA_PENDING_ISSUES.md — NorthBridge University CMS
**QA Engineering Log:** Pending Defects, Technical Debt & Architectural Constraints  
**Date:** 2026-11-18  
**Audit Scope:** Full Application Stack (Frontend, Backend, Database, Cloud Integrations)

---

## 1. High Priority & Blocked Integrations

### ISSUE-001 — Backend MySQL Database & Express API Offline (BLOCKED)
- **Severity:** High / Architectural
- **Impact Area:** Real persistence, database transactions, multi-user concurrency
- **Status:** 🚫 BLOCKED
- **Description:** The system is currently executing in frontend standalone demo mode (`isDemoMode = true`, `dataMode = 'demo'`). The backend Express server (port 8000) and MySQL database (port 3306) are not currently running in this environment.
- **Consequence:** All data creations (Faculties, Departments, Programs, Students, Fee Vouchers, Payments) persist solely inside browser `localStorage` under `northbridge-campus-erp-standalone-v1` and related keys. Clearing browser cache resets the application to seed state.
- **Resolution Path:** When the server infrastructure is deployed, start MySQL service, run database migrations/seeds (`sequelize db:migrate`), start the Express API (`npm run dev:server`), and configure `VITE_API_URL` to transition from demo mode to live API mode.

---

### ISSUE-002 — Binary File Storage & Document Processing
- **Severity:** Medium
- **Impact Area:** Admission documents, student assignment uploads, employee contracts
- **Status:** ⚠️ Architectural Limitation (By Design in Demo)
- **Description:** When an applicant or student attaches documents (e.g., `matric_certificate.pdf`, `assignment_code.zip`), the application stores only the filename strings in Redux state rather than uploading multipart binary files to an object storage provider (e.g., AWS S3, Cloudflare R2, or local disk storage).
- **Consequence:** Files cannot be downloaded back or inspected in their true binary form from other browser sessions.
- **Resolution Path:** Implement a multipart file upload endpoint (`POST /api/upload`) with multer on the Express backend, backed by secure S3-compatible cloud storage.

---

### ISSUE-003 — Real-Time Payment Gateway & Bank API Integration
- **Severity:** Medium
- **Impact Area:** Finance Module, Student Portal Fees
- **Status:** ⚠️ Feature Boundary (Illustrative Workflow)
- **Description:** The payment verification workflow is simulated via manual staff audit (entering bank deposit reference, then verifying the claim). There is no live payment gateway (1Link, Stripe, JazzCash, EasyPaisa) connected.
- **Consequence:** Online automated payment reconciliation cannot be validated against a live banking switch.
- **Resolution Path:** Integrate webhook listeners for live payment gateway notifications to automatically mark vouchers as paid upon transaction confirmation.

---

## 2. Code Optimization & Technical Debt

### ISSUE-004 — Bundle Size & Code-Splitting Warning
- **Severity:** Low / Performance
- **Impact Area:** Frontend build & initial page load latency
- **Status:** ⚠️ Optimization Recommendation
- **Description:** During `npm run build`, Vite issues a warning:
  ```
  (!) Some chunks are larger than 500 kB after minification.
  dist/assets/index-ChE_qfL5.js    2,440.01 kB │ gzip: 609.39 kB
  ```
- **Consequence:** The main JavaScript chunk contains all modules (ERP, Finance, HRMS, SIS, Operations, Student Portal, Teacher Portal), resulting in a larger initial bundle download.
- **Resolution Path:** Implement route-based lazy loading using `React.lazy()` and `Suspense` in `AppRoutes.tsx`, `AdminRoutes.tsx`, and split vendor chunks in `vite.config.ts`:
  ```ts
  build: {
    rollupOptions: {
      output: {
        manualChunks: {
          vendor: ['react', 'react-dom', 'react-router-dom'],
          redux: ['@reduxjs/toolkit', 'react-redux'],
          icons: ['lucide-react']
        }
      }
    }
  }
  ```

---

### ISSUE-005 — HRMS Submodule Screen Interactivity
- **Severity:** Low
- **Impact Area:** HRMS Deep Sub-screens
- **Status:** ⚠️ Functional Enhancement
- **Description:** Primary HRMS modules (Employee Directory, Faculty Directory, Attendance, Payroll Dashboard) are fully operational with local state. However, certain deep sub-screens (e.g., specific performance evaluation rubrics or interview scheduling forms) render illustrative static tables rather than complete bi-directional CRUD.
- **Resolution Path:** Standardize all 80+ HRMS screens to bind against a unified Redux slice (`hrmsWorkspaceSlice`) following the pattern established in `financeWorkspaceSlice`.

---

### ISSUE-006 — Public Portal & Admin Queue Synchronization
- **Severity:** Low
- **Impact Area:** Public Admissions vs Admin Admission Queue
- **Status:** ℹ️ Architectural Note
- **Description:** Public prospective student admission wizard (`/student/admission`) operates on a separate guest registration state. While submissions reflect in local storage, a unified backend message broker or shared database queue is needed in production to synchronize walk-in, online public, and international applications in real time.

---

## 3. Summary of Defect Closure

| Issue Category | Total Identified | Fixed in Source | Pending External / Backend | Resolution Rate |
|---|---|---|---|---|
| **TypeScript / Build Errors** | 10 | 10 | 0 | **100%** |
| **UI Navigation / Sidebar Defects** | 2 | 2 | 0 | **100%** |
| **Backend & Database Connectivity** | 1 | 0 | 1 (MySQL offline) | N/A (Environment) |
| **External Cloud Services** | 2 | 0 | 2 (S3 & Payments) | N/A (Demo mode) |
| **Performance Optimizations** | 1 | 0 | 1 (Chunk splitting) | Backlog |
