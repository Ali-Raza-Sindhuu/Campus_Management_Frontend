# 10 — Design System (every visual decision lives here)

> Status: **v5.0** — 2026-12-27 (flat colours, compact shell, photo mastheads). **Where an older section differs, §12 at the end of this file wins.** Changes from v1.0 are listed in §0. System context: `Campus_Management_Backend/docs/01-SYSTEM_ARCHITECTURE.md`.
> Implementation: tokens in `src/styles/tokens.css`, components in `src/shared/ui/*`. **No page may define its own colours, font sizes, shadows or button styles.** If something is missing, add it here first, then to `shared/ui`.

## 0. What changed in v2.x (2026-12-14)

| Area | v2.x rule |
|---|---|
| Palette | **One red.** Crimson brand scale is the only accent. Every former teal / indigo / violet / sky / orange token maps to a crimson or slate shade; `info` is neutral slate. Charts lead with brand-600, then brand tints (`#e4637f`, `#f29bb0`), then slate. |
| Fonts | Portals: **Geist Variable** (UI + headings). Public site (`.site-public`): **Instrument Sans** display + **Inter** body (v3.0; was Fraunces + Manrope). |
| Weights | Portals never use 700/800 — headings are 600. Page title 22 px. |
| Controls | Inputs, selects, toolbar search/filters and `md` buttons are **36 px** (was 40). Labels 13 px. |
| Forms (v2.2) | No side drawers and **no bottom footer**. A form page has ONE sticky header: back arrow · title + description · “Unsaved changes” dot · Cancel + primary action (right). `Drawer`/`FormPage` (overlay over the content area, sidebar stays) and `FormBar` (route pages such as A-313) both render it. Ctrl/⌘+S submits (the header submit, else a body button marked `data-save` such as a marks grid’s “Save marks”); Esc goes back; leaving a dirty form asks “Discard unsaved changes?” **inline in the header** (Keep editing · Discard). Esc that closes an open menu/calendar never closes the form. Invalid submit scrolls to the first invalid field. Long forms use `FormSection` (title + hint left, fields right). |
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
| `--focus-ring` | Colour of the 3px focus ring (`shadow-focus`): crimson, navy in the teacher portal, lighter in the dark theme; with a 1px brand-600 border |

**Dark mode:** portals only, phase 5; aliases switch, components unchanged. Public site is light only.

### 2.6 Portal identity

Each portal has its own colour and its own shell: §12.6.

### 2.7 Gradients

Removed in v5.0. No gradient, glow, colour fade or tinted card anywhere, in portals or on the public site. See §12.

### 2.8 Dark theme (v2.4)

The portals ship a dark theme. It is **tokens only**: `.dark` on `<html>` re-points the values in `tokens.css`, so every component and page follows with no markup change. **A component or page may never define its own dark colours** (no `dark:` utilities in pages) — if something reads wrong in dark, fix the token.

| Token group | Dark behaviour |
|---|---|
| Neutrals | The ink scale inverts: `ink-0` is the darkest surface (`#14161c`), `ink-900` the brightest text (`#f5f7fa`). Existing `bg-ink-50` / `text-ink-900` pairs keep their meaning. |
| `white` / `black` | Also tokens in Tailwind v4, so they are re-pointed too (`white` → `#14161c`). This is why the hundreds of existing `bg-white` cards and `text-white` buttons flip correctly without being touched. |
| Brand | Crimson lightens (`brand-600` → `#ef7087`) so it stays legible on dark surfaces; `brand-50`/`100` become dark crimson tints for fills. |
| Semantic | `success` / `warning` / `danger` follow the same pattern: dark tint for `-50`/`-200`, light text colour for `-700`. |
| Elevation | Shadows deepen to black alphas; the focus ring uses the lightened crimson. |

Switching: the light/dark button in the portal top bar (§7.1). The choice is stored per browser in `localStorage` (`nbu.theme`); with nothing stored the portal follows the operating system (`prefers-color-scheme`). The hook is `src/shared/lib/theme.js` (`useTheme`, `readTheme`, `applyTheme`). The **public website is always light** — leaving the portal shell removes the class.

