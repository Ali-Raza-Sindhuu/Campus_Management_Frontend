# Performance Management Module

Frontend-only React + TypeScript module for a university HRMS. Includes ten responsive page components, shared types, fictional mock data, and reusable UI helpers.

## Stack
- React + TypeScript
- Tailwind CSS
- React Router
- lucide-react

## Install
```bash
npm install lucide-react react-router-dom
```
Skip packages already installed in the host project.

## Folder placement
Copy the module into:
`src/features/performance/`

```text
src/features/performance/
  PerformanceShared.tsx
  index.ts
  mockData.ts
  types.ts
  pages/
    PerformanceDashboardPage.tsx
    PerformanceCyclesPage.tsx
    CreatePerformanceCyclePage.tsx
    PerformanceReviewsPage.tsx
    PerformanceReviewDetailsPage.tsx
    GoalsManagementPage.tsx
    CompetenciesPage.tsx
    Feedback360Page.tsx
    DevelopmentPlansPage.tsx
    PerformanceReportsPage.tsx
```

## Suggested routes
```tsx
<Route path="/performance" element={<PerformanceDashboardPage />} />
<Route path="/performance/cycles" element={<PerformanceCyclesPage />} />
<Route path="/performance/cycles/new" element={<CreatePerformanceCyclePage />} />
<Route path="/performance/reviews" element={<PerformanceReviewsPage />} />
<Route path="/performance/reviews/:id" element={<PerformanceReviewDetailsPage />} />
<Route path="/performance/goals" element={<GoalsManagementPage />} />
<Route path="/performance/competencies" element={<CompetenciesPage />} />
<Route path="/performance/feedback-360" element={<Feedback360Page />} />
<Route path="/performance/development-plans" element={<DevelopmentPlansPage />} />
<Route path="/performance/reports" element={<PerformanceReportsPage />} />
```

## Pages
1. Performance Dashboard
2. Performance Review Cycles
3. Create Performance Cycle
4. Performance Reviews
5. Performance Review Details
6. Goals & Objectives
7. Competency Framework
8. 360-Degree Feedback
9. Individual Development Plans
10. Performance Reports

## Demo interactions
- Review cycle overview and progress visualization.
- Create cycle form preview with stage selection and date validation.
- Search and filter performance reviews.
- Manager assessment form with rating and narrative fields.
- Add goals and update progress using sliders.
- Add competency definitions and inspect total scoring weight.
- Filter multi-source feedback by employee and relationship.
- Add development actions and advance their local status.
- Export review data to CSV.

## Important limitations
- All employee names, IDs, goals, feedback, review ratings, and cycle statistics are fictional demo data.
- No backend, database, authentication, permissions, notifications, or audit history is included.
- Most edits use local component state and reset on reload.
- Review form saves only within the page state; it does not update the review list or cycle completion counts.
- Cycle creation is a preview only and does not enroll employees.
- Goal progress and development plan changes do not persist.
- Confidential feedback is sample content; production access must be restricted by role and policy.
- Competency weights need to be validated to total 100% before use in an actual scoring model.
- No automated calibration, promotion decision, compensation linkage, or performance improvement plan workflow is implemented.

## Production integration checklist
- Link reviews, goals, and development plans to canonical employee records.
- Add role-based self, manager, peer, HR, and calibration permissions.
- Implement configurable review cycles, reminders, escalation, and sign-off.
- Persist weighted scoring and validate competency weights server-side.
- Add secure confidential feedback handling and access auditing.
- Connect approved performance outcomes to promotion and compensation workflows only through authorized policy.
- Add calibration, performance improvement plans, and employee acknowledgement.
- Run host project TypeScript checks, tests, and production build after integration.
