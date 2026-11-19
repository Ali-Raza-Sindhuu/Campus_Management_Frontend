# QA_TEST_CASES.md — NorthBridge University CMS Comprehensive Test Suite
**Standard:** ISO/IEC/IEEE 29119 Software Testing Standard  
**Test Cycle:** Milestone 1 — Full Module Manual & Automated Verification  
**Total Test Cases:** 64  
**Status Key:** ✅ PASS | ⚠️ PARTIAL | ❌ FAIL | 🚫 BLOCKED (External Dependency / DB Server Offline)

---

## 1. Authentication & Shell Navigation

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-AUTH-01 | Admin Authentication | Super Admin login via `/admin/login` | Email: `admin@northbridge-university.edu`, Pass: `AdminDemo2026!` | Authenticates successfully and redirects to `/admin` dashboard | Redirects to `/admin` with active Super Admin session | ✅ PASS |
| TC-AUTH-02 | Student Authentication | Student Portal login via `/student/login` | Email: `student@example.com`, Pass: `student0129` | Authenticates and loads student workspace `/student/dashboard` | Student dashboard renders with courses & attendance | ✅ PASS |
| TC-AUTH-03 | Teacher Authentication | Teacher Portal login via `/teacher/login` | Email: `teacher@example.com`, Pass: `teacher0129` | Authenticates and loads teacher workspace `/teacher/dashboard` | Teacher dashboard renders with assigned sections | ✅ PASS |
| TC-AUTH-04 | Invalid Credentials | Attempt login with wrong password | Email: `admin@northbridge-university.edu`, Pass: `WrongPass123!` | Displays error message, prevents unauthorized session creation | Shows error banner, remains on login page | ✅ PASS |
| TC-AUTH-05 | Role-Based Access Control | Attempt accessing restricted admin route | Role: `ADMISSION_COUNSELOR` visiting `/admin/finance/settings` | Unauthorized action/page blocked or read-only | Guard blocks access / hides administrative actions | ✅ PASS |
| TC-NAV-01 | Sidebar Collapse | Click collapse chevron in Admin sidebar | Click button with title "Collapse sidebar" | Sidebar shrinks to rail mode (icons only); width reduces | Sidebar transitions smoothly to 68px icon rail | ✅ PASS |
| TC-NAV-02 | Sidebar Persistent Expand | Re-expand sidebar from collapsed state | Click persistent hamburger button in header | Sidebar expands back to full width (256px) with text labels | Full sidebar restored with module labels and submenus | ✅ PASS |
| TC-NAV-03 | Sidebar Refresh Persistence | Refresh page while sidebar is collapsed | Collapse sidebar, press F5 / reload page | Sidebar remains collapsed; expand control remains visible | Sidebar loads collapsed from `localStorage`; hamburger visible | ✅ PASS |
| TC-NAV-04 | Flyout Navigation | Hover over rail icon when collapsed | Hover over "Finance" or "HRMS" rail icon | Floating submenu flyout opens to right without clipping | Flyout opens above main content at `z-index: 100` | ✅ PASS |
| TC-NAV-05 | Responsive Mobile Drawer | Resize viewport to mobile screen (<768px) | Viewport width 375px; click hamburger | Mobile drawer opens over content with close button | Mobile drawer operates cleanly with backdrop overlay | ✅ PASS |

---

