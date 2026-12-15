# 10 — Design System (every visual decision lives here)

> Status: **v2.2** — 2026-12-14 (v2.0 “one red” palette, v2.1 compact controls, page groups, full-page forms, v2.2 header-only form actions, loaders, motion). Changes from v1.0 are listed in §0. System context: `Campus_Management_Backend/docs/01-SYSTEM_ARCHITECTURE.md`.
> Implementation: tokens in `src/styles/tokens.css`, components in `src/shared/ui/*`. **No page may define its own colours, font sizes, shadows or button styles.** If something is missing, add it here first, then to `shared/ui`.

## 0. What changed in v2.x (2026-12-14)

| Area | v2.x rule |
|---|---|
| Palette | **One red.** Crimson brand scale is the only accent. Every former teal / indigo / violet / sky / orange token maps to a crimson or slate shade; `info` is neutral slate. Charts lead with brand-600, then brand tints (`#e4637f`, `#f29bb0`), then slate. |
| Fonts | Portals: **Geist Variable** (UI + headings). Public site (`.site-public`): **Fraunces** display serif + **Manrope** body. |
| Weights | Portals never use 700/800 — headings are 600. Page title 22 px. |
| Controls | Inputs, selects, toolbar search/filters and `md` buttons are **36 px** (was 40). Labels 13 px. |
| Forms (v2.2) | No side drawers and **no bottom footer**. A form page has ONE sticky header: back arrow · title + description · “Unsaved changes” dot · Cancel + primary action (right). `Drawer`/`FormPage` (overlay over the content area, sidebar stays) and `FormBar` (route pages such as A-313) both render it. Ctrl/⌘+S submits; Esc goes back; leaving a dirty form asks “Discard unsaved changes?” **inline in the header** (Keep editing · Discard). Esc that closes an open menu/calendar never closes the form. Invalid submit scrolls to the first invalid field. Long forms use `FormSection` (title + hint left, fields right). |
| Navigation | One sidebar entry per module. The module bar shows **groups**; a group of several pages is one workspace with **segmented tabs** in its header (§7.1). |
| Smoothness | Tables keep the previous rows (dimmed, 2 px progress bar) while a new page / filter / sort loads; pagination keeps its last values; route changes fade in 180 ms; group header never re-mounts. |
| Motion (v2.2) | List → form: `form-in` 280 ms (slide up + fade), form → list: `form-out` 180 ms; route change: `page-in` 240 ms; a 2 px crimson `RouteProgress` bar runs on every navigation. All motion is off under `prefers-reduced-motion`. |
| Loaders (v2.2) | `BrandLoader` (crimson orbit ring + N mark) for app/portal boot; `PageSkeleton` (list / dashboard variants) for lazy pages; tables keep previous rows while refreshing. No bare spinners on pages. |
| Dialogs (v2.2) | Never `window.alert/confirm/prompt`. Use `usePrompt()` (`PromptDialog`) for reason/date/lookup inputs and info results (e.g. temporary passwords). |
| Menus (v2.2) | Select/Popover content opens below the trigger, flips above only when there is no room, and keeps 120 px clear of the top bars (`collisionPadding`). Tables default to `whitespace-nowrap`; only long-text columns (name, title, description, notes…) wrap. |

## 1. Design principles

1. **Calm, academic, trustworthy.** Plenty of white space, one strong brand colour used sparingly, neutral surfaces.
2. **Data first in portals.** Admin/teacher/student portals are dense but readable: 14 px base, clear tables, sticky headers.
3. **Expressive public site.** Large photography, display type, generous section spacing, subtle motion.
4. **One component, one look.** A button, badge or table looks identical in every portal.
5. **Accessible by default.** WCAG 2.2 AA contrast, visible focus ring, keyboard-complete, `prefers-reduced-motion` respected.

## 2. Colour tokens

Brand = **Northbridge Crimson** (kept from the current palette). Neutrals are slate-tinted. Defined as CSS variables, exposed to Tailwind v4 via `@theme`.

### 2.1 Brand scale