## 3. Typography

Portals: **Geist Variable** for everything (`--font-display` = `--font-sans` = Geist). Public site (v3.0): **Instrument Sans Variable** (display) + **Inter Variable** (body), switched by the `.site-public` class on the public shell and defined in `src/styles/public.css`. The table below is the portal scale; the public scale is in the v3.0 section at the end of this file.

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
| `public-cta` | bg brand-600, radius-full, display font 500, no shadow; arrow nudges 2 px on hover | brand-700 | translateY(1px) | Public site "Apply now" (one per area) |
| `public-outline` | 1 px ink-300 border, white bg, ink-900 text, radius-full (v3.0) | fills ink-900, white text | — | Public secondary CTA on light surfaces |
| `public-outline-light` | 1 px white/35 border, white text, radius-full | fills white, ink-950 text | — | Public secondary CTA on photos / night surfaces |

| Size | Height | Padding-x | Font | Icon |
|---|---|---|---|---|
| `sm` | 32 | 12 | 13 / 600 | 16 |
| `md` (default) | 36 | 14 | 13.5 / 600 | 16 |
| `lg` | 44 | 20 | 15 / 600 | 20 |
| `icon-sm / icon-md` | 32 / 36 square | — | — | 16 / 16 |

States: **focus-visible** → focus ring token; **disabled** → plain grey (`ink-200` with `ink-500` words), never a pale copy of the colour, `cursor-not-allowed`, tooltip explains why when disabled by permission/state; **loading** → spinner replaces leading icon, label stays, width locked, `aria-busy`. Buttons that the user's permissions don't allow are **hidden**, not disabled (except where disabled+tooltip explains a state, e.g. "Registration window closed").

Button order: right-aligned in footers, **primary on the right**, Cancel left of it; destructive actions left-aligned in dialogs.

### 5.2 Inputs & forms

| Component | Spec |
|---|---|
| `Field` wrapper | Label (caption 500, gray-700) + required `*` in brand-600 · control · helper (body-sm gray-500) or error (body-sm danger, with icon). Gap 6 px |
| `Input` | h 36, radius-md, border gray-300, shadow-xs, px 12; hover border gray-400; focus ring; error border danger + soft danger ring; prefix/suffix slots (icons, "PKR", "%") |
| `Textarea` | 4 rows default (min-h 80), auto-grow to 320, character counter when `maxLength` |
| `Select` | Always use the shared Radix-based `Select` (or `FilterSelect` in toolbars) styled with `bg-white`, `border-ink-300`, `radius-md`, `shadow-overlay` menu, `ink-50` hover, and `brand-50` / `brand-700` active item (never raw native `<select>`). Every dropdown includes an inline search field that filters its options. |
| `Combobox` / `AsyncSelect` | Searches `/admin/lookups/*`, debounced 250 ms, shows code + label (`CS-101 · Programming Fundamentals`) |
| `MultiSelect` | Chips inside, max 3 visible + "+n" |
| `DatePicker` / `DateRangePicker` | Displays `13 Dec 2026`; sends ISO `2026-12-13` |
| `DateTimePicker` / `DatePicker` | Always use the shared pickers (`src/shared/ui/DateTimePicker.jsx`) built on `Popover` + `Calendar` (`react-day-picker`) instead of raw date/datetime inputs. `DateTimePicker` adds 12-hour `Select` time controls (`Hour`, `Minute` in 15-min steps, `AM`/`PM`). Clicking the calendar caption opens a year-first picker, then a month picker, with the same crimson/slate calendar styling throughout the project. |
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
| `PageHeader` | Breadcrumbs (caption, gray-500) · h1 title + optional status badge · description only when it says something the page does not · right: actions (max 1 primary + 2 secondary + overflow menu). Inside a `PageGroup` (pages that share one row of tabs) the actions move beside the tabs, so there is one header row, not two |
| `Card` | bg surface, border gray-200, radius-lg, shadow-sm, header (h4 + actions) with bottom border, body p-20 |
| `StatCard` (KPI) | One card per figure, never a joined strip. Label 13 px gray-500 · value 28/600 tabular · one short fact. `stat-card` gives the hover: the card lifts and its edge darkens |
| `DataTable` | See §5.4. `totals` adds a last row of sums |
| `DescriptionList` | Label/value grid, 2–3 columns, label caption gray-500, value body gray-900; `—` for empty |
| `StatusBadge` | 8 px dot + plain words, no pill; colour from the status map (§6) — **never ad-hoc colours**. `Badge dot` looks the same; `Badge` without a dot is a label on a neutral fill |
| `Avatar` | 24/32/40/64/96, initials fallback on brand-100 / brand-700 |
| `Timeline` | Vertical, 8 px dots by intent, actor + time (relative, tooltip absolute) |
| `Tabs` | Underline style in pages (2 px brand-600 indicator), pill style inside cards; counts as neutral badge |
| `Stepper` | Horizontal on ≥ md, vertical on mobile; states complete (brand check), current (brand ring), upcoming (gray), error (danger) |
| `EmptyState` | 28 px line icon in gray-400 · 15 px title · one short line · primary action if user can create. In a table card it has no border of its own |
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

