# 12 — Public Website & Applicant Portal (page by page)

> Status: **FINAL v1.0** — 2026-12-13. Visuals from `10-DESIGN_SYSTEM.md`; data from `/api/v1/public/*` and `/api/v1/applicant/*` (backend doc 03 §5.3–5.4).
> All public content comes from the backend (CMS, catalogue, campus). **No hard-coded data files** (`src/data/*` is removed).
>
> **Implementation status (P1a, 2026-12-13):** P-01 to P-10 are built in `src/portals/public/pages/` (one file per page, routes in `src/portals/public/routes.jsx`). The applicant portal, the results lookup, the campus map and the job-offer page were added in v6.0 (2026-12-28). The CMS pages `campus-life`, `hostel`, `transport`, `research`, `international-students`, `privacy`, `terms` and `history` all use one generic renderer (`CmsSections`). **CMS blocks (v3.1, 2026-12-21):** `text` {title, text} · `feature` {title, text, image, imageAlt?, points[]?, reverse?} — photo beside text with tick points · `cards` {title?, items[{title, text, image?}]} — with `image` each card gets a 16:10 photo · `gallery` {title?, items[{image, caption?}]} — 3-column photo grid with captions · `list` · `table` · `stats` · `timeline`. Unknown types render nothing. Their content ships with the backend content pack (backend doc 04 rule 9a), applied by `npm run migrate`. Events list rows show the event's cover photo (hidden on phones); leadership and testimonials show the portrait in `photo_url`, falling back to initials.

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
| `/admissions/results` | **Result lookup (v6.0, built)** — roll number + CNIC (request body, rate-limited, honeypot) → test marks and merit position, once published (docs/13 AD19, AD21) |
| `/apply` | **Online application (v2.1, built)** — one public wizard for the open cycle (`GET /public/admissions/apply-options`): **1 Applicant** (full name, CNIC/B-form auto-formatted, DOB, gender, city, email, mobile, address, international) · **2 Guardian** (name, relation, phone, occupation) · **3 Academics** (1–4 qualification rows, % computed live) · **4 Programmes** (1–3 ranked open programmes, quota, seats/test/interview hints; a programme can be chosen once) · **5 Review & submit** (summary, required-documents checklist, applicant password + confirm, declaration). Each step validates before moving on; the step rail lets the user go back. Submit → `POST /public/admissions/applications` (rate-limited, honeypot) creates applicant account + SUBMITTED application (`channel = online`) → success screen with the application number and next steps. Same field set as the admin walk-in form (doc 13 A-313) — shared in `features/admissions/components/ApplicationSections.jsx`. Duplicate CNIC per cycle → 409. Document upload, autosave and the signed-in applicant dashboard remain in the Applicant Portal plan below. |
| `/apply/track` | **Track application** — application no + CNIC → status, fee status, preferences, **complaints** with their answers and *Write a complaint* (docs/13 AD15) and the **public timeline** (milestones Submitted → Fee received → Scrutiny → Eligible → Offer → Enrolled, then dated public events). `GET /public/admissions/applications/track` (rate-limited); the CNIC is never put in the page URL. Each unpaid challan shows **Print voucher** → `/print/voucher/:consumerNo` (application no + CNIC passed in router state, verified by `POST /public/admissions/applications/track/voucher`). |
| `/admissions/inquiry` | Lead form: name, email, phone, programme of interest (select), city, message, consent checkbox → `POST /public/admissions/leads`; success state with next steps |

## P-05 Campus `/campus`
- `/campus/facilities`: filter chips by building type; cards of **public buildings** (photo, name, type, floors, key facilities from room features: "12 labs · 3 lecture halls"); click → dialog/gallery with description and map pin.
- `/campus/life`: societies, sports, events gallery (CMS page).
- `/campus/hostel`: CMS page with, after its first block, the **live halls** (name, free beds, charge for each kind of room) from `GET /public/hostels`. Students apply in the portal.
- `/campus/transport`: CMS page with, after its first block, the **live routes** (accordion: stops with pick-up times, fare) from `GET /public/transport/routes`. Prices and routes are never typed in the CMS text.
- `/campus/map[?building=CODE]`: own drawing of the campus from the coordinates and covered area of the public buildings (no map service, `features/campus/campusMap.js`), numbered like the list on the left. The chosen building shows its photo, floors, rooms and *Directions* (opens Google Maps with the coordinates). On wide screens the plan may be turned; the arrow shows north. Buildings without coordinates are left out.

