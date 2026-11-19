# QA_TEST_DATA.md — NorthBridge University CMS Test Dataset
**Specification Standard:** NorthBridge University Comprehensive QA Manual & Integration Test Suite  
**Date:** 2026-11-18  
**Environment:** Frontend Demo Application (`isDemoMode = true`, Redux + LocalStorage Engine)  
**QA Naming Standard:** All test records strictly use the prefix `QA_TEST_*` to avoid collision with seed and production data.

---

## 1. Academic Hierarchy & Structure Test Data

### 1.1 Faculty
- **Faculty Code:** `QTFAC01`
- **Short Name:** `QTFAC`
- **Faculty Name:** `QA_TEST_Faculty_01 (Faculty of Software Quality & Systems)`
- **Dean ID:** `hr-emp-101` (Dr. Ayesha Khan)
- **Establishment Date:** `2026-01-15`
- **Status:** `Active`
- **Campus:** `Main Campus`
- **Description:** `Dedicated faculty unit established for end-to-end QA validation of academic hierarchy and program governance.`

### 1.2 Department
- **Department Code:** `QTDEPT01`
- **Short Name:** `QTQA`
- **Department Name:** `QA_TEST_Department_01 (Department of Quality Engineering)`
- **Faculty Assignment:** `QTFAC01`
- **Head of Department (HOD):** `Dr. Sarah QA Specialist` (`emp-qa-001`)
- **Establishment Date:** `2026-02-01`
- **Status:** `Active`
- **Campus:** `Main Campus`
- **Description:** `Academic department handling verification, validation, and software reliability curricula.`

### 1.3 Degree Program Master
- **Program Code:** `BSQA`
- **Program Title / Name:** `QA_TEST_Programme_01 (BS Quality Assurance Engineering)`
- **Short Name:** `BSQA`
- **Department:** `QTDEPT01`
- **Faculty:** `QA_TEST_Faculty_01`
- **Degree Awarded:** `DG-BS` (Bachelor of Science)
- **HEC Program Code:** `HEC-BSQA-2026`
- **Academic Level:** `BS 4-Year`
- **Study Mode:** `Regular`
- **Total Credit Hours:** `132` (Within HEC 130–136 requirement)
- **Duration (Years):** `4`
- **Total Semesters:** `8`
- **Eligibility Requirement:** `Minimum 50% in HSSC (Pre-Engineering / ICS or Equivalent)`
- **Minimum Eligibility %:** `50%`
- **Allowed Shifts:** `Morning`, `Evening`
- **Maximum Intake / Seats:** `50`
- **Status:** `Active`

### 1.4 Academic Sessions & Batches
- **Academic Session ID:** `Fall-2026`
- **Session Name:** `Fall 2026`
- **Session Status:** `Active / Current`
- **Batch Code:** `BATCH-2026-QA`
- **Batch Title:** `QA_TEST_Batch_2026 (BSQA Class of 2026–2030)`
- **Program:** `BSQA`
- **Session:** `Fall-2026`
- **Start Date:** `2026-09-01`
- **End Date:** `2030-06-30`

### 1.5 Class Sections
- **Section Code:** `BSQA-1A`
- **Section Title:** `QA_TEST_Section_01 (BSQA Semester 1 - Section A)`
- **Batch:** `BATCH-2026-QA`
- **Program:** `BSQA`
- **Shift:** `Morning`
- **Maximum Capacity:** `45 students`
- **Assigned Room:** `ROOM-101 (Lecture Hall 101, Main Academic Block)`

---

## 2. Curriculum & Course Catalogue Test Data

### 2.1 Course 001 (Foundational)
- **Course Code:** `QA-101`
- **Course Title:** `QA_TEST_Course_001 (Foundations of Software QA & Testing)`
- **Credit Hours:** `3 (2 Theory + 1 Lab)`
- **Level:** `Undergraduate / 100`
- **Department:** `QTDEPT01`
- **Semester in Scheme:** `Semester 1`
- **Prerequisites:** `None`
- **Course Type:** `Core Required`
- **Course Description:** `Principles of software testing, verification, validation, test plans, and defect tracking.`

### 2.2 Course 002 (Advanced with Prerequisite)
- **Course Code:** `QA-201`
- **Course Title:** `QA_TEST_Course_002 (Automated Testing & Continuous Integration)`
- **Credit Hours:** `4 (3 Theory + 1 Lab)`
- **Level:** `Undergraduate / 200`
- **Department:** `QTDEPT01`
- **Semester in Scheme:** `Semester 2`
- **Prerequisites:** `["QA-101"]`
- **Course Type:** `Core Required`
- **Course Description:** `Automated test scripting, unit test frameworks, CI/CD integration, and regression suites.`