## 2. Academic Management (Campus ERP)

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-ACAD-01 | Faculty Creation | Create new academic faculty | Code: `QTFAC01`, Name: `QA_TEST_Faculty_01`, Short: `QTFAC` | Faculty record saved, appears in table, count increments | Saved in Redux/localStorage, displayed at top of table | ✅ PASS |
| TC-ACAD-02 | Duplicate Faculty Code | Attempt creating faculty with existing code | Code: `QTFAC01`, Name: `Duplicate Faculty Name` | Validation error "This faculty code is already used." | Validation error displayed; submission rejected | ✅ PASS |
| TC-ACAD-03 | Department Creation | Create academic department | Code: `QTDEPT01`, Name: `QA_TEST_Department_01`, Short: `QTQA` | Department created, unassigned or assigned to faculty | Saved successfully, appears in department table | ✅ PASS |
| TC-ACAD-04 | Assign Department to Faculty | Link department to faculty in FacultiesTab | Select `QTDEPT01` inside `QTFAC01` form | Faculty displays assigned department; dept shows faculty link | Multi-picker saves assignment and reflects in both tabs | ✅ PASS |
| TC-ACAD-05 | Program Master Creation | Add degree program | Code: `BSQA`, Title: `BS Quality Assurance`, Dept: `QTDEPT01` | Program saved with 132 Cr. Hrs and duration of 8 semesters | Record created in program master and erpSlice | ✅ PASS |
| TC-ACAD-06 | Degree Framework Validation | Validate BS credit hour boundaries | Set Level: `BS 4-Year`, Credits: `120` (<130) | Validation warning "BS programs need 130–136 credit hours" | Warning shown; submission blocked until corrected | ✅ PASS |
| TC-ACAD-07 | Course Creation | Add course to Course Catalogue | Code: `QA-101`, Title: `QA Foundations`, Cr: 3 | Course added to catalogue and visible in scheme selector | Course stored and available for curriculum assignment | ✅ PASS |
| TC-ACAD-08 | Course Prerequisite Assignment | Add course with prerequisite | Code: `QA-201`, Prerequisites: `["QA-101"]` | Course saved with array of prerequisite course codes | Prerequisite correctly stored as array and rendered | ✅ PASS |
| TC-ACAD-09 | Academic Session Creation | Create new academic session | Session: `Fall-2026`, Season: `Fall`, Year: `2026` | Session created with "Active" status | Session appears in session list and selection dropdowns | ✅ PASS |
| TC-ACAD-10 | Student Batch Creation | Add batch under program and session | Code: `BATCH-2026-QA`, Program: `BSQA`, Session: `Fall-2026` | Batch created; links program and academic year | Batch record saved and linked to program master | ✅ PASS |
| TC-ACAD-11 | Class Section Creation | Create section under batch | Section: `BSQA-1A`, Batch: `BATCH-2026-QA`, Capacity: 45 | Section created and available for student enrollment | Section record stored and selectable in SIS enrollment | ✅ PASS |
| TC-ACAD-12 | Timetable Scheduling | Create timetable entry for section | Course: `QA-101`, Room: `ROOM-101`, Slot: `Mon 09:00` | Timetable grid updates, shows no conflict | Slot assigned to room and teacher without collisions | ✅ PASS |
| TC-ACAD-13 | Record Deletion Protection | Attempt deleting department with programs | Attempt deleting `QTDEPT01` while `BSQA` belongs to it | Delete blocked with message "Has degree programs" | Delete modal warns that programs belong to department | ✅ PASS |

---

## 3. Admissions Management

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-ADM-01 | Online Application Submission | Submit applicant form (Fee-based) | Name: `Zayd QA Tester`, Email: `zayd.qa@example.com`, Shift: `Morning` | Application saved with "Submitted" status, fee voucher created | Stored in state, admission voucher auto-created in Finance | ✅ PASS |
| TC-ADM-02 | Form Validation (Email) | Submit application with invalid email | Email: `zayd-invalid-email` | Validation blocks submission; highlights required field | Submit button disabled or validation error shown | ✅ PASS |
| TC-ADM-03 | Form Validation (CNIC) | Submit with short CNIC (<13 chars) | CNIC: `35201-12` | Validation blocks submission | Button remains disabled until format requirements met | ✅ PASS |
| TC-ADM-04 | Result-Awaiting Application | Submit application with 12th result pending | Status: `Awaiting 12th result` | Application submitted; flagged as provisional | Saved as provisional; "Enrolled" transition disabled | ✅ PASS |
| TC-ADM-05 | No-Fee Application Path | Submit application with `No-fee` type | Type: `No-fee`, Applicant: `Bilal Merit Scholar` | Application saved with Fee Status: `Not applicable` | Application saved; no finance voucher created | ✅ PASS |
| TC-ADM-06 | Document Upload Simulation | Attach mock documents to applicant | Select `matric_cert.pdf`, `cnic.pdf` | Filenames stored and listed under applicant record | Filename array persisted in applicant state | ✅ PASS |
| TC-ADM-07 | Application Review Transition | Change application status | Change `Submitted` → `Under review` → `Offer issued` | Status updates in real-time, persisted across tabs | Application status updated in state and table | ✅ PASS |
| TC-ADM-08 | Enrollment Gate (Unpaid Fee) | Attempt enrolling fee-based applicant before payment | Application status set to `Enrolled` while Fee is `Unpaid` | Option `Enrolled` is disabled in dropdown | Dropdown option `Enrolled` is disabled until paid | ✅ PASS |
| TC-ADM-09 | Enrollment Gate (Result Awaiting)| Attempt enrolling result-awaiting applicant | Application status set to `Enrolled` while Result pending | Option `Enrolled` is disabled in dropdown | Disabled until "Verify final result" button is clicked | ✅ PASS |
| TC-ADM-10 | Real Backend Persistence | Persist application to MySQL database | `POST /api/admissions/applications` | Saved to backend MySQL table `admissions` | 🚫 BLOCKED: Backend Express/MySQL offline (demo mode) | 🚫 BLOCKED |