## P-06 Research `/research`
CMS page: research centres, publications highlights (from employee publications flagged public), ORIC contact.

## P-07 News & Events
`/news` (CardGrid, filter type news/notice, pagination) → `/news/:slug` (cover, title, date, body, share buttons, related) · `/events` (EventList upcoming/past tabs) → `/events/:slug` (date, time, venue room/building, map, add to calendar).

## P-08 Careers
`/careers` list of published vacancies (department, type, closing date, badge "Closes in 3 days" warning) → `/careers/:id` (description, requirements, apply form: name, email, phone, CNIC, highest qualification, experience years, CV upload PDF ≤ 5 MB, cover letter) → confirmation. `/careers/offers/:token` offer decision page (offer summary, Accept/Decline with reason; rule HR22 in docs/13). It is not linked from anywhere and not for search engines. API: `POST /public/careers/offer` `{token}` and `POST /public/careers/offer/decision` `{token, decision, reason?}`: the token travels in the body so it never reaches a server log.

## P-09 Library `/library`
OPAC search: query + filters (type, subject, year) → results list (cover, title, authors, year, availability "3 of 5 available"); item detail dialog with copies & location. Opening hours, rules.

## P-10 Other
`/contact` (form → `contact_messages`, map, department contacts table) · `/faqs` (category tabs + accordion) · `/privacy`, `/terms`, `/image-credits` (CMS pages; image-credits lists photo attribution, seeded by backend `0270-public-images.js`) · `/verify` (check a printed letter: letter number and 8-sign code → student, programme, date and the text; docs/13 ST25) · `/404` (illustration, search, links home).

## P-11 Portal logins (public shell links)
`/admin/login`, `/teacher/login`, `/student/login`, `/apply/login` — auth page template (doc 10 §7.3). Fields: identifier, password, remember me. No reset by email: a forgotten password is replaced by the IT help desk, for applicants by the admissions office. First login → `/…/change-password` (current, new, confirm, strength meter: ≥ 10 chars, upper, lower, digit).

---

# Applicant Portal `/apply/*`

**Built in v6.0 (2026-12-28), rules docs/13 §7.0 AD16–AD20.** It keeps the public header and footer, because an applicant is still a visitor of the website; under the header a bar carries the applicant's name, *My applications*, *Account* and *Sign out*. Mobile first.

| Route | Page | Content |
|---|---|---|
| `/apply` | Online application | The public wizard (P-04). Signed in, it has no password step and the email is fixed. |
| `/apply/login` | Sign in | Email, password. "Forgot your password?" sends the applicant to the admissions office (AD16). |
| `/apply/password` | New password | After a one-time password, before anything else opens. |
| `/apply/home` | My applications | One card for each application: number, programmes, stage track and **the one next thing to do** (pay, upload, correct, print the slip, answer the offer). An open cycle without an application shows *Start application*. |
| `/apply/applications/:id` | Application | Stage track, the next step, then tabs: Documents (upload, replace) · Fees (print voucher) · Test and results (slip, marks, interviews, merit) · Details · Updates and complaints. An offer stands above the tabs with its last day, *Accept* and *Decline*. |
| `/apply/applications/:id/edit` | Correct details | Only while a correction is requested (AD18). |
| `/apply/account` | Account | Mobile number, change password. |
| `/print/entry-slip/:id` | Roll-number slip | A4, with the uploaded photograph. |

Rules: never show reviewer names or internal notes; another applicant's id answers 404; `:id` is the public id; all money is shown with challan number and due date. **Not built:** a register page and one-time codes (they need email), payment proof upload (payments arrive through the bank file).

## v4.0 changes

- **P-01 Home:** the About photo is a lazily loaded `PhotoStack` (the main photo and two campus building photos layered in depth, turning towards the pointer). Statistic tiles turn in once; public cards tip towards the reader on hover. Touch screens and reduced motion get the still version.
- Page heroes and section headings carry a title only, without an explanation line. Empty states keep their text.
