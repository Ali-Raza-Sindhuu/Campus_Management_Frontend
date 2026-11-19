# NorthBridge Topbar and Typography Update

## Topbar
- Removed the Report shortcut from the global topbar.
- Replaced the administrator role dropdown with a static access-role label.
- Added a persistent light/dark theme toggle with localStorage preference.
- Replaced the inline search field with a command-palette trigger.
- Search opens by clicking the trigger or pressing Ctrl+K / Cmd+K, supports page/module matching, Enter navigation, Escape dismissal, and outside-click dismissal.
- Search results display the page and its navigation section/module context.

## Typography
- Plus Jakarta Sans 600/700 for headings.
- Inter 400/500/600 for body text, navigation, forms, buttons and tables.
- JetBrains Mono 400/500 for monospace/data-oriented content.
- Google Fonts stylesheet uses display=swap and both Google Fonts preconnect hints are added at application startup.
- Public site base size remains 16px; dense admin/student/teacher portal base size is 14px.
- Tabular numerals are enabled for tables and data-oriented elements.

## Scope and verification
- Updated source directory only; the source archive does not include the project root or package files.
- TypeScript/TSX syntax transpilation passed for 374 source files.
- Full Vite build and browser-level interaction tests still need to be run in the complete project environment.