| Token | Hex | Use |
|---|---|---|
| `--brand-50` | `#FDF2F4` | Tinted backgrounds, selected rows |
| `--brand-100` | `#FCE7EC` | Soft badges, hover on ghost brand |
| `--brand-200` | `#F9C9D4` | Borders on brand-soft surfaces |
| `--brand-300` | `#F29BB0` | Charts |
| `--brand-400` | `#E4637F` | Charts, illustrations |
| `--brand-500` | `#CC2A4C` | Charts primary series |
| `--brand-600` | `#B01030` | **Primary** (buttons, links, active nav) |
| `--brand-700` | `#930D28` | Primary hover |
| `--brand-800` | `#760B21` | Primary pressed, footer background |
| `--brand-900` | `#4F0716` | Public hero overlays |

### 2.2 Accent (gold — academic highlight, use for awards, dean's list, featured)

`--gold-100 #FEF6E0` · `--gold-500 #D4A017` · `--gold-700 #8A6A0C`

### 2.3 Neutrals (slate)

`--gray-0 #FFFFFF` · `--gray-25 #FBFBFC` · `--gray-50 #F7F7F9` (page bg) · `--gray-100 #EEF0F3` (subtle fill) · `--gray-200 #E3E6EB` (borders) · `--gray-300 #CDD2DA` (input borders) · `--gray-400 #9AA3B2` (placeholder) · `--gray-500 #6B7385` (secondary text) · `--gray-600 #4B5263` · `--gray-700 #343A48` · `--gray-800 #1F2430` · `--gray-900 #111827` (primary text)

### 2.4 Semantic

| Intent | Bg (soft) | Border | Solid / text |
|---|---|---|---|
| success | `#ECFDF3` | `#ABEFC6` | `#067647` |
| warning | `#FFFAEB` | `#FEDF89` | `#B54708` |
| danger | `#FEF3F2` | `#FECDCA` | `#B42318` |
| info | `#EFF8FF` | `#B2DDFF` | `#175CD3` |
| neutral | `#F2F4F7` | `#E4E7EC` | `#344054` |

### 2.5 Role aliases (what components use)

| Alias | Light value |
|---|---|
| `--bg-page` | gray-50 (portals) / gray-0 (public) |
| `--bg-surface` | gray-0 |
| `--bg-subtle` | gray-100 |
| `--bg-sidebar` | gray-900 `#111827` (admin), gray-0 (student/teacher) |
| `--text-primary` | gray-900 |
| `--text-secondary` | gray-500 |
| `--text-on-brand` | `#FFFFFF` |
| `--border-default` | gray-200 |
| `--border-strong` | gray-300 |
| `--focus-ring` | `0 0 0 3px rgb(176 16 48 / 0.25)` + 1px brand-600 border |

**Dark mode:** portals only, phase 5; aliases switch, components unchanged. Public site is light only.

### 2.6 Portal identity (same system, different accent strip)

| Portal | Sidebar | Top-bar accent | Login illustration |
|---|---|---|---|
| Admin | Dark (gray-900) with brand-600 active indicator | none | Campus aerial photo |
| Teacher | White, active item brand-50 bg + brand-700 text | 3 px top border **teal `#0E9384`** | Lecture hall photo |
| Student | White, active item brand-50 bg + brand-700 text | 3 px top border **indigo `#444CE7`** | Students on campus photo |
| Applicant | No sidebar, top nav + stepper | brand-600 | Admissions banner |

### 2.7 Vivid accents & gradients (admin dashboards only)

Dashboard-type pages (A-001, A-200, module overviews) use an energetic "bento" look; list, form and detail pages stay calm and neutral.
- **Hero**: `--gradient-aurora` (brand-900 → brand-700 → brand-500 → orange) with soft blurred glow blobs and a faint dot grid; white text; glass cards inside (`bg-white/10`, `ring-white/15`, `backdrop-blur`).
- **KPI tiles**: one gradient each, in this order — `--gradient-indigo`, `--gradient-teal`, `--gradient-sunset`, `--gradient-ocean` (extra: `--gradient-violet`, `--gradient-gold`). White text, number counts up on load, a tiny real-data visual (sparkline, mini bars or ring) in the corner. Text on gradients is always white ≥ 14 px semibold or ≥ 24 px — every gradient start colour passes 3:1 with white for large text.
- **Panels**: white, `rounded-2xl`, `shadow-card`, a 3 px coloured accent dot/line beside the title.
- **Charts**: the vivid accent colours above, gradients for area fills, rounded bar ends.
- **Motion**: panels fade-up 12 px with a 40 ms stagger, numbers count up over 0.9 s; everything is disabled under `prefers-reduced-motion`.

