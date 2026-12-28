import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { PermissionMatrix } from '@/features/access/components/PermissionMatrix';
import { ago, auditDiff, auditSentence, deviceOf, groupPermissions, roleRowProblem, suggestedScopes, togglePermissions } from '@/features/access/words';

const row = (code) => { const [module, resource, action] = code.split('.'); return { code, module, resource, action }; };
const CATALOGUE = ['finance.refunds.view', 'finance.refunds.create', 'finance.refunds.approve', 'library.fines.view', 'library.fines.create'].map(row);
afterEach(cleanup);

describe('permission rules shown to the administrator', () => {
  const codes = new Set(CATALOGUE.map((item) => item.code));
  it('doing something includes seeing it; hiding a record removes the rest', () => {
    const on = togglePermissions(new Set(), ['finance.refunds.approve'], true, codes);
    expect([...on].sort()).toEqual(['finance.refunds.approve', 'finance.refunds.view']);
    expect(togglePermissions(on, ['finance.refunds.view'], false, codes).size).toBe(0);
  });
  it('groups codes by module with unusual actions listed by name', () => {
    const [finance] = groupPermissions(CATALOGUE);
    expect(finance.name).toBe('Finance');
    expect(finance.resources[0].other).toEqual([{ action: 'approve', code: 'finance.refunds.approve' }]);
  });
});

describe('PermissionMatrix', () => {
  function Host({ held, onSave = () => {} }) { const [value, setValue] = useState(new Set(['finance.refunds.view'])); return <PermissionMatrix catalogue={CATALOGUE} value={value} held={held} onChange={(next) => { setValue(next); onSave([...next]); }} />; }
  it('ticks a permission and blocks the ones the person does not hold', async () => {
    const save = vi.fn();
    render(<Host held={new Set(['finance.refunds.view', 'finance.refunds.create'])} onSave={save} />);
    expect(screen.getByRole('checkbox', { name: 'Approve refunds' }).disabled).toBe(true);
    fireEvent.click(screen.getByRole('checkbox', { name: 'Add refunds' }));
    expect(save).toHaveBeenLastCalledWith(['finance.refunds.view', 'finance.refunds.create']);
  });
  it('search looks through every module', async () => {
    render(<Host />);
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'fines' } });
    expect(screen.getByRole('checkbox', { name: 'See fines' })).toBeTruthy();
    expect(screen.queryByRole('checkbox', { name: 'See refunds' })).toBeNull();
  });
});

describe('audit log words', () => {
  it('reads as a sentence', () => {
    expect(auditSentence({ action: 'publish', entityType: 'section_result', entityId: '22' })).toBe('published section result 22');
    expect(auditSentence({ action: 'login', entityType: 'user', entityId: '1' })).toBe('signed in');
  });
  it('shows nested fields that changed', () => {
    const diff = auditDiff({ status: 'draft', fee: { amount: 10 } }, { status: 'draft', fee: { amount: 12 } });
    expect(diff.filter((item) => item.changed)).toEqual([{ field: 'Fee › amount', before: 10, after: 12, changed: true }]);
  });
  it('names devices and ages', () => {
    expect(deviceOf('Mozilla/5.0 (Windows NT 10.0) AppleWebKit Chrome/120 Safari/537 Edg/120')).toEqual({ browser: 'Edge', system: 'Windows', mobile: false });
    expect(ago(new Date(Date.now() - 3 * 3_600_000).toISOString())).toBe('3 h ago');
  });
});

describe('scoped roles (RS1)', () => {
  const hod = { name: 'Head of Department', scope: 'department' };
  it('needs a department, once each', () => {
    const cs = { roleId: 6, scopeId: 1 }; const math = { roleId: 6, scopeId: 2 };
    expect(roleRowProblem({ roleId: 6, scopeId: '' }, hod, [])).toBe('Choose the department for Head of Department.');
    expect(roleRowProblem(cs, hod, [cs, math])).toBeNull();
    expect(roleRowProblem(cs, hod, [cs, { ...cs }])).toMatch('twice');
    expect(roleRowProblem({ roleId: 9 }, { name: 'Librarian', scope: null }, [])).toBeNull();
  });
  it('gives a warden all hostels or single ones, not both', () => {
    const warden = { name: 'Hostel Warden', scope: null, optionalScope: 'building' }; const all = { roleId: 4, scopeId: '' }; const one = { roleId: 4, scopeId: 7 };
    expect(roleRowProblem(all, warden, [all])).toBeNull();
    expect(roleRowProblem(one, warden, [one, { roleId: 4, scopeId: 8 }])).toBeNull();
    expect(roleRowProblem(one, warden, [one, all])).toMatch('different hostel');
  });
  it('suggests the HR appointment', () => {
    const user = { headOf: [{ id: '3', name: 'CS' }], deanOf: [] };
    expect(suggestedScopes(user, 'department')).toEqual([3]);
    expect(suggestedScopes(user, 'faculty')).toEqual([]);
  });
});