### 7.1 Portal shell (admin / teacher / student) — v2.4

**One surface.** Sidebar, top bar and content area share the same grey (`ink-50`); nothing draws a line between them. White is reserved for what sits *on* the surface — cards, panels, tables, the active nav item and the search field. There is no border or shadow between the sidebar and the content, and none under the top bar.

```
┌───────────────────┬──────────────────────────────────────────────────────────────┐
│  N  Northbridge   │ [▥]  🔍 Search          Ctrl K            ☾   🔔   (AR)      │ top bar h 64, ink-50, NO bottom border
│     ADMIN PORTAL  │                                                              │
│                   │  ╭────────────────────────────────────────────────────────╮  │
│ OVERVIEW          │  │ ▦ Academics                                            │  │ module header card (admin, §13 §1)
│ ▣ Overview        │  ├────────────────────────────────────────────────────────┤  │ rounded-2xl, white, ring ink-200
│ ACADEMIC AFFAIRS  │  │ Overview  Structure  Curriculum  Term planning  …      │  │ active: crimson label + 2 px underline
│ ▣ Academics  ◀━━━ │  ╰────────────────────────────────────────────────────────╯  │
│ ▣ Registration    │                                                              │
│ ▣ Examinations    │   Structure                        [Faculties|Departments…]  │ PageGroupHeader
│ …                 │   ╭──────────────────────── content ─────────────────────╮   │
│                   │   │  white cards / tables on the grey                    │   │
└───────────────────┴──────────────────────────────────────────────────────────────┘
 sidebar 264 px (collapsed 72 px, icons + tooltips), nav item h 40, group overline titles,
 active nav item: white pill — `bg-white shadow-xs ring-1 ring-ink-200`, crimson icon (no left bar)
```

- Sidebar is generated from the **nav config** (`portals/<p>/nav.js`) filtered by permissions — one config, no hard-coded menus in layouts.
- **Sidebar holds navigation only.** No support, settings, log-out, profile card or collapse control at its foot — everything about the person lives in the top bar.
- The sidebar scrollbar is invisible until the sidebar is hovered, so its track never reads as a divider.
- **Top bar (h 64, `ink-50`, no border).** Left → right: sidebar toggle (`PanelLeft`), search field (white, `ink-200` ring, opens the command palette, `Ctrl K` hint); then right-aligned: **light/dark toggle** (§2.8), **notifications bell**, **profile avatar** (icon only — the account menu opens from it). Nothing else; the portal never puts a page action here.
- Mobile (< lg): sidebar becomes an off-canvas drawer; the top bar keeps the menu button, search, and the three right-hand icons.
- Profile menu: name, email, role chips, My profile, Change password, Sign out.
- **Command palette** (Ctrl/⌘ K, also the top-bar search field): lists every page the user may see (same permission-filtered nav config), filter as you type, ↑/↓ + Enter, Esc closes.
- Sidebar collapsed state is remembered per browser (`localStorage`); its width is published as `--app-sidebar-w`, and the fixed chrome height as `--app-chrome-h` (64 px, or 185 px when the module header card is shown), which full-page forms read so they start below it.
- **Module header + page groups (v2.1, card in v2.4, admin).** The sidebar has ONE entry per module. Under the top bar a sticky **module header card** names the module and lists its **groups** as tabs (e.g. Academics → Overview · Structure · Curriculum · Term planning · Scheduling) — full spec in `13-PAGES_ADMIN.md` §1. Groups are declared in `portals/admin/nav.js` (`section` on a page, or the `GROUPS` map); a page without a group is its own group. On a group's list pages the shell renders `PageGroupHeader` (group title left, segmented tabs right) once, and each page's `PageHeader` collapses to one row (description · actions) — no breadcrumb or duplicate title. Detail and form pages (e.g. `/applications/:id`, `/applications/walk-in`) keep the full `PageHeader` with breadcrumbs. Pages flagged `tab: false` (e.g. *New employee*) belong to a group without a tab.
- Term selector (teacher/student/admin academic pages) sets the global `termId` in URL.