Tokens live in `src/styles/tokens.css` (`--color-*-400/500` vivid partners, `:root --gradient-*`).

## 3. Typography

Portals: **Geist Variable** for everything (`--font-display` = `--font-sans` = Geist). Public site: **Fraunces Variable** (display) + **Manrope Variable** (body), switched by the `.site-public` class on the public shell. The table below is the portal scale; public display sizes use Fraunces at weight 500–600.

| Token | Family | Size / line-height | Weight | Use |
|---|---|---|---|---|
| `display-xl` | Manrope | 60 / 68, tracking -0.02em | 800 | Public hero (desktop) |
| `display-lg` | Manrope | 48 / 56 | 800 | Public section heroes |
| `display-md` | Manrope | 36 / 44 | 700 | Public section titles |
| `h1` | Geist | 22 / 28 | 600 | Portal page title / group title |
| `h2` | Geist | 15–16 / 24 | 600 | Card/section titles |
| `h3` | Geist | 15 / 22 | 600 | Form section, dialog title |
| `h4` | Geist | 16 / 24 | 600 | Card header, form section |
| `body-lg` | Geist | 18 / 28 | 400 | Public paragraphs |
| `body` | Geist | 14 / 22 | 400 | **Portal default** |
| `body-sm` | Geist | 13 / 20 | 400 | Table cells, helper text |
| `caption` | Geist | 12 / 16 | 500 | Labels, badges, meta |
| `overline` | Geist | 11 / 16, uppercase, tracking 0.08em | 600 | Sidebar group titles, eyebrow text |
| `mono` | ui-monospace | 13 / 20 | 500 | Codes (`ENG-1-104`, reg. numbers) |

Numbers in tables use `font-variant-numeric: tabular-nums`.

## 4. Spacing, radius, elevation, motion

- **Spacing scale (px):** 0, 2, 4, 6, 8, 12, 16, 20, 24, 32, 40, 48, 64, 80, 96, 128. Portal page padding 24 (desktop) / 16 (mobile). Card padding 20. Public section vertical padding 96 (desktop) / 64 (mobile).
- **Radius:** `--radius-sm 6px` (badges, checkboxes) · `--radius-md 8px` (buttons, inputs) · `--radius-lg 12px` (cards, dialogs, tables) · `--radius-xl 14px` (dashboard cards, form cards) · `--radius-2xl 16px` (public cards, hero media) · `--radius-full` (avatars, pills).
- **Shadows:** `--shadow-xs 0 1px 2px rgb(16 24 40/.05)` (inputs, buttons) · `--shadow-sm 0 1px 3px rgb(16 24 40/.08), 0 1px 2px rgb(16 24 40/.04)` (cards) · `--shadow-md 0 8px 16px -4px rgb(16 24 40/.08)` (dropdowns, hover cards) · `--shadow-lg 0 20px 24px -4px rgb(16 24 40/.10)` (dialogs, drawers).
- **Motion:** `--ease-out cubic-bezier(.22,1,.36,1)`; durations 120 ms (hover/press), 200 ms (dropdowns, tabs), 300 ms (drawers, dialogs), 600 ms (public reveal). Library: `motion` only (remove `framer-motion` duplicate). Disable all non-essential motion under `prefers-reduced-motion`.
- **Breakpoints:** `sm 640` · `md 768` · `lg 1024` · `xl 1280` · `2xl 1536`. Portal content max-width 1440; public content container 1200.
- **Icons:** `lucide-react` only, 16 px in tables/buttons-sm, 18 px buttons-md, 20 px nav, stroke 1.75.

## 5. Components (all in `src/shared/ui`, built on shadcn/Radix)

### 5.1 Button — the single source for every clickable action

