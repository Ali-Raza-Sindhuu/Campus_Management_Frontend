# 12 — Public Website & Applicant Portal (page by page)

> Status: **FINAL v1.0** — 2026-12-13. Visuals from `10-DESIGN_SYSTEM.md`; data from `/api/v1/public/*` and `/api/v1/applicant/*` (backend doc 03 §5.3–5.4).
> All public content comes from the backend (CMS, catalogue, campus). **No hard-coded data files** (`src/data/*` is removed).
>
> **Implementation status (P1a, 2026-12-13):** P-01 to P-10 are built in `src/portals/public/pages/` (one file per page, routes in `src/portals/public/routes.jsx`). Deferred to P2, together with the identity module: `/campus/map`, `/careers/offers/:token`, admission results lookup, building detail dialog, library item detail dialog, and the real P-11 logins and applicant portal. Until then `/student/login`, `/teacher/login` and `/admin/login` show a “launching soon” page. The CMS pages `campus-life`, `hostel`, `transport`, `research`, `international-students`, `privacy`, `terms` and `history` all use one generic renderer (`CmsSections`). **CMS blocks (v3.1, 2026-12-21):** `text` {title, text} · `feature` {title, text, image, imageAlt?, points[]?, reverse?} — photo beside text with tick points · `cards` {title?, items[{title, text, image?}]} — with `image` each card gets a 16:10 photo · `gallery` {title?, items[{image, caption?}]} — 3-column photo grid with captions · `list` · `table` · `stats` · `timeline`. Unknown types render nothing. Their content ships with the backend content pack (backend doc 04 rule 9a), applied by `npm run migrate`. Events list rows show the event's cover photo (hidden on phones); leadership and testimonials show the portrait in `photo_url`, falling back to initials.

## Public section building blocks (reused across pages)

> **Look:** `10-DESIGN_SYSTEM.md` §13 (“Prospectus”, 2026-12-27). The components live in `src/shared/ui/public/` and `src/portals/public/components/`.

| Block | Description |
|---|---|
| `Hero` | Crimson panel with title, one sentence and up to 2 buttons; the photograph beside it behind the slanted edge |
| `PageHero` | Inner pages: crimson panel, breadcrumbs, title; optional photo at the right; buttons, facts or search under the title |
| `Figures` | Separate tiles (count-up on view): Students · Teachers · Programmes · Buildings — from `/public/home` |
| `CardGrid` | 3-col (lg) / 2 (md) / 1; photo, serif title, one line of facts; crimson line on hover |
| `SplitFeature` | Image one side (radius-xl), text + bullets + CTA other side; alternates |
| `NewsList` / `EventList` | News: photo, date, title; Events: date block + time + venue (room/building) |
| Deadline band | Crimson: days left, closing date, one white button. Only while a cycle is open |
| `FAQAccordion` | Radix accordion, plus/minus icon, 1 open at a time |
| `FilterBar` | Pills/selects above listings (faculty, level, mode) synced to URL |
| `Testimonial` | Quote, photo, name, programme/batch |

---

## P-01 Home `/`
Sections in order: **Hero** (from `banners` placement `home_hero`, max 3, every 7 s, pause on hover) → **Quick links** (Admissions · Programmes · Fee structure · Scholarships) → **About** (photos, three facts, `Figures`) → **Faculties** (`FacultyBrowser`) → **Featured programmes** (3 cards) → **Deadline band** (when a cycle is open) → **Campus model** (`CampusModel`, from `/public/campus/buildings`) → **News** + **Upcoming events** + notices → **Voices** (testimonials).

## P-02 About `/about`
Tabs/anchors: History & milestones (vertical timeline) · Vision, mission, values (3 cards with icons) · Leadership (`/about/leadership`: grid of `leadership_profiles`, click → dialog with message) · Accreditation & rankings (logos) · Campus map teaser.

