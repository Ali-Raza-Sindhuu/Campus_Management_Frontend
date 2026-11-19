# NorthBridge Admin Desk UI

The NorthBridge administration shell now follows the navigation and page-chrome patterns used by Frappe Desk, while retaining NorthBridge's own modules, routes, data, permissions, and workflows.

## Design patterns adopted

- A narrow application rail for switching between Application Workspace, Campus ERP, HRMS, Reports, and Access Control.
- A contextual second sidebar that changes with the selected workspace and keeps the workspace's own navigation visible.
- A compact top bar with breadcrumbs, page title, global page search, role preview, report shortcut, and notifications.
- A consistent neutral work area with restrained borders, compact controls, subtle active states, and responsive navigation.
- Mobile navigation combines the rail and contextual sidebar into one off-canvas panel.

## Scope and preservation

This is a visual and navigation adaptation, not a port of Frappe source code. NorthBridge's university-specific content and functionality remain the source of truth. Public Website, Applicant flow, Student Portal, Teacher Portal, Campus ERP, and HRMS route trees are not replaced by Frappe modules.