| Variant | Rest | Hover | Pressed | Use |
|---|---|---|---|---|
| `primary` | bg brand-600, text white, shadow-xs | bg brand-700 | bg brand-800, translateY(1px) | Main action per view (max **one** per area): Save, Submit, Create |
| `secondary` | bg white, border gray-300, text gray-800, shadow-xs | bg gray-50, border gray-400 | bg gray-100 | Secondary actions: Cancel, Export, Filter |
| `soft` | bg brand-50, text brand-700 | bg brand-100 | bg brand-200 | Tertiary brand actions inside cards: "View all", "Add row" |
| `ghost` | transparent, text gray-700 | bg gray-100 | bg gray-200 | Toolbar, icon buttons, table row actions |
| `danger` | bg danger `#B42318`, text white | `#912018` | `#7A271A` | Delete, Revoke, Reject (always behind ConfirmDialog) |
| `danger-ghost` | text `#B42318` | bg danger-soft | — | Row-level delete in menus |
| `link` | text brand-600, underline on hover | brand-700 | — | Inline links |
| `public-cta` | bg brand-600, radius-full, px 28, h 52, Manrope 600 16 px, arrow icon slides 4 px right on hover | brand-700 + shadow-md | — | Public site "Apply Now", "Explore Programmes" |
| `public-outline` | border 1.5 px white (on image) or brand-600, radius-full | fills white/brand | — | Public secondary CTA |

| Size | Height | Padding-x | Font | Icon |
|---|---|---|---|---|
| `sm` | 32 | 12 | 13 / 600 | 16 |
| `md` (default) | 36 | 14 | 13.5 / 600 | 16 |
| `lg` | 44 | 20 | 15 / 600 | 20 |
| `icon-sm / icon-md` | 32 / 36 square | — | — | 16 / 16 |

States: **focus-visible** → focus ring token; **disabled** → opacity .5, no shadow, `cursor-not-allowed`, tooltip explains why when disabled by permission/state; **loading** → spinner replaces leading icon, label stays, width locked, `aria-busy`. Buttons that the user's permissions don't allow are **hidden**, not disabled (except where disabled+tooltip explains a state, e.g. "Registration window closed").

Button order: right-aligned in footers, **primary on the right**, Cancel left of it; destructive actions left-aligned in dialogs.

### 5.2 Inputs & forms

| Component | Spec |
|---|---|
| `Field` wrapper | Label (caption 500, gray-700) + required `*` in brand-600 · control · helper (body-sm gray-500) or error (body-sm danger, with icon). Gap 6 px |
| `Input` | h 36, radius-md, border gray-300, shadow-xs, px 12; hover border gray-400; focus ring; error border danger + soft danger ring; prefix/suffix slots (icons, "PKR", "%") |
| `Textarea` | 4 rows default (min-h 80), auto-grow to 320, character counter when `maxLength` |
| `Select` | Always use the shared Radix-based `Select` (or `FilterSelect` in toolbars) styled with `bg-white`, `border-ink-300`, `radius-md`, `shadow-overlay` menu, `ink-50` hover, and `brand-50` / `brand-700` active item (never raw native `<select>`); >10 options → `Combobox` / `AsyncSelect` with search |
| `Combobox` / `AsyncSelect` | Searches `/admin/lookups/*`, debounced 250 ms, shows code + label (`CS-101 · Programming Fundamentals`) |
| `MultiSelect` | Chips inside, max 3 visible + "+n" |
| `DatePicker` / `DateRangePicker` | Displays `13 Dec 2026`; sends ISO `2026-12-13` |
| `DateTimePicker` | Always use the shared `DateTimePicker` (`src/shared/ui/DateTimePicker.jsx`) built on `Popover` + `Calendar` (`react-day-picker`) + 12-hour `Select` time controls (`Hour`, `Minute` in 15-min steps, `AM`/`PM`) instead of raw `<input type="datetime-local">` |
| `TimePicker` | 15-min steps, shows `09:30 AM` |
| `Checkbox` / `Radio` | 16 px, radius-sm, checked brand-600 |
| `Switch` | 36×20, on brand-600, for immediate settings (not for form submit fields) |
| `FileUpload` | Dropzone (dashed gray-300, radius-lg, 120 px), shows accepted types & max size, list of files with progress, preview thumbnails for images/PDF icon |
| `CurrencyInput` | Right-aligned, thousands separators, "PKR" prefix |
| `PhoneInput` | `+92` default, format `0300-1234567` |
| `CnicInput` | Mask `00000-0000000-0` |

**Form layout rules**
- Every create/edit form is a **full-page form** (`Drawer`/`FormPage` in `shared/ui/Drawer.jsx`): it covers the list (sidebar stays), widths `form` 840 / `preview` 960 / `wide` 1120. Long forms use `FormSection` (title + hint in a 220 px left column, fields right on ≥ lg; stacked inside narrow wizards).
- Two-column grid on ≥ md for short fields; full width for textareas, uploads, tables.
- Sticky footer bar on full-page forms: `Cancel` (secondary) · `Save draft` (secondary, optional) · `Save` (primary).
- Validation with **react-hook-form + zod**; server `422` errors mapped to fields; scroll to first error.
- Unsaved changes → confirm on navigate away.
- `409 VERSION_CONFLICT` → dialog "This record was changed by {name} at {time}" with **Reload** (primary) and **Copy my changes** (secondary).