## P-03 Academics
| Route | Content |
|---|---|
| `/academics/faculties` | CardGrid of faculties → `/academics/faculties/:code` (dean card, about, departments list, programmes table) |
| `/academics/departments` | FilterBar (faculty) + list cards → `/academics/departments/:code` (HOD, about, programmes, faculty members grid from HR public profiles, labs = rooms owned by dept with photos) |
| `/academics/programs` | **Programme finder**: FilterBar (faculty, degree level, mode, admission open), search, result cards (name, level badge, duration, credit hours, campus shift, "Admissions open" success badge) |
| `/academics/programs/:code` | PageHero with programme name + level/duration chips · sticky sub-nav (Overview · Curriculum · Eligibility · Fees · Careers · Apply) · Overview text · **Curriculum** accordion by semester (courses: code, title, credit hours) from active curriculum · PLOs list · Eligibility rules (from admission cycle program) · Fee structure table (per semester, fee heads) · Career prospects · sticky right card: "Apply now" + next deadline + seats |
| `/academics/calendar` | Term selector, month list of public `calendar_events` coloured by category; download .ics |

## P-04 Admissions
| Route | Content |
|---|---|
| `/admissions` | Hero (open cycle name + deadline) · the 5 real steps (Apply online → Pay the fee → Document check → Test and interview → Merit list) · important dates table · eligibility overview by level · the main button opens `/apply` |
| `/admissions/eligibility` | Table per degree level: required qualification, min %, test requirement |
| `/admissions/fee-structure` | Program select → fee table per semester; one-time charges; download PDF |
| `/admissions/scholarships` | Cards of public `scholarship_schemes` (type badge, value, criteria, how to apply) |
| `/admissions/international` | Requirements, equivalence, visa info, contact |
| `/admissions/results` | Public result lookup (roll no + CNIC, rate-limited, CAPTCHA-free honeypot) → shows test/merit status |
| `/apply` | **Online application (v2.1, built)** — one public wizard for the open cycle (`GET /public/admissions/apply-options`): **1 Applicant** (full name, CNIC/B-form auto-formatted, DOB, gender, city, email, mobile, address, international) · **2 Guardian** (name, relation, phone, occupation) · **3 Academics** (1–4 qualification rows, % computed live) · **4 Programmes** (1–3 ranked open programmes, quota, seats/test/interview hints; a programme can be chosen once) · **5 Review & submit** (summary, required-documents checklist, applicant password + confirm, declaration). Each step validates before moving on; the step rail lets the user go back. Submit → `POST /public/admissions/applications` (rate-limited, honeypot) creates applicant account + SUBMITTED application (`channel = online`) → success screen with the application number and next steps. Same field set as the admin walk-in form (doc 13 A-313) — shared in `features/admissions/components/ApplicationSections.jsx`. Duplicate CNIC per cycle → 409. Document upload, autosave and the signed-in applicant dashboard remain in the Applicant Portal plan below. |
| `/apply/track` | **Track application** — application no + CNIC → status, fee status, preferences, **complaints** with their answers and *Write a complaint* (docs/13 AD15) and the **public timeline** (milestones Submitted → Fee received → Scrutiny → Eligible → Offer → Enrolled, then dated public events). `GET /public/admissions/applications/track` (rate-limited); the CNIC is never put in the page URL. Each unpaid challan shows **Print voucher** → `/print/voucher/:consumerNo` (application no + CNIC passed in router state, verified by `POST /public/admissions/applications/track/voucher`). |
| `/admissions/inquiry` | Lead form: name, email, phone, programme of interest (select), city, message, consent checkbox → `POST /public/admissions/leads`; success state with next steps |

## P-05 Campus `/campus`
- `/campus/facilities`: filter chips by building type; cards of **public buildings** (photo, name, type, floors, key facilities from room features: "12 labs · 3 lecture halls"); click → dialog/gallery with description and map pin.
- `/campus/life`: societies, sports, events gallery (CMS page).
- `/campus/hostel`: CMS page with, after its first block, the **live halls** (name, free beds, charge for each kind of room) from `GET /public/hostels`. Students apply in the portal.
- `/campus/transport`: CMS page with, after its first block, the **live routes** (accordion: stops with pick-up times, fare) from `GET /public/transport/routes`. Prices and routes are never typed in the CMS text.
- `/campus/map`: interactive map (lat/long of buildings) with list on the left.

## P-06 Research `/research`
CMS page: research centres, publications highlights (from employee publications flagged public), ORIC contact.

## P-07 News & Events
`/news` (CardGrid, filter type news/notice, pagination) → `/news/:slug` (cover, title, date, body, share buttons, related) · `/events` (EventList upcoming/past tabs) → `/events/:slug` (date, time, venue room/building, map, add to calendar).

