# Contracts & Service Management Module

Frontend-only React + TypeScript module for a university HRMS. It includes ten responsive page components, shared types, fictional sample data, and reusable UI helpers.

## Stack
- React + TypeScript
- Tailwind CSS
- React Router
- lucide-react

## Install
```bash
npm install lucide-react react-router-dom
```
Skip packages already present in the host project.

## Folder placement
Copy the module into:
`src/features/contracts-service/`

```text
src/features/contracts-service/
  ContractsShared.tsx
  index.ts
  mockData.ts
  types.ts
  pages/
    ContractsDashboardPage.tsx
    ContractsListPage.tsx
    CreateContractPage.tsx
    ContractDetailsPage.tsx
    ContractTemplatesPage.tsx
    ContractRenewalsPage.tsx
    ServiceHistoryPage.tsx
    ContractDocumentsPage.tsx
    ProbationReviewsPage.tsx
    ContractReportsPage.tsx
```

## Suggested routes
```tsx
<Route path="/contracts" element={<ContractsDashboardPage />} />
<Route path="/contracts/list" element={<ContractsListPage />} />
<Route path="/contracts/new" element={<CreateContractPage />} />
<Route path="/contracts/:id" element={<ContractDetailsPage />} />
<Route path="/contracts/templates" element={<ContractTemplatesPage />} />
<Route path="/contracts/renewals" element={<ContractRenewalsPage />} />
<Route path="/contracts/service-history" element={<ServiceHistoryPage />} />
<Route path="/contracts/documents" element={<ContractDocumentsPage />} />
<Route path="/contracts/probation" element={<ProbationReviewsPage />} />
<Route path="/contracts/reports" element={<ContractReportsPage />} />
```

For the dynamic `/contracts/:id` route, ensure `/contracts/new`, `/contracts/list`, `/contracts/templates`, and other static paths are correctly prioritized by your router configuration. React Router v6 ranks static paths above dynamic paths.

## Pages
1. Contracts Dashboard
2. Employment Contracts List
3. Create Employment Contract
4. Contract Details
5. Contract Templates
6. Contract Renewals
7. Service History
8. Contract Documents
9. Probation Reviews
10. Contracts & Service Reports

## Demo interactions
- Search and filter contract records.
- Create a contract draft preview.
- Add template metadata and change template status.
- Review renewal requests and change their local status.
- Add contract document metadata and verify/reject pending entries.
- Filter service history and export CSV.
- Record local probation outcomes.
- Filter and export contract reports.

## Important limitations
- Employee names, IDs, salaries, contracts, dates, and service records are fictional demo data.
- No backend, database, e-signature, document storage, authentication, permissions, or legal approval workflow is included.
- Most changes are local component state and reset on page reload.
- Contract creation only previews form input; it does not create a persistent contract or produce a legal document.
- Document entries store metadata only; there is no binary upload or file download.
- Renewal and probation decisions do not synchronize with the contract list or employee records.
- Service history is read-only sample data.
- Contract templates are metadata records, not legally reviewed template files.
- All employment terms must be reviewed by qualified HR and legal professionals before real use.

## Production integration checklist
- Link contracts to canonical employee records and position history.
- Add versioned contract documents, secure storage, and e-signature integration.
- Implement role-based review, approval, and signing workflows.
- Add renewal reminders, probation schedules, and escalation rules.
- Persist effective-dated contract changes and immutable service history.
- Add audit trails, notifications, document retention, and access controls.
- Validate contract language and local employment-law compliance.
- Run host project TypeScript checks, tests, and production build after integration.
