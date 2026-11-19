# Payroll & Compensation Module

Frontend-only demonstration package for a university HRMS. Includes ten responsive React + TypeScript page components, shared types, fictional payroll data, and reusable UI helpers.

## Stack
- React + TypeScript
- Tailwind CSS
- React Router
- lucide-react

## Install
```bash
npm install lucide-react react-router-dom
```
Skip packages already installed in your host project.

## Place files
Copy this module into:
`src/features/payroll/`

```text
src/features/payroll/
  PayrollShared.tsx
  index.ts
  mockData.ts
  types.ts
  pages/
    PayrollDashboardPage.tsx
    PayrollRunsPage.tsx
    CreatePayrollRunPage.tsx
    PayrollRunDetailsPage.tsx
    SalaryStructuresPage.tsx
    EmployeeCompensationPage.tsx
    PayrollComponentsPage.tsx
    PayslipsPage.tsx
    TaxStatutoryPage.tsx
    PayrollReportsPage.tsx
```

## Suggested routes
```tsx
<Route path="/payroll" element={<PayrollDashboardPage />} />
<Route path="/payroll/runs" element={<PayrollRunsPage />} />
<Route path="/payroll/runs/new" element={<CreatePayrollRunPage />} />
<Route path="/payroll/runs/:id" element={<PayrollRunDetailsPage />} />
<Route path="/payroll/salary-structures" element={<SalaryStructuresPage />} />
<Route path="/payroll/compensation" element={<EmployeeCompensationPage />} />
<Route path="/payroll/components" element={<PayrollComponentsPage />} />
<Route path="/payroll/payslips" element={<PayslipsPage />} />
<Route path="/payroll/tax" element={<TaxStatutoryPage />} />
<Route path="/payroll/reports" element={<PayrollReportsPage />} />
```

## Pages
1. Payroll Dashboard
2. Payroll Runs
3. Create Payroll Run
4. Payroll Run Details
5. Salary Structures
6. Employee Compensation
7. Allowances & Deductions
8. Payslips
9. Tax & Statutory Settings
10. Payroll Reports

## Demo functionality
- Search/filter payroll runs, employee compensation, and payslips.
- Create a draft payroll configuration preview.
- Add salary structures and toggle active state.
- Add payroll components and toggle active state.
- Add tax/statutory rule examples and toggle active state.
- Export payslip and payroll report CSV files.
- Print from the payslips page using the browser print dialog.

## Important limitations
- All employee names, salaries, IDs, and payroll figures are fictional demonstration data.
- No backend, database, authentication, role permissions, bank integration, or actual payroll processing is included.
- Most edits are local component state and reset on page reload.
- The create payroll page intentionally does not persist or calculate a payroll run.
- Tax/statutory sample rates and thresholds are not verified legal guidance and must not be used for real payroll calculations.
- No statutory tax slabs, social security, pension, provident fund employer matching, arrears, overtime, bonuses, loans, garnishments, or retroactive adjustments are fully implemented.
- Salary structures and employee compensation are not synchronized automatically.
- CSV exports include only the sample records loaded by the frontend.

## Production integration checklist
- Connect employee records to the shared Employee Management module.
- Define institution-approved compensation structures and effective-dated salary history.
- Integrate approved attendance, leave, overtime, and unpaid absence calculations.
- Implement server-side payroll calculations using decimal-safe money arithmetic.
- Add payroll approval workflow, segregation of duties, audit logs, and role-based access.
- Validate current tax and statutory obligations with qualified local professionals.
- Integrate secure bank disbursement and payment reconciliation.
- Generate secure downloadable payslips and protect salary data.
- Add automated tests for calculation edge cases and run the host project's typecheck/build.
