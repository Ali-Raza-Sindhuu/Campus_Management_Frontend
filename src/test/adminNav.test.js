import { describe, expect, it } from 'vitest';
import { hasPermission } from '@/features/identity/queries';
import { allNavItems, findNavItem, navFor } from '@/portals/admin/nav';

describe('admin nav', () => {
  it('gives every item a unique spec id and an /admin route', () => {
    const ids = allNavItems.map((item) => item.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const item of allNavItems) expect(item.to.startsWith('/admin')).toBe(true);
  });

  it('shows everything to a Super Admin and only permitted items to others', () => {
    const superAdmin = { isSuperAdmin: true, permissions: [] };
    const pages = (sections) => sections.flatMap((section) => section.items.flatMap((entry) => entry.children ?? [entry]));
    expect(pages(navFor(superAdmin, hasPermission))).toHaveLength(allNavItems.length);

    const registrar = { isSuperAdmin: false, permissions: ['dashboard.overview.view', 'academic.programs.view'] };
    const visible = pages(navFor(registrar, hasPermission));
    expect(visible.every((item) => !item.permission || registrar.permissions.includes(item.permission))).toBe(true);
    expect(visible.some((item) => item.permission === 'campus.buildings.view')).toBe(false);
    const sections = navFor(registrar, hasPermission);
    expect(sections.every((section) => section.items.length > 0 && section.items.every((entry) => !entry.children || entry.children.length > 0))).toBe(true);
    expect(sections.flatMap((section) => section.items).find((entry) => entry.key === 'academics')?.children.map((child) => child.id)).toEqual(['A-200', 'A-210', 'A-203']);
  });

  it('finds the nav item for nested paths and ignores unknown ones', () => {
    expect(findNavItem('/admin')?.id).toBe('A-001');
    expect(findNavItem('/admin/campus/buildings/')?.label).toBe('Buildings');
    expect(findNavItem('/admin/campus/buildings/42')?.label).toBe('Buildings');
    expect(findNavItem('/admin/academic')?.id).toBe('A-200');
    expect(findNavItem('/admin/academic/timetable')?.moduleKey).toBe('academics');
    expect(findNavItem('/admin/nope')).toBeUndefined();
  });
});
