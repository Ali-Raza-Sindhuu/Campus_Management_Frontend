# Attendance & Leave Management Module

A frontend-only React + TypeScript module for a university HRMS. It includes ten responsive page components, shared types, fictional mock data, and reusable UI helpers.

## Stack
- React + TypeScript
- Tailwind CSS
- React Router
- lucide-react

## Installation
```bash
npm install lucide-react react-router-dom
```
If these packages already exist in the host project, no installation is needed.

## Folder placement
Copy the `Attendance_Leave_Module` contents into:
`src/features/attendance-leave/`

Expected structure:
```text
src/features/attendance-leave/
  AttendanceShared.tsx
  index.ts
  mockData.ts
  types.ts
  pages/
    AttendanceDashboardPage.tsx
    DailyAttendancePage.tsx
    AttendanceRecordsPage.tsx
    AttendanceRegularizationPage.tsx
    ShiftManagementPage.tsx
    LeavePoliciesPage.tsx
    LeaveApplicationsPage.tsx
    LeaveApplicationDetailsPage.tsx
    LeaveBalancesPage.tsx
    AttendanceLeaveReportsPage.tsx
```

## Suggested routes
```tsx
<Route path="/attendance" element={<AttendanceDashboardPage />} />
<Route path="/attendance/daily" element={<DailyAttendancePage />} />
<Route path="/attendance/records" element={<AttendanceRecordsPage />} />
<Route path="/attendance/regularization" element={<AttendanceRegularizationPage />} />
<Route path="/attendance/shifts" element={<ShiftManagementPage />} />
<Route path="/leave/policies" element={<LeavePoliciesPage />} />
<Route path="/leave/applications" element={<LeaveApplicationsPage />} />
<Route path="/leave/applications/:id" element={<LeaveApplicationDetailsPage />} />
<Route path="/leave/balances" element={<LeaveBalancesPage />} />
<Route path="/attendance/reports" element={<AttendanceLeaveReportsPage />} />
```

Import the components from `src/features/attendance-leave` or from their individual page files. Place static routes before broad dynamic routes where appropriate.

## Pages
1. Attendance Dashboard
2. Daily Attendance
3. Attendance Records
4. Attendance Regularization
5. Shift Management
6. Leave Types & Policies
7. Leave Applications
8. Leave Application Details
9. Leave Balances
10. Attendance & Leave Reports

## Demo interactions
- Search and filter attendance records and leave requests.
- Submit an in-memory attendance correction request.
- Approve or reject correction requests in local component state.
- Add shift definitions and toggle their active state.
- Add leave policies in local component state.
- Review leave applications and change a decision in local component state.
- Filter leave balances and export CSV reports.

## Important limitations
- All names, employee IDs, attendance, leave records, and policies are fictional demonstration data.
- No backend, database, authentication, role permissions, or real employee directory connection is included.
- Most actions update local component state only and reset on page reload.
- Leave application decision changes are local to the details page and do not synchronize back to the list or balance data.
- The leave policy page is a demonstration editor; it does not implement policy versioning or effective dates.
- Shift assignment to employees and attendance-device integration are not implemented.
- CSV exports contain only the currently loaded demo data.
- Business rules such as weekends, holidays, half-day calculations, overlapping leave, entitlement proration, and approval hierarchy must be validated against the university's actual HR policies before production use.

## Integration checklist
- Add routes and sidebar navigation in the host app.
- Replace mock data with shared employee and HRMS state.
- Connect attendance capture and leave workflows to backend APIs.
- Enforce server-side approval permissions and leave balance calculations.
- Add audit logs, notifications, validation, and automated tests.
- Run the host project's typecheck and production build after integration.