### 5.3 Data display

| Component | Spec |
|---|---|
| `PageHeader` | Breadcrumbs (caption, gray-500) · h1 title + optional status badge · description (body gray-500) · right: actions (max 1 primary + 2 secondary + overflow menu) · optional tabs underneath |
| `Card` | bg surface, border gray-200, radius-lg, shadow-sm, header (h4 + actions) with bottom border, body p-20 |
| `StatCard` (KPI) | Label (caption gray-500) · value (Manrope 28/700 tabular) · delta chip (▲ success / ▼ danger, "vs last term") · optional sparkline · icon tile 40 px brand-50 / brand-600 |
| `DataTable` | See §5.4 |
| `DescriptionList` | Label/value grid, 2–3 columns, label caption gray-500, value body gray-900; `—` for empty |
| `StatusBadge` | Pill, caption 500, 6 px dot; colour from the status map (§6) — **never ad-hoc colours** |
| `Avatar` | 24/32/40/64/96, initials fallback on brand-100 / brand-700 |
| `Timeline` | Vertical, 8 px dots by intent, actor + time (relative, tooltip absolute) |
| `Tabs` | Underline style in pages (2 px brand-600 indicator), pill style inside cards; counts as neutral badge |
| `Stepper` | Horizontal on ≥ md, vertical on mobile; states complete (brand check), current (brand ring), upcoming (gray), error (danger) |
| `EmptyState` | 48 px icon in gray-100 circle · h3 · body gray-500 · primary action if user can create |
| `Skeleton` | gray-100 → gray-200 shimmer; tables show 8 skeleton rows matching column widths |
| `ErrorState` | danger icon · message · requestId (mono, copyable) · Retry button |
| `Calendar` / `TimetableGrid` | Days as columns, periods as rows (from `teaching_periods`); event blocks coloured by course (8-colour categorical palette from brand-300, teal, indigo, gold, emerald, sky, violet, orange at 15 % bg / 100 % left border) |
| `Charts` | Recharts; categorical palette above; grid lines gray-100; tooltips = Card style |

### 5.4 DataTable (used by every list page)

```
┌ Toolbar ────────────────────────────────────────────────────────────────────────────┐
│ [🔍 Search…        ]  [Status ▾] [Building ▾] [+ Filter]     [Columns ▾] [Export ▾] │
│ Active filter chips:  Status: Active ✕   Building: ENG ✕   Clear all                │
├─────────────────────────────────────────────────────────────────────────────────────┤
│ ☐ │ Code ▲ │ Name           │ Type      │ Capacity │ Status      │            ⋯ │
│ ☐ │ ENG-1-104 │ Computer Lab 3 │ Lab │ 40 │ ● Active     │ [View] [⋯]   │
├─────────────────────────────────────────────────────────────────────────────────────┤
│ 3 selected: [Change status] [Export] [Delete]            Rows 1–25 of 312  ‹ 1 2 … › │
└─────────────────────────────────────────────────────────────────────────────────────┘
```

- Server-side pagination/sort/filter; state synced to URL query (`?page=2&status=active`) so links are shareable.
- Header: caption 600 gray-600 on gray-25, sticky; row h 52 (comfortable) / 40 (compact toggle); row hover gray-25; selected row brand-50.
- First column = identifier (mono code or avatar+name) and is the link to detail.
- Row actions: one visible `View` ghost button + `⋯` menu (Edit, status actions, Delete last in danger).
- Bulk-action bar appears when rows selected.
- Empty, loading (skeleton), error states built in. "No results for filters" variant with **Clear filters**.
- Column visibility persisted per user in localStorage (UI preference only — never domain data).
- Mobile (< md): rows become stacked cards showing 3 priority columns.

### 5.5 Overlays & feedback

