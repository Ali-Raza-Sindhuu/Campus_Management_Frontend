import { ADMIN_PAGE_REGISTRY, getRolePermissions, getActiveAdminRole } from '@/admin/access/adminAccess';

export interface PageReportRow {
  recordId: string;
  page: string;
  module: string;
  status: string;
  updated: string;
  source: string;
}

export function getPageReportRows(pagePath: string): PageReportRow[] {
  const page = ADMIN_PAGE_REGISTRY.find((item) => item.path === pagePath);
  if (!page) return [];
  const role = getActiveAdminRole();
  const permission = getRolePermissions(role)[page.path];
  const prefix = page.id.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
  const statuses = ['Active', 'Pending review', 'Updated', 'Archived'];
  return statuses.map((status, index) => ({
    recordId: `${prefix}-${String(index + 1).padStart(3, '0')}`,
    page: page.label,
    module: page.module,
    status,
    updated: `2026-11-${String(10 + index).padStart(2, '0')}`,
    source: 'Illustrative demo record',
  })).map((row) => ({
    ...row,
    source: `Demo page report · View ${permission?.view ? 'enabled' : 'disabled'} · Export ${permission?.export ? 'enabled' : 'disabled'}`,
  }));
}

export function downloadPageReportCsv(pagePath: string): void {
  const page = ADMIN_PAGE_REGISTRY.find((item) => item.path === pagePath);
  if (!page || typeof document === 'undefined') return;
  const rows = getPageReportRows(pagePath);
  const columns: Array<keyof PageReportRow> = ['recordId', 'page', 'module', 'status', 'updated', 'source'];
  const csv = [
    columns.join(','),
    ...rows.map((row) => columns.map((column) => `"${String(row[column]).replaceAll('"', '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = `${page.id}-demo-report.csv`;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function downloadReportCatalogCsv(): void {
  if (typeof document === 'undefined') return;
  const rolePermissions = getRolePermissions(getActiveAdminRole());
  const rows = ADMIN_PAGE_REGISTRY.filter((page) => rolePermissions[page.path]?.view).map((page) => {
    const permission = rolePermissions[page.path];
    return [page.label, page.module, page.path, permission?.view ? 'Yes' : 'No', permission?.export ? 'Yes' : 'No'];
  });
  const csv = [
    ['Page', 'Module', 'Route', 'View access', 'Export access'].join(','),
    ...rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(',')),
  ].join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'northbridge-admin-report-catalog.csv';
  anchor.click();
  URL.revokeObjectURL(url);
}