### 7.1a Student and teacher shell

Replaced in v5.0 by two different shells: §12.6. Figure cards, the day list and the phone bar are shared (`portals/shared`).

### 7.2 Public shell

- **v3.0 (2026-12-18):** colours, heights and footer layout below are superseded by the v3.0 section at the end of this file (night-950 utility bar and footer, 72 px header, footer CTA row). Content and the no-portal-links rule are unchanged.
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

## v2.4 (2026-12-15) — one-surface portal shell, dark theme

| Rule | Detail |
| --- | --- |
| One surface | Sidebar, top bar and content area are all `ink-50`. **No divider, border or shadow between them.** White belongs only to what sits on the surface: cards, panels, tables, the active nav item, the search field. |
| Active nav item | A white pill — `bg-white shadow-xs ring-1 ring-ink-200` with a crimson icon. The v2.1 left 3 px brand bar and the `brand-50` fill are retired. |
| Sidebar foot | Navigation only. No support / settings / log-out / profile / collapse control at the bottom of any portal sidebar. |
| Top bar | Sidebar toggle · search field · (right) light/dark toggle · notifications bell · profile avatar. No page actions, no "View website" link. |
| Module header | The admin module bar is a card (`rounded-2xl`, white, `ring-ink-200`): identity row (crimson icon tile + module name 15 px) over a hairline over the section tabs (15.5 px, active = crimson label + 2 px underline flush to the card's bottom edge). Spec: `13-PAGES_ADMIN.md` §1. |
| Dark theme | Tokens only — see §2.8. No `dark:` utilities in pages or components. |
| Chrome height | `--app-chrome-h` is 64 px, or **185 px** when the module header card is shown. Full-page forms read it. |
| Module overviews | Every module's overview page is one shared page — masthead (no breadcrumb) · four metrics · primary + support · two panels — built only from `ModuleOverview.jsx`. Spec: `13-PAGES_ADMIN.md` §2.1. |
| Section names | Panel titles are one or two plain words (*Faculties*, *Funnel*, *Trend*, *Key dates*); the explanation goes in the description line under the title. |
| Panel filters | A control that changes what a panel shows (period, measure) sits in **that panel's header**, not in the page heading. `PeriodFilter`, or `RankedPanel`'s measure buttons. |
| Chart theme | Charts use the shared theme from that kit (`chartAxis`, `chartGrid`, `OverviewTooltip`, `SERIES`). **Chart colours are tokens, never hex literals**, so charts follow the dark theme. |

## v3.0 (2026-12-18) — public website “Swiss editorial” (portals unchanged)

**Scope.** Only the public website (`PublicShell` → `.site-public`) changed. Admin, teacher and student portals keep v2.4 exactly: Geist, same tokens, same components. Verified in Chrome: `/admin/login` computes `Geist Variable` and has no `.site-public` ancestor.

**Reference (Dribbble, 2026-12-18).** Two most-liked university landing pages, compared side by side:
1. **“Caerwyn University” by Odama** (most popular, 135 ♥ / 29k views): primary reference. Swiss-minimal grotesk type, numbered index labels (`A.01`, `(01)`), grey tile cards, hairline rules, a dark stats band of quiet tiles.
2. **“Paxton University” by Vektora** (100 ♥ / 16k views): borrowed for the big bottom-left photo-hero title and the numbered faculty list (`01  Name  · tags · →`).

Rejected: colourful/illustrated education templates (they clash with the one-red rule, §0).

### Separation rules (hard)
| Rule | Where |
|---|---|
| Public-only CSS lives in `src/styles/public.css`, and every selector there starts with `.site-public` | imported by `globals.css` |
| Public-only components live in `src/shared/ui/public/` (`PageHero`, `Section`, `SectionHeading`, `CoverArt`). They are **not** exported from `@/shared/ui`, so a portal cannot import them by accident. Public pages import them from `@/shared/ui/public` | doc 11 §2 |
| Shared components (`Button`, `Card`, `Badge`, `Field`…) were **not** restyled. The public look comes from the `public-*` Button variants (only the public site and the app-level `RouteError` page use them) plus classes in public components | §5.1 |
| New tokens are additive only: `night-950/900/800/700` (public dark surface) and `ink-950` (public display text). No existing token value changed | `tokens.css` |

### Typography (public)
| Role | Family | Size / weight |
|---|---|---|
| Display (h1–h4) | **Instrument Sans Variable** (`@fontsource-variable/instrument-sans`) | hero 52→84 px / 500; page hero 40→60 px / 500; section title 30→40 px / 500; card title 17–19 px / 500; tracking −0.022em (h1 −0.032em) |
| Body | **Inter Variable** (`cv11`, `ss01`) | 15–17 px / 400, line-height 1.6–1.75 |
| Index label `.pub-index` | Instrument Sans | 13 px / 500 ink-500 with `(01)` in brand-600 |

Fraunces and Manrope are removed (no imports left). Do not italicise Instrument Sans: only the upright axis is loaded.

### Building blocks (public)
- **PageHero.** *Light* (no `image`): white, breadcrumbs `Home / …`, large title left, description right, hairline below; children sit under a hairline (facts, search). *Photo* (`image`): full-bleed photo under a neutral night gradient (not red), same grid, white text.
- **SectionHeading.** Hairline on top; `(index) Eyebrow` label in a 200 px side column, then title + description, action right. `stacked` puts the label above the title (use inside half-width columns). With no eyebrow, the side column is dropped.
- **Section tones.** `white`, `subtle` (ink-50), `dark` (night-950), `brand` (brand-700, rarely used).
- **Cards.** Framed media (`p-2` inset, radius 12/8), hairline meta row, neutral labels, one red accent per card. `ProgramCard`: dept · code / title / summary / Duration · Credits · Timing. `PostCard`: News|Notice · date / title / “Read story →”. `EventRow`: month (brand) / day / weekday block, hairline divider, ↗ on hover. `IconTile`: grey tile, index `A.01`, white icon chip (turns red on hover), title + text, ↗.
- **CoverArt (no image).** Brand or night gradient with a fine 32 px grid and the label/icon; no teal/indigo/violet covers.
- **Filter pills.** Inactive white with ink-200 ring; hover ink-400 ring; **active = ink-900 fill** (red is kept for CTAs).
- **Icon chips.** Neutral `bg-ink-50 ring-ink-200 text-ink-800`; red tint chips are retired on the public site.
- **Buttons.** `public-cta` red pill / 500; `public-outline` ink-300 hairline pill that fills ink-900; `public-outline-light` white/35 hairline on dark.

### Shell (public)
- **Utility bar** h 36, night-950, white/65, 12.5 px.
- **Header** h 72 (64 on scroll + shadow-xs), white/90 blur, always a hairline bottom border. Nav items are 14 px pills (`hover:bg-ink-50`) that never wrap; “Enquire” text link from 2xl; **Apply now** `public-cta`.
- **Mega menu** (Academics) 880 px: numbered faculties `01–06` with department/programme counts (singular/plural), quick links, night image card. Dropdowns: title + description + ↗.
- **Footer** night-950: CTA row (“Start your journey at NBU.” + Apply now / Ask admissions) → logo, tagline, contact + 3 link columns (↗ on hover) → bottom bar © · HEC code · Privacy · Terms · social circles. This CTA row replaces the old red “Your future starts…” band at the end of Home.

### Home (P-01) order in v3.0
Photo hero (eyebrow pill, 84 px title left, subtitle + CTAs right, slide counter `01 / 03` + progress bars + arrows) → **dark stats band** (4 tiles) → 4 IconTiles `A.01–A.04` → (01) About (photo + “Since 1998” chip, 3 numbered highlights) → (02) Faculties numbered list on night (count word comes from data: “Six faculties…”) → (03) Featured programmes + light admissions panel with days-left tile → (04) Campus mosaic (index 0 = 2×2, 1–2 = 1×1, 3+ = 2-wide, so 6 buildings fill 3 rows with no gap) → (05) News + Notices hairline list + Upcoming events → (06) Testimonials on ink-50.

### Detail fixes made during the browser check (2026-12-18)
Nav labels wrapped at 1366 px (fixed: `whitespace-nowrap`, smaller padding) · mega-menu names wrapped (wider panel) · “1 depts / 1 rooms · 1 floors” (pluralised) · “Five faculties” hard-coded while there are 6 (now from data) · “Five steps” on Admissions now counted from the steps list · mosaic left an empty cell · About heading squeezed in a half column (`stacked`) · motto rendered in fake italic (now a red rule + upright text) · gold accents removed (Library search button, Scholarship icons, Leadership quote, planned buildings) · red-tint icon chips on Contact/Faculty → neutral.

Known, not changed (data, not design): the hero banner text says applications close “20 January”, while the cycle `closesAt` is `2027-01-20T23:59:59Z`, which displays as **21 Jan** in Pakistan time.

### Imagery (2026-12-18)
Real photos now come from the database, not the frontend bundle: faculties, departments, programmes, buildings, home banners, news/events and CMS pages carry `/media/site/…` paths (backend content pack `src/db/content/siteContent.js`, applied by `npm run migrate`; backend doc 04 rule 9a). Every `<img>` that shows a database path must go through `resolveMediaUrl` (fixed on the Home hero, which used the raw path). Where a photo appears: Home hero + programme/news/campus cards · Faculties list + Faculty detail hero · Departments list cards (new framed 16:9 cover, same pattern as `ProgramCard`) + Department detail hero · Facilities cards · News/Event cover · CMS page heroes · About hero (uses the `history` page photo, falls back to `/images/campus-hero.png`). Programme detail keeps the light hero (its facts strip is styled for it). People pages (Leadership, testimonials) keep initials on purpose. Attribution: `/image-credits` (CMS page, footer link next to Privacy/Terms). Choice rules: generic, non-iconic scenes; few identifiable faces; open licences only.

## 11. User manual styles

`src/styles/manual.css` holds the manual's SVG diagram, example table and print styles. It uses colour tokens only and is loaded with the manual page. A4 portrait: diagrams switch to their tall drawing and the portal chrome is hidden.


## v4.0 — one sidebar, one title, one sign-in (2026-12-26)

- **§5.3 Page headings.** A page has one visible title and at most one row of tabs. Headings carry no explanation text; keep a description only when it states a live fact or prevents a mistake. Never repeat a sibling tab as a header button.
- **§7.1b Sidebar.** `shared/ui/SidebarNav` is the only sidebar, used by admin, and as the phone menu of the teacher portal. The open admin module lists its page groups underneath it (a flyout when collapsed). There is no module tab bar above the content.
- **§7.3 Sign-in.** All three portals use `shared/ui/AuthShell`. Its look is in §12.

## 12. v5.0 — flat colours (2026-12-27)

The product owner asked for simple colours, dark where it helps, and an elegant result. This section replaces every older colour, card and shell rule it touches.

### 12.1 Colour: four flat surfaces and one accent

| Surface | Token | Light | Dark |
|---|---|---|---|
| Page | `ink-50` | `#f5f5f6` | `#121316` |
| Card | `white` | `#ffffff` | `#1b1c20` |
| Graphite: sidebar, masthead, tooltip | `side-900` | `#1b1c20` | `#17181b` |
| Accent: primary button, open menu item, one key mark in a chart | `brand-600` | `#94142f` | fill `#b3223f`, text `#f08599` |

- **No gradients, glows, dot grids, tinted cards or coloured shadows.** A surface has one colour from edge to edge. Text over a photograph sits on a graphite panel, or on a photo darkened evenly by one flat layer (`bg-night-950/60`).
- `brand-50`, `brand-100` and `brand-200` are neutral greys now (the names stay so callers keep working). Crimson appears as solid fills and as text, never as a pale pink area.
- Green, amber and red appear only as status: a dot, an icon or the words. The pale fills (`success-50`, `warning-50`, `danger-50`, `gold-100` and their borders) are the same neutral grey as `brand-50`. The gold accent is retired from the shells.
- White text on a crimson, red, green or graphite fill stays white in both themes (`--text-color-white`, `--background-color-*` in `tokens.css`).

### 12.2 Cards and figures

- Cards are white with one hairline and no shadow at rest. Shadows belong to things that float: menus, dialogs, a dragged card, a figure card under the pointer.
- **Figure cards** (`.stat-card`) are separate cards with a gap between them: label, number, one small fact, a plain grey line icon. They arrive one after another, and on hover the card lifts 3 px, its crimson edge grows to the full height and the icon turns crimson. Any grid of figures uses this class.
- Card titles are plain text; the coloured title rule is removed. Labels and table headings are sentence case.
- Primary buttons are one solid crimson.

### 12.3 Masthead

`shared/ui/Masthead` opens the admin dashboard and every module overview: a graphite panel with the title and the page's own controls, and a real photograph beside it, cut along the diagonal of the N in the logo. It is about 120 px high so the figures under it are visible without scrolling. Photos are cropped copies in `public/images/portal/` of the site photos, credited on `/image-credits`.

### 12.4 Shell

- Sidebar 232 px (72 px collapsed). Rows are 36 px. On a screen shorter than 780 px (`short:` variant) rows are 28 px and group headings become a hairline, so all modules stay in view on a 1366 × 768 laptop. The open item is scrolled into view.
- Header 56 px in all three portals.
- Table rows are 46 px, headings 38 px.

### 12.5 Depth

3D is used where an object is worth turning: the campus model on the public site and the sign-in card. Never on tables, forms or daily work screens. All motion stops under `prefers-reduced-motion`.

### 12.6 Three portals, three faces

The portals share tokens, fields, tables, dialogs and rules, so nobody learns a button twice. What differs is the room: colour, menu and home page, so a person knows at a glance where they are.

| | Admin | Student | Teacher |
|---|---|---|---|
| Colour (`<html data-portal>` re-points the `side` and, for teachers, the `brand` tokens) | Graphite, crimson accent | Crimson surface, crimson accent | Navy surface `#14304f`, navy accent `#1c4470` |
| Menu | Sidebar 232 px with 14 modules and their pages | No sidebar. A top bar: Home, Courses, Timetable, Attendance, and the menus Exams, Campus, Office | A 92 px rail with icon and word for the daily pages, and *My work* as a flyout |
| Width | 1400 px, dense | 1180 px, calm | 1320 px |
| Home | Masthead, four figure cards, charts, what waits | The campus edge to edge, the student's own card (turns in 3D, a press shows the back), three figures, GPA, fees; the day beside them | *Today*: the date with a classroom photo, classes to mark and what waits on the left; figures, sections and the trend on the right |
| Phone | Drawer | Bottom bar, *More* opens a sheet of tiles | Bottom bar, *More* opens a drawer |
| Sign-in | Photo with a card that turns, form on the right | Campus edge to edge, form on a card | Form on the left, navy panel with a classroom on the right |

The N mark is crimson everywhere (`--color-logo`), white on a crimson surface. Shells: `portals/admin/components/AdminShell`, `portals/student/StudentShell`, `portals/teacher/TeacherShell`; the last two share `portals/shared/PortalFrame` (session, search, theme, phone bar).