---

## 4. Student Information System (SIS)

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-SIS-01 | Student Record Generation | View student record converted from admission | Search `Zayd QA Tester` in SIS student directory | Student profile displays enrolled program, batch, and roll number | Profile accessible with full personal and academic info | ✅ PASS |
| TC-SIS-02 | Student Course Registration | Enroll student into courses for active term | Enroll `STU-QA-202601` in `QA-101`, `CS-301` | Registrations added; credit total updated | Registrations stored and reflected in roster | ✅ PASS |
| TC-SIS-03 | Student Progression Standing | Assess academic standing based on GPA | Student GPA `3.40` | Academic Standing shows `Good Standing` | Progression standing calculates and displays correctly | ✅ PASS |
| TC-SIS-04 | Academic Probation Evaluation | Assess student with low CGPA (<2.00) | Student GPA `1.75` | Academic Standing shows `Academic Probation` | Probation badge correctly assigned per grading policy | ✅ PASS |
| TC-SIS-05 | Graduation Requirements Config | Save program graduation criteria | Program: `BSQA`, Required Credits: 132, Min CGPA: 2.00 | Requirement saved and listed under program rules | Saved to `sisOperations` state and rendered in badges | ✅ PASS |
| TC-SIS-06 | Departmental Clearance | Clear student across university departments | Clear `Library`, `Finance`, `Department` for student | All clearances marked `Cleared` (3/3 complete) | Clearances persisted in `sisOperations.clearances` | ✅ PASS |
| TC-SIS-07 | Graduation Eligibility Audit | Run automated graduation assessment | Evaluate student with all credits, CGPA, and clearances | Shows "Eligible" status; saves formal assessment | Assessment generates "Eligible" status card | ✅ PASS |

---

