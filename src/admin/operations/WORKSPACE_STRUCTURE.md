# NorthBridge University Workspace Structure

## Academic Management
The former Campus ERP application is now presented as Academic Management. Its navigation is organized around:
- Academic Dashboard
- University Structure: university profile, faculties and departments, degree programmes, sessions, batches, sections and degree framework
- Academic Delivery: course catalogue, curriculum, academic calendar, grading and assessment policies, timetable and class scheduling
- Admissions & Students: applicant management, walk-in admissions desk and student lifecycle

Finance, HRMS, Library, campus facilities, hostel and transport are separate applications and are not duplicated in Academic Management navigation.

## Campus Administration
A separate application for the physical and operational university:
- Buildings & Blocks
- Rooms & Spaces
- Campus Assets
- Maintenance Requests
- Security & Incidents
- Utilities & Services

## Library Management
A dedicated application for:
- Book Catalogue
- Issue & Returns
- Library Members
- Fines & Overdues
- Inventory & Acquisitions

## Hostel Management
A dedicated application for:
- Hostel Buildings
- Room Allocation
- Resident Records
- Complaints & Requests
- Hostel Charges

## Transport Management
A dedicated application for:
- Fleet & Vehicles
- Routes & Stops
- Student Assignments
- Vehicle Maintenance
- Fuel & Expenses

## Data and implementation notes
The four operational applications use a shared configurable workspace component, seeded illustrative records, browser localStorage persistence, search, add-record, status-toggle and delete actions. They are frontend demo workspaces only. They are not yet connected to a production API or database, and their demo records are not yet synchronized with the legacy Campus ERP library, hostel or transport state.
