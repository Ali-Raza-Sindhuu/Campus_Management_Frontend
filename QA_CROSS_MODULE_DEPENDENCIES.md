# QA_CROSS_MODULE_DEPENDENCIES.md — NorthBridge University CMS Cross-Module Dependency & Data Integrity Register

**Project:** NorthBridge University Campus Management System  
**Test Standard:** Cross-Subsystem Lifecycle & Data Continuity Protocol  
**Last Updated:** 2026-11-20  

---

## 1. Cross-Module Data Integrity Protocol

In accordance with Master QA rules:
1. **Unified Synthetic Identifiers:** The exact same synthetic IDs, student records, employee profiles, and course codes are reused across all testing modules to guarantee traceability.
2. **Downstream Traceability:** When a record changes in an upstream module (e.g., Admissions), all dependent downstream modules (SIS, Finance, LMS, Student Portal, Teacher Portal) are inspected to verify data propagation.
3. **Storage Engine Synchronization:** Verified against the application's underlying data persistence tiers:
   - `campus-management-demo-v1`: Auth sessions, applicant accounts, admission applications, voucher configs, and scholarship requests.
   - `northbridge-static-demo-api-v1`: Academic units, departments, degree types, courses, and student course registrations.
   - `northbridge-campus-erp-standalone-v1`: Enterprise Redux state for org structures, batches, HR, SIS records, attendance, finance, and library.

---

## 2. Master Synthetic Entity & ID Registry

| Entity Type | Standard Synthetic ID | Display Name / Code | Associated Module(s) | Role & Lifecycle Function |
| :--- | :--- | :--- | :--- | :--- |
| **Faculty** | `QTFAC01` | Faculty of Software Quality & Systems | Academics, Org, Public, HR | Academic governance parent unit |
| **Department** | `QTDEPT01` | Dept. of Quality Engineering (`QTQA`) | Academics, Org, HRMS, Admissions | Academic departmental unit |
| **Degree Program** | `BSQA` | BS Quality Assurance Engineering | Academics, Admissions, SIS, Finance | 4-Year Undergraduate Program (132 Cr. Hrs) |
| **Academic Session** | `Fall-2026` | Fall 2026 Academic Term | Academics, Admissions, SIS, Timetable | Current active operating semester |
| **Batch / Cohort** | `BATCH-2026-QA` | BSQA Class of 2026–2030 | Academics, SIS, Batches | Student cohort grouping |
| **Class Section** | `BSQA-1A` | BSQA Semester 1 - Section A | Academics, Timetable, Teacher, Student | Active section (Cap: 45, Room: 101) |
| **Course 1** | `QA-101` | Foundations of Software QA (3 Cr) | Academics, Teacher, Student, LMS | Core Level 100 course |
| **Course 2** | `QA-201` | Automated Testing & CI (4 Cr) | Academics, Teacher, Student, LMS | Level 200 course (Prereq: `QA-101`) |
| **Faculty / Teacher** | `EMP-QA-001` | Dr. Sarah QA Specialist (`emp-qa-001`) | HRMS, Teacher Portal, Academics | Faculty Head & Instructor for `QA-101` |
| **Applicant 1** | `APP-QA-1001` | Zayd QA Tester (`zayd.qa@example.com`) | Admissions, Finance, Public | Standard applicant (Fee-based, Complete HSSC) |
| **Applicant 2** | `APP-QA-1002` | Fatima Result Awaiting | Admissions, Verification | Result-awaiting applicant (Provisional lock) |
| **Applicant 3** | `APP-QA-1003` | Bilal Merit Scholar | Admissions, Scholarships, Finance | No-fee walk-in & merit scholarship applicant |
| **Enrolled Student** | `STU-QA-202601` | Zayd QA Tester (`2026-BSQA-001`) | SIS, Student Portal, Teacher, Finance | Converted student from `APP-QA-1001` |
| **Fee Voucher** | `NB-ADM-2026001`| Admission Voucher (`PKR 45,000`) | Admissions, Finance, Student Portal | Linked to `APP-QA-1001` / `STU-QA-202601` |
| **Bank Payment** | `PAY-QA-9001` | Ref `HBL-QA-88219` | Finance, Admissions, General Ledger | Simulated bank deposit receipt |
| **Campus Facility** | `ROOM-QA-LAB01` | QA Lab 01 (`BLD-002`) | Campus Ops, Timetable, Facilities | 40-seat laboratory |
| **Library Book** | `QA-BOOK-001` | The Art of Software Quality (Kaner) | Library, Student Portal | Catalog item loaned to `STU-QA-202601` |
| **Hostel Bed** | `HST-B01-108` | Boys Hostel A - Room 108 | Hostel, Student Portal, Finance | Residential room assigned to `STU-QA-202601` |
| **Transport Pass** | `TR-ROUTE-07` | Route 07 · Metro QA Express | Transport, Student Portal | Bus pass assigned to `STU-QA-202601` |

---

## 3. University Lifecycle Data Flow Matrix

```mermaid
flowchart TD
    A["Public Website Inquiry / Careers"] --> B["Applicant Registration & Application Wizard"]
    B --> C["Admissions Office Verification & Review"]
    C --> D["Merit Evaluation & Provisional Offer"]
    D --> E["Finance Fee Voucher Generation"]
    E --> F["Payment Submission & Financial Verification"]
    F --> G["SIS Enrollment & Student ID Allocation"]
    G --> H["Academic Department: Section & Timetable Allocation"]
    H --> I["Student Portal: Course Registration & Self-Service"]
    H --> J["Teacher Portal: Course Roster & Attendance Marking"]
    I --> K["LMS & Continuous Assessments"]
    J --> K
    K --> L["Examinations, Marks Entry & GPA Calculation"]
    L --> M["SIS Student Progression & Academic Standing"]
    M --> N["Degree Audit, Financial Clearance & Graduation"]
```

---

## 4. Downstream Dependency Execution Log

| Source Module | Source Record ID | Action Performed | Target Downstream Module | Expected Downstream Effect | Actual Downstream Effect | Verification Status | Evidence / Notes | Defect ID |
| :--- | :--- | :--- | :--- | :--- | :--- | :---: | :--- | :--- |
| *Template* | *APP-QA-1001* | *Accept application* | *Admissions -> Offers* | *Offer record generated with expiration date* | *Pending module test execution* | *QUEUED* | *Awaiting MOD-03* | *-* |
| *Template* | *APP-QA-1001* | *Verify fee payment* | *Finance -> SIS* | *Applicant status becomes Eligible for Enrollment* | *Pending module test execution* | *QUEUED* | *Awaiting MOD-03/09* | *-* |
| *Template* | *STU-QA-202601*| *Enroll in QA-101* | *Teacher Portal* | *Student appears in Dr. Sarah's course roster* | *Pending module test execution* | *QUEUED* | *Awaiting MOD-06/07* | *-* |
| *Template* | *EMP-QA-001* | *Mark attendance* | *Student Portal* | *Attendance percentage updates on student dashboard* | *Pending module test execution* | *QUEUED* | *Awaiting MOD-07/06* | *-* |
| *Template* | *EMP-QA-001* | *Enter exam marks* | *SIS Records* | *Grade and GPA recalculated in transcript view* | *Pending module test execution* | *QUEUED* | *Awaiting MOD-07/05* | *-* |

*(This table will be progressively populated as each module is tested and verified.)*