## 5. Finance Management

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-FIN-01 | Finance Dashboard Metrics | Load Finance Dashboard | Navigate to `/admin/finance` | Displays collections, receivables, expenses, and pending reviews | Metric cards render calculated sums from store | ✅ PASS |
| TC-FIN-02 | Program Fee Plan Configuration | Configure fee structure for program | Program: `BSQA`, Tuition/Cr: PKR 6,500, Admission: 25,000 | Fee plan saved; installment splits validate to 100% | Fee plan saved in `financeWorkspace` and `finance` store | ✅ PASS |
| TC-FIN-03 | Installment Split Validation | Enter splits that do not sum to 100% | Installments: `50%`, `40%` (Total: 90%) | Validation error "Percentages must add up to 100%"; Save disabled | Error banner shown; Save button disabled | ✅ PASS |
| TC-FIN-04 | Scholarship Slab Creation | Add merit scholarship slab | Type: `Merit`, Name: `High Merit`, Waiver: `50%` | Slab saved and available for fee estimation & admission desk | Slab added to table and fee calculation dropdowns | ✅ PASS |
| TC-FIN-05 | Voucher Generation | Automatic admission voucher generation | Triggers on fee-based application submission | Voucher created with reference `NB-ADM-*`, Amount PKR 45,000 | Voucher visible in `/admin/finance/billing` | ✅ PASS |
| TC-FIN-06 | Payment Claim Recording | Record bank payment claim | Voucher: `NB-ADM-2026001`, Ref: `HBL-QA-88219`, Amount: 45,000 | Payment claim saved with "Pending Verification" status | Payment visible in Payments register awaiting audit | ✅ PASS |
| TC-FIN-07 | Payment Verification Action | Audit and approve pending payment | Click "Verify payment" checkmark button on claim | Payment marked "Verified", voucher settled, GL transaction posted | Payment marked "Verified", applicant fee marked "Paid" | ✅ PASS |
| TC-FIN-08 | Payment Rejection Action | Audit and reject fraudulent claim | Click "Reject payment" cross button on claim | Payment status updated to "Rejected" | Payment marked "Rejected"; voucher balance remains open | ✅ PASS |
| TC-FIN-09 | Expense Request Hierarchy | Multi-stage approval of expense | Stage 1 (HOD) → Stage 2 (Finance Mgr) → Stage 3 (Treasurer) | Each stage advances upon authorized approval | Stage advances until "Approved" state reached | ✅ PASS |
| TC-FIN-10 | Expense Disbursement | Mark approved expense as paid | Click "Record payment" on approved expense | Expense marked "Paid", bank account balance decremented | Expense status updated to "Paid" with payment timestamp | ✅ PASS |
| TC-FIN-11 | Bank API / Payment Gateway | Real-time payment gateway checkout | Integrate Stripe/1Link payment API | Real payment processed against bank account | 🚫 BLOCKED: No payment gateway integration in demo mode | 🚫 BLOCKED |

---

## 6. Human Resources Management System (HRMS)

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-HR-01 | HRMS Workspace Dashboard | Load HRMS main dashboard | Navigate to `/admin/hrms` | Overview tiles for 8 sub-modules and high-level headcounts | All 8 sub-modules accessible with navigation links | ✅ PASS |
| TC-HR-02 | Employee Directory | View and search employee records | Search "Ayesha Khan" in Employee Directory | Employee profile card found with department and designation | Filtered table renders matching employee record | ✅ PASS |
| TC-HR-03 | Faculty Workload Tracking | View faculty teaching assignments | Navigate to Faculty Management → Directory | Displays faculty qualifications, courses taught, and contact | Renders 146 faculty demo records with qualification tags | ✅ PASS |
| TC-HR-04 | Attendance Tracking | Check daily employee attendance records | Navigate to Attendance & Leave module | Daily check-in/out records, present %, and absent lists | Renders attendance percentages and filterable table | ✅ PASS |
| TC-HR-05 | Leave Application & Balance | Review leave requests | Navigate to Leave Applications | Leave requests shown with approval actions | Sample leave applications listed with status indicators | ✅ PASS |
| TC-HR-06 | Payroll Generation | Review monthly payroll batch | Navigate to Payroll & Compensation | Monthly payroll summary, gross salaries, deductions, net pay | Payroll batches rendered with total disbursement figures | ✅ PASS |

---

## 7. Campus Operations & Facilities

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-OPS-01 | Campus Administration | Manage buildings and lecture halls | Navigate to `/admin/administration/rooms` | Classrooms and labs listed with capacity and operational status | Filterable table shows room codes, locations, capacities | ✅ PASS |
| TC-OPS-02 | Add Facilities Record | Add new room or maintenance item | Click "Add record", enter name and location | Record prepended to register and saved in localStorage | Record immediately rendered in table; persists on reload | ✅ PASS |
| TC-OPS-03 | Toggle Facility Status | Toggle asset or space availability | Click status toggle checkmark button | Status toggles between Active/Available and Inactive | Status badge color updates immediately | ✅ PASS |
| TC-OPS-04 | Delete Facility Record | Remove demo operational record | Click trash can button on row | Record removed from state and localStorage | Row deleted from table; count decrements | ✅ PASS |
| TC-LIB-01 | Library Book Catalogue | Search and view catalogued books | Navigate to `/admin/library/catalogue` | Books listed with ISBN, authors, edition, shelf locations | Catalogue renders with search input and details | ✅ PASS |
| TC-LIB-02 | Library Circulation & Loans | Check book issue and return dates | Navigate to `/admin/library/circulation` | Active book loans, borrowing student, due dates | Book issue register displayed with due dates | ✅ PASS |
| TC-HST-01 | Hostel Room Allocation | Check hostel room occupancy | Navigate to `/admin/hostel/rooms` | Room capacity, occupied beds, and vacant rooms | Room allocation table shows occupied vs vacant beds | ✅ PASS |
| TC-TRN-01 | Transport Fleet & Routes | View university routes and buses | Navigate to `/admin/transport/routes` | Routes listed with designated stops, schedules, vehicles | Bus routes and stops displayed with pickup timings | ✅ PASS |

