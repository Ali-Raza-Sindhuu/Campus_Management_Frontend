# Faculty Management Module

Frontend-only React + TypeScript + Tailwind module using Lucide icons and React Router. It contains demonstration records and local component state. No backend, database, or persistent shared store is connected.

## Included pages

1. Faculty Directory
2. Faculty Profile
3. Add Faculty Member
4. Edit Faculty Profile
5. Academic Qualifications
6. Specializations & Research Interests
7. Publications & Research
8. Teaching Assignments
9. Faculty Workload
10. Faculty Promotions & Academic Rank

## Folder placement

Copy the `faculty` folder into `src/features/` so the structure becomes:

```text
src/features/faculty/
  FacultyShared.tsx
  mockData.ts
  types.ts
  index.ts
  pages/
    FacultyDirectoryPage.tsx
    FacultyProfilePage.tsx
    FacultyFormPage.tsx
    AcademicQualificationsPage.tsx
    ResearchInterestsPage.tsx
    PublicationsResearchPage.tsx
    TeachingAssignmentsPage.tsx
    FacultyWorkloadPage.tsx
    FacultyPromotionsPage.tsx
```

The `FacultyDirectoryPage.tsx` in this bundle is the shared-data version and replaces the earlier standalone directory component.

## Suggested React Router routes

```tsx
<Route path="/faculty" element={<FacultyDirectoryPage />} />
<Route path="/faculty/new" element={<FacultyFormPage mode="create" />} />
<Route path="/faculty/:id" element={<FacultyProfilePage />} />
<Route path="/faculty/:id/edit" element={<FacultyFormPage mode="edit" />} />
<Route path="/faculty/qualifications" element={<AcademicQualificationsPage />} />
<Route path="/faculty/research-interests" element={<ResearchInterestsPage />} />
<Route path="/faculty/publications" element={<PublicationsResearchPage />} />
<Route path="/faculty/teaching-assignments" element={<TeachingAssignmentsPage />} />
<Route path="/faculty/workload" element={<FacultyWorkloadPage />} />
<Route path="/faculty/promotions" element={<FacultyPromotionsPage />} />
```

Put the static routes (such as `/faculty/new`, `/faculty/qualifications`, and `/faculty/workload`) before `/faculty/:id`, or use route ranking as supported by your router. React Router v6 ranks static routes ahead of dynamic routes.

## Dependencies

Expected project dependencies:

- `react`
- `react-router-dom`
- `lucide-react`
- Tailwind CSS configured in the host project

No extra npm package is required.

## Employee Management relationship

`FacultyMember.employeeId` is the intended link to the central Employee Management record. The sample employee IDs are mock references only. In production, replace the arrays in `mockData.ts` with API/store data and validate that each faculty member is linked to an existing employee. Avoid maintaining a second copy of personal or employment information in the faculty module.

## Demo limitations to address during integration

- Most create/delete interactions update local component state only.
- The Add/Edit Faculty form validates required fields in the browser but does not persist or update the directory.
- Qualification, research, publication, teaching, and promotion pages have independent local state.
- Workload totals are derived from teaching assignment hours only.
- Approval workflows, audit history, document verification, permissions, and backend validation are not implemented.
- Sample names, emails, employee IDs, research titles, and metrics are fictional demonstration data.

Run the host project's TypeScript check and production build after integration. Adjust imports and routes to match the existing app shell.