| Component | Spec |
|---|---|
| `Dialog` | max-w 480 (confirm) / 640 (form) / 880 (preview); radius-lg; shadow-lg; overlay gray-900 / 50 % + 2 px blur; title h3; close icon top-right; Esc closes unless dirty |
| `ConfirmDialog` | Icon tile (danger/warning), title "Delete room ENG-1-104?", consequence text, for irreversible actions **type-to-confirm** the code; buttons Cancel / danger action |
| `Drawer` (Sheet) | Right side, 560 px (form) / 720 px (detail preview) / 960 px (wide), floating with `12 px` viewport inset (`8 px` mobile) and smooth `rounded-2xl` top & bottom corners, blurred non-blocking backdrop, clean header (no divider line or top-right cross icon), and form action buttons placed directly below the form content |
| `Toast` (`MorphToaster`) | Top-center MorphIsland pill (`bg-black text-white rounded-full`), `motion/react` spring transition, circular status icon (`#3ecf6e` check for success, rose for error), 4 s auto-dismiss; mounted globally in `App.jsx` via `<MorphToaster />` |
| `Tooltip` | gray-900 bg, white caption, 6 px radius, 300 ms delay |
| `DropdownMenu` | shadow-md, radius-md, items h 36, icons 16, danger items last after separator |
| `Banner` (inline alert) | Full-width inside page: intent colours, icon, title, text, optional action (used for holds, closed windows, read-only states) |
| `CommandPalette` | `Ctrl/⌘ + K` in admin: jump to any page the user can access + search students/employees/rooms |

## 6. Status → colour map (single list for the whole app)

| Intent | Statuses |
|---|---|
| success | `active`, `approved`, `published`, `paid`, `verified`, `enrolled`, `present`, `passed`, `completed`, `cleared`, `available`, `confirmed`, `hired`, `posted` |
| info | `submitted`, `under_scrutiny`, `in_progress`, `registration`, `scheduled`, `issued`, `offered`, `current`, `reserved`, `on_loan` |
| warning | `draft`, `pending`, `pending_verification`, `partially_paid`, `on_leave`, `probation`, `under_maintenance`, `correction_requested`, `waitlisted`, `late`, `planned`, `under_construction` |
| danger | `rejected`, `overdue`, `suspended`, `dismissed`, `absent`, `failed`, `cancelled`, `revoked`, `expired`, `closed` (facilities), `lost`, `terminated` |
| neutral | `archived`, `retired`, `withdrawn`, `inactive`, `graduated`, `closed` (terms/cycles), `vacated` |

Labels are humanised (`pending_verification` → "Pending verification").

## 7. Layout shells

### 7.1 Portal shell (admin / teacher / student)

```
┌──────────┬───────────────────────────────────────────────────────────────────────┐
│  LOGO    │  [☰]  🔍 Search (Ctrl K)                    [Term: Fall 2026 ▾] 🔔 (3) [AR ▾] │  top bar h 64, white, bottom border
│          ├───────────────────────────────────────────────────────────────────────┤
│ OVERVIEW │  Home / Campus / Rooms                                                │
│ ▣ Dashbd │  Rooms                                   [Export] [+ Add room]        │  PageHeader
│ CAMPUS   │  Manage every room across 12 buildings                                │
│ ▸ Build. │  ┌──────────────────────── content ───────────────────────────────┐  │
│ ▸ Rooms  │  │                                                                │  │
│ …        │  └────────────────────────────────────────────────────────────────┘  │
│ [≡ coll.]│                                                                       │
└──────────┴───────────────────────────────────────────────────────────────────────┘
 sidebar 264 px (collapsed 72 px, icons + tooltips), nav item h 40, group overline titles,
 active item: left 3 px brand bar (admin dark) / brand-50 fill (light sidebars)
```

- Sidebar is generated from the **nav config** (`portals/<p>/nav.ts`) filtered by permissions — one config, no hard-coded menus in layouts.
- Mobile (< lg): sidebar becomes an off-canvas drawer; top bar keeps search icon, notifications, avatar.
- Profile menu: name, role(s), portal switcher (if multiple entitlements), My profile, Change password, Sign out.
- **Command palette** (Ctrl/⌘ K, also the top-bar search button): lists every page the user may see (same permission-filtered nav config), filter as you type, ↑/↓ + Enter, Esc closes.
- Sidebar collapsed state is remembered per browser (`localStorage`).
- **Module bar + page groups (v2.1, admin).** The sidebar has ONE entry per module. Under the top bar a sticky module bar lists the module's **groups** (e.g. Academics → Overview · Structure · Curriculum · Term planning · Scheduling). Groups are declared in `portals/admin/nav.js` (`section` on a page, or the `GROUPS` map); a page without a group is its own group. On a group's list pages the shell renders `PageGroupHeader` (group title left, segmented tabs right) once, and each page's `PageHeader` collapses to one row (description · actions) — no breadcrumb or duplicate title. Detail and form pages (e.g. `/applications/:id`, `/applications/walk-in`) keep the full `PageHeader` with breadcrumbs. Pages flagged `tab: false` (e.g. *New employee*) belong to a group without a tab.
- Term selector (teacher/student/admin academic pages) sets the global `termId` in URL.