---

## 8. Examinations & Results

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-EXAM-01 | Examination Management | Load examinations overview | Navigate to `/admin/academic` (Assessments / Grading) | Grading policies, grade cutoffs, repeat rules displayed | Configured grading policies visible and adjustable | ✅ PASS |
| TC-EXAM-02 | Teacher Marks Entry | Teacher submits marks in Teacher Portal | Navigate to `/teacher/gradebook`, select `CS-301` | Roster displayed with student scores and letter grades | Student marks recorded with automated letter grade calculation | ✅ PASS |
| TC-EXAM-03 | Grade Point Calculation | Verify GPA calculation formula | Score: `88%` under standard 4.0 policy | Maps to Grade `A` (Grade Points: 4.00) | Grade point correctly computed and assigned | ✅ PASS |
| TC-EXAM-04 | Student Result Visibility | View published exam results in Student Portal | Student logs into `/student/results` | Student sees own course grades and semester GPA | Results table renders courses, credits, grades, and GPA | ✅ PASS |
| TC-EXAM-05 | Result Isolation Constraint | Verify students cannot view other student results | Inspect Student Portal API/state scope | Student view only exposes logged-in student's records | Logged-in student records strictly isolated in view | ✅ PASS |

---

## 9. Student Portal & Teacher Portal

| Test ID | Module / Feature | Description | Test Data / Action | Expected Result | Actual Result | Status |
|---|---|---|---|---|---|---|
| TC-PORT-01 | Student Course List | View registered courses | Student Portal → "My Courses" | Registered courses listed with credits, schedules, teachers | Course cards render with progress bars and faculty info | ✅ PASS |
| TC-PORT-02 | Student Timetable | View weekly class schedule | Student Portal → "Timetable" | Weekly lecture timetable grid displayed | Schedule rendered by day of week with room assignments | ✅ PASS |
| TC-PORT-03 | Student Fee Status & Vouchers | Check fee ledger and payment history | Student Portal → "Fees & Payments" | Outstanding vouchers and verified payments displayed | Financial ledger rendered with balances and dates | ✅ PASS |
| TC-PORT-04 | Student Assignment Submission | Upload coursework submission | Student Portal → "Assignments" → Submit ASG-201 | Submission recorded with timestamp and "Submitted" status | Submission stored in localStorage; status updates | ✅ PASS |
| TC-PORT-05 | Teacher Course Roster | View enrolled students in assigned course | Teacher Portal → "Class Roster" | Table of enrolled students with attendance % and score | Student roster displayed with avatars and contact info | ✅ PASS |
| TC-PORT-06 | Teacher Attendance Recording | Mark lecture attendance | Teacher Portal → "Attendance" | Present/Absent toggles for each student in session | Attendance state recorded and session summary updated | ✅ PASS |
| TC-PORT-07 | Teacher Material Publishing | Upload learning resources | Teacher Portal → "Learning Materials" | Course slides, PDF handouts, and links listed | Materials categorized by type with visibility status | ✅ PASS |
| TC-PORT-08 | Teacher Submissions Review | Review and grade student submissions | Teacher Portal → "Submission Review" | Submissions listed with status and points awarded | Submissions review table renders with grading modal | ✅ PASS |