## P-08 Careers
`/careers` list of published vacancies (department, type, closing date, badge "Closes in 3 days" warning) → `/careers/:id` (description, requirements, apply form: name, email, phone, CNIC, highest qualification, experience years, CV upload PDF ≤ 5 MB, cover letter) → confirmation. `/careers/offers/:token` offer decision page (offer summary, Accept/Decline with reason).

## P-09 Library `/library`
OPAC search: query + filters (type, subject, year) → results list (cover, title, authors, year, availability "3 of 5 available"); item detail dialog with copies & location. Opening hours, rules.

## P-10 Other
`/contact` (form → `contact_messages`, map, department contacts table) · `/faqs` (category tabs + accordion) · `/privacy`, `/terms`, `/image-credits` (CMS pages; image-credits lists photo attribution, seeded by backend `0270-public-images.js`) · `/404` (illustration, search, links home).

## P-11 Portal logins (public shell links)
`/admin/login`, `/teacher/login`, `/student/login`, `/apply/login` — auth page template (doc 10 §7.3). Fields: identifier, password, remember me. Links: forgot password (`/…/forgot-password` → email → `/…/reset-password?token=`). First login → `/…/change-password` (current, new, confirm, strength meter: ≥ 10 chars, upper, lower, digit).

---

# Applicant Portal `/apply/*`

Shell: public top nav (compact) + white content area; signed-in header shows applicant name, notifications bell, sign out. Mobile-first.

| Route | Page | Content |
|---|---|---|
| `/apply/register` | Create account | Full name, email, phone, password, confirm, consent → OTP step (6-digit input, resend in 60 s) → dashboard |
| `/apply/login` | Sign in | Email, password |
| `/apply` | Applicant dashboard | Open cycles card(s) with deadline; "My applications" list (application no, programme preferences, StatusBadge, progress %, next action button e.g. "Pay application fee", "Download roll slip", "View offer") ; notifications feed |
| `/apply/applications/new` → `/apply/applications/:id/:step` | **Application wizard** (Stepper, autosave every 20 s + on step change, version-checked) | **1 Personal** — full name, father/guardian name, CNIC/B-Form, DOB, gender, nationality, domicile (province/district), religion, blood group, phone, address (permanent/current with "same as" checkbox), photo upload (passport-size, face check guidance) · **2 Guardian** — name, relation, CNIC, phone, occupation, monthly income · **3 Academics** — repeatable rows: level (Matric/O-level, Inter/A-level, Bachelor, Master), board/university, institution, roll no, passing year, total, obtained, % (auto), subjects; upload DMC per row · **4 Programme preferences** — up to 3 ranked choices from open cycle programs (eligibility check shown live: ✓ eligible / ✗ reason), quota selection with supporting document · **5 Documents** — checklist from `admission_document_types`, each with upload/replace, status · **6 Review & submit** — read-only summary per section with "Edit" links, declaration checkbox, Submit (primary lg) |
| `/apply/applications/:id` | Application detail | Header: application no, StatusBadge, cycle · **Timeline** (public events only) · tabs: Summary · Documents (statuses, re-upload when correction requested — Banner warning with reviewer's public remark) · Payment (challan download, upload payment proof, status) · Test (roll slip download when published, test date, venue building/room, map) · Results (test score, merit position per preference when published) · Offer |
| `/apply/offers/:id` | Offer | Offer letter preview (PDF viewer) · programme, quota, fee due, expiry countdown · Accept (primary) / Decline (danger-ghost, reason) · after accept: admission fee challan + payment status → "Enrollment confirmed — check your email for Student Portal login" success state |
| `/apply/grievances` | Grievances | List + "New grievance" drawer (application, category, description, attachment) |
| `/apply/profile` | Account | Contact details, change password |

Rules: never show reviewer names or internal notes; other applicants' ids return 404 → not-found state; closed cycle → read-only Banner; all money shown with challan number and due date.

## v4.0 changes

- **P-01 Home:** the About photo is a lazily loaded `PhotoStack` (the main photo and two campus building photos layered in depth, turning towards the pointer). Statistic tiles turn in once; public cards tip towards the reader on hover. Touch screens and reduced motion get the still version.
- Page heroes and section headings carry a title only, without an explanation line. Empty states keep their text.