---

## 3. Human Resources & Faculty Assignment Test Data

### 3.1 Teacher / Faculty Profile
- **Employee ID:** `EMP-QA-001`
- **Full Name:** `QA_TEST_Teacher_001 (Dr. Sarah QA Specialist)`
- **Email:** `teacher@example.com` / `sarah.qa@northbridge-university.edu`
- **Department:** `QTDEPT01`
- **Designation:** `Associate Professor & Department Head`
- **Status:** `Active`
- **Assigned Courses:**
  - `QA-101` (BSQA-1A) — Mon / Wed 09:00 AM – 10:30 AM (Room 101)
  - `CS-301` (BSCS-5A) — Mon 09:00 AM – 10:30 AM (Lab 04)

---

## 4. Admissions Management Test Data

### 4.1 Applicant Record 1: Fee-Based, Complete Result (Standard Path)
- **Application ID:** `APP-QA-1001`
- **Applicant Name:** `QA_TEST_Applicant_001 (Zayd QA Tester)`
- **Email:** `zayd.qa@example.com`
- **Mobile Phone:** `0300-1234567`
- **CNIC / B-Form:** `35201-1234567-1`
- **Program Applied:** `BSQA`
- **Session:** `Fall-2026`
- **Shift:** `Morning`
- **Application Type:** `Fee-based`
- **HSSC Result Status:** `Complete` (82% HSSC Marks)
- **Uploaded Documents:** `["matric_certificate.pdf", "hssc_marksheet.pdf", "cnic_copy.pdf"]`
- **Initial Status:** `Submitted`
- **Workflow Progression:** `Submitted` → `Under review` → `Offer issued` → `Enrolled`
- **Fee Status:** `Unpaid` → `Paid` (via Finance verification)

### 4.2 Applicant Record 2: Result-Awaiting Path (Provisional)
- **Application ID:** `APP-QA-1002`
- **Applicant Name:** `QA_TEST_Applicant_002 (Fatima Result Awaiting)`
- **Email:** `fatima.awaiting@example.com`
- **Mobile Phone:** `0321-7654321`
- **CNIC / B-Form:** `35202-7654321-2`
- **Program Applied:** `BSQA`
- **Session:** `Fall-2026`
- **Shift:** `Morning`
- **Application Type:** `Fee-based`
- **HSSC Result Status:** `Awaiting 12th result`
- **Uploaded Documents:** `["matric_certificate.pdf", "hssc_part1_marksheet.pdf", "hope_certificate.pdf"]`
- **Enrollment Lock Constraint:** Cannot transition to `Enrolled` until result is verified (`Complete`).

### 4.3 Applicant Record 3: No-Fee Walk-In Path
- **Application ID:** `APP-QA-1003`
- **Applicant Name:** `QA_TEST_Applicant_003 (Bilal Merit Scholar)`
- **Email:** `bilal.scholar@example.com`
- **Mobile Phone:** `0333-9876543`
- **CNIC / B-Form:** `35203-9876543-3`
- **Program Applied:** `BSQA`
- **Session:** `Fall-2026`
- **Shift:** `Morning`
- **Application Type:** `No-fee`
- **Fee Status:** `Not applicable`
- **HSSC Result Status:** `Complete` (94% HSSC Marks)

---

## 5. Student Information System (SIS) Test Data

### 5.1 Enrolled Student Profile
- **Student ID:** `STU-QA-202601`
- **Roll / Registration Number:** `2026-BSQA-001`
- **Full Name:** `QA_TEST_Student_001 (Zayd QA Tester)`
- **Converted From Applicant:** `APP-QA-1001`
- **Program Code:** `BSQA`
- **Batch:** `BATCH-2026-QA`
- **Section:** `BSQA-1A`
- **Current Semester:** `Semester 1`
- **Academic Standing:** `Good Standing`
- **Enrollment Status:** `Active`
- **Portal Login:** `student@example.com` / `student0129`

---

## 6. Finance Management Test Data

### 6.1 Program Fee Plan (`BSQA`)
- **Program Code:** `BSQA`
- **Tuition Fee Per Credit Hour:** `PKR 6,500`
- **Total Program Tuition (132 Cr. Hrs):** `PKR 858,000`
- **Admission Fee (One-Time):** `PKR 25,000`
- **Security Deposit (Refundable):** `PKR 10,000`
- **Installment Policy:** `3 Installments (40% / 30% / 30%)`
- **Late Fee Per Day:** `PKR 200`