### 7.2 Public shell

- **Utility bar** (h 36, brand-800, white caption): phone · email · Admissions · Careers · Library · FAQs. **The public website never links to any portal** (admin, student, teacher, staff): portals live on their own base routes (`/admin`, `/student`, `/teacher`) that staff and students reach directly.
- **Main nav** (h 80, white, sticky, shrinks to 64 with shadow-sm on scroll): logo · About · Academics ▾ (mega-menu: faculties with departments, featured programmes, image card) · Admissions ▾ · Campus Life ▾ · Research · News & Events · Careers · [Apply Now `public-cta`].
- **Footer** (brand-900 bg, white/70 % text): 4 columns (About, Academics, Admissions, Quick links), contact + map, social icons, newsletter (optional), bottom bar © + legal links.

### 7.3 Auth pages (all portal logins)

Split screen ≥ lg: left 55 % full-bleed photo with brand-900 → transparent gradient, quote/tagline in white display-md; right 45 % white panel, centred 400 px card: logo, "Welcome back" h1, portal-specific sub-text, identifier + password fields, "Remember me", "Forgot password?" link, primary button full-width lg, footer note "Authorised staff only. Sign-ins are recorded." — **no links to other portals or to the public site**. Left panel also lists 3 short value points (icon tile + title + one line). Password field has show/hide and a Caps Lock hint; "Forgot password?" opens a dialog (staff resets go through IT until P2 self-service). Mobile: photo becomes 160 px header.

## 8. Writing style (microcopy)

- Sentence case everywhere ("Add room", not "Add Room").
- Buttons are verbs: "Create building", "Publish results", "Approve 12 requests".
- Confirmations name the object and the consequence: "Publishing makes results visible to 248 students. This cannot be undone."
- Empty states tell what the thing is and how to start: "No rooms yet — Rooms belong to buildings. Add your first room to start scheduling classes."
- Dates absolute in tables (`13 Dec 2026`), relative in feeds ("2 h ago").

## 9. Accessibility checklist (per page, enforced in review)

Contrast ≥ 4.5:1 text / 3:1 UI · all interactive elements reachable by Tab in visual order · visible focus ring · icon-only buttons have `aria-label` · forms: label `for`, `aria-describedby` for helper/error, `aria-invalid` · dialogs trap focus and return it · tables have `<caption>` (visually hidden) and `scope` headers · status never conveyed by colour alone (dot + text) · images have alt text (decorative = empty alt) · skip-to-content link in every shell.

## v2.3 (2026-12-15) — shared component rules

| Rule | Detail |
| --- | --- |
| Tabs | `Tabs` works controlled (`value` + `onValueChange`) or uncontrolled. Uncontrolled it opens `defaultValue`, else the first tab — never render a tab set with no selection. |
| Empty tables | `DataTable` always renders an empty state. Pass `empty` for a specific message; without it a neutral "Nothing here yet" is shown. Never leave a blank panel. |
| Select values | `Select` puts `name` on its hidden input, so `FormData` reads the chosen value and never Radix's internal empty-option sentinel. An unset optional select submits `''`. |
| Dates | Render dates with `formatDate` / `formatTime` / `formatDateTime` from `shared/lib/format`. Never `toLocaleString()` / `toLocaleDateString()` in a page. |
| Filter chips | Build chip labels with `filterChipLabel(key, value, displays)` — never show a raw `filter[xId]: 3`. |
| Grid toolbars | Use `minmax(0,1fr)` for flexible grid columns so a long value cannot push the action button off-screen. |
| Detail panels | A row action that reveals a panel further down the page must name its subject in the panel heading and `scrollIntoView` the panel, so the click visibly does something. |
| Numeric rows | A repeating row of unlabelled number inputs needs a header row (component / type / total marks / weight). |
