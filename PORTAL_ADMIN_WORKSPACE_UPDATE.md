# NorthBridge Student & Teacher Portal Administration

## What changed
- Student Portal & LMS and Teacher Portal & LMS are now administrator workspaces inside `/admin`.
- Sidebar items point to admin management routes, not `/student/login` or `/teacher/login`.
- Student module dashboard: `/admin/student-lms`
- Teacher module dashboard: `/admin/teacher-lms`
- Each module has a management overview route under its workspace.
- The standalone student and teacher login experiences and their routes were not removed or modified.

## Student modules
Course Management, Assignments, Learning Materials, Attendance, Results & Grades, Timetable, Fees & Payments, Student Records & Profiles.

## Teacher modules
Course Management, Class & Student Roster, Teaching Timetable, Attendance Management, Assignment Management, Submission Review, Quizzes & Examinations, Gradebook & Marks, Learning Materials, Student Progress, Announcements & Messages, Faculty & Teacher Records.

## Data note
Dashboard metrics and sample records are illustrative frontend demo values. They are not live database counts and should be connected to the corresponding backend APIs before operational use.

## Verification
- TypeScript transpile syntax check passed for all four changed TS/TSX files.
- Sidebar has 9 Student Portal links and 13 Teacher Portal links, including each dashboard.
- No Student or Teacher login routes remain in the Admin sidebar.
- Full application build was not run because dependencies are not installed in this workspace.