### 6.2 Scholarship Slab
- **Slab ID:** `SLAB-QA-01`
- **Scholarship Name:** `QA_TEST_Scholarship_01 (High Merit 50% Tuition Waiver)`
- **Type:** `Merit`
- **Eligibility Criteria:** `HSSC score >= 85%`
- **Tuition Waiver:** `50%`

### 6.3 Student Admission Fee Voucher
- **Voucher ID:** `vch-APP-QA-1001`
- **Voucher Number:** `QA_TEST_Voucher_001 (NB-ADM-2026001)`
- **Student ID:** `APP-QA-1001`
- **Student Name:** `Zayd QA Tester`
- **Category:** `Admission Fee`
- **Breakdown:**
  - Admission Fee: `PKR 25,000`
  - Security Deposit: `PKR 10,000`
  - First Installment: `PKR 10,000`
- **Total Voucher Amount:** `PKR 45,000`
- **Paid Amount:** `PKR 45,000` (after verification)
- **Status:** `Issued` → `Paid`

### 6.4 Payment Claim & Verification
- **Payment ID:** `PAY-QA-9001`
- **Reference Number:** `QA_TEST_Payment_001 (HBL-QA-88219)`
- **Student ID:** `APP-QA-1001`
- **Student Name:** `Zayd QA Tester`
- **Voucher Number:** `NB-ADM-2026001`
- **Amount Paid:** `PKR 45,000`
- **Payment Method:** `Bank Deposit (Habib Bank Limited)`
- **Initial Status:** `Pending Verification`
- **Audited Status:** `Verified` (creates general ledger income transaction and settles voucher balance)

### 6.5 Expense Request & Approval Lifecycle
- **Request Number:** `QA_TEST_Expense_001 (REQ-QA-2026-08)`
- **Title:** `QA Lab Test Devices & Automation Server`
- **Department:** `QA Engineering (QTDEPT01)`
- **Category:** `Lab Equipment & Software Licenses`
- **Amount:** `PKR 185,000`
- **Approval Stages:**
  1. Department Head: `Approved`
  2. Finance Manager: `Approved`
  3. Treasurer: `Approved`
- **Payment Status:** `Paid` (Recorded against Central Bank Account `1000`)

---

## 7. Examinations & Assessment Test Data

### 7.1 Examination Event
- **Exam ID:** `EXAM-QA-FALL26-01`
- **Exam Title:** `QA_TEST_Exam_001 (Fall 2026 Midterm - QA-101)`
- **Course:** `QA-101`
- **Section:** `BSQA-1A`
- **Date:** `2026-11-10`
- **Maximum Marks:** `100` (Scaled to 30% Course Weight)
- **Examiner:** `Dr. Sarah QA Specialist` (`EMP-QA-001`)

### 7.2 Student Result Entry
- **Student ID:** `STU-QA-202601` (`Zayd QA Tester`)
- **Course:** `QA-101`
- **Obtained Score:** `88 / 100`
- **Grade Awarded:** `A`
- **Grade Points:** `4.00`
- **Result Status:** `Pass`
- **Published:** `Yes`

---

## 8. Campus Administration & Operations Test Data

### 8.1 Campus Facility
- **Facility ID:** `ROOM-QA-LAB01`
- **Name:** `QA_TEST_Room_001 (Software Quality Assurance Lab 01)`
- **Building:** `Science & Technology Building (BLD-002)`
- **Capacity:** `40 Workstations`
- **Status:** `Available / Operational`

### 8.2 Library Management
- **Catalog Item:** `QA_TEST_Book_001`
- **ISBN:** `ISBN-978-0134902814`
- **Title:** `The Art of Software Quality and Automated Testing`
- **Author:** `Cem Kaner & James Bach`
- **Shelf Location:** `Computing · Shelf QA-01`
- **Circulation Loan:** Issued to `STU-QA-202601` (`Zayd QA Tester`), Due in 14 days.

### 8.3 Hostel Management
- **Room Allocation:** `QA_TEST_Hostel_Room_001`
- **Hostel Block:** `Boys Hostel A (HST-B01)`
- **Room Number:** `A-108`
- **Assigned Resident:** `STU-QA-202601` (`Zayd QA Tester`)
- **Status:** `Occupied`

### 8.4 Transport Management
- **Route:** `QA_TEST_Route_01`
- **Route Name:** `Route 07 · Metro QA Express`
- **Vehicle:** `Coaster 03 (NB-TR-003)`
- **Assigned Student:** `STU-QA-202601` (`Zayd QA Tester`)
- **Status:** `Active`
