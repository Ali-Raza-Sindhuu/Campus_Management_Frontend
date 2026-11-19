# NorthBridge Dashboard Design System

All administrative module dashboards should use the same visual language as the Home Workspace:

- Typography: Inter Variable (already imported globally from `@fontsource-variable/inter`).
- Canvas: `#F7F8FA` / Tailwind slate-50.
- Surfaces: white cards with `slate-200` borders, rounded-2xl corners and restrained shadows.
- Primary: emerald (`emerald-700` / `#187A59`).
- Accent: lime (`lime-300` / `#B7F23B`) for primary actions and important highlights.
- Text: slate-900 headings, slate-500 supporting copy, slate-400 metadata.
- Layout: responsive grids, consistent spacing, clear section headers and compact status pills.

Module-specific colors should be used only for semantic status (warning, danger, information), not as a separate brand palette. Dashboard figures must be identified as sample/demo data unless backed by live APIs.
