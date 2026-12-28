/** Plain words for permission codes, audit actions and devices, so no page of the Security module shows raw codes alone. */

export const MODULES = [
  ['dashboard', 'Dashboard'], ['academic', 'Academics'], ['registration', 'Registration'], ['admissions', 'Admissions'], ['students', 'Students'], ['exams', 'Exams'], ['finance', 'Finance'], ['hr', 'Human resources'],
  ['campus', 'Campus'], ['library', 'Library'], ['hostel', 'Hostel'], ['transport', 'Transport'], ['content', 'Website'], ['comms', 'Communication'], ['reports', 'Reports'], ['settings', 'Settings'], ['access', 'Security'],
];
const MODULE_NAME = Object.fromEntries(MODULES);
export const moduleName = (code) => MODULE_NAME[code] ?? sentence(code);

export function sentence(text) {
  const words = String(text ?? '').replace(/[_-]+/g, ' ').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase().trim();
  return (words.charAt(0).toUpperCase() + words.slice(1)).replace(/^Id\b/, 'ID').replace(/^Plos?\b/, 'PLO');
}

/** The five common actions are columns of the matrix; everything else is listed by name under "Other". */
export const COMMON_ACTIONS = ['view', 'create', 'update', 'delete', 'export'];
const ACTION_NAME = { view: 'See', create: 'Add', update: 'Edit', delete: 'Delete', export: 'Export', manage: 'Manage', 'controller-approve': 'Approve as Controller', post: 'Post to accounts', calculate: 'Calculate', issue: 'Issue', approve: 'Approve', publish: 'Publish' };
export const actionName = (action) => ACTION_NAME[action] ?? sentence(action);
export const permissionText = ({ action, resource }) => `${actionName(action)} ${sentence(resource).toLowerCase()}`;

/** [{ module, name, resources: [{ resource, name, actions: { view: code }, other: [{ action, code }] }] }] in menu order. */
export function groupPermissions(list) {
  const modules = new Map();
  for (const row of list ?? []) {
    if (!modules.has(row.module)) modules.set(row.module, new Map());
    const resources = modules.get(row.module);
    if (!resources.has(row.resource)) resources.set(row.resource, { resource: row.resource, name: sentence(row.resource), actions: {}, other: [], codes: [] });
    const entry = resources.get(row.resource);
    entry.codes.push(row.code);
    if (COMMON_ACTIONS.includes(row.action)) entry.actions[row.action] = row.code;
    else entry.other.push({ action: row.action, code: row.code });
  }
  const order = MODULES.map(([code]) => code);
  return [...modules].sort(([a], [b]) => order.indexOf(a) - order.indexOf(b)).map(([module, resources]) => ({ module, name: moduleName(module), resources: [...resources.values()] }));
}

const viewOf = (code) => `${code.slice(0, code.lastIndexOf('.'))}.view`;
/**
 * Turns codes on or off the way the server does (SE7): doing something includes seeing it,
 * and taking "See" away takes the rest of that resource away.
 */
export function togglePermissions(selected, codes, on, catalogue) {
  const next = new Set(selected);
  for (const code of codes) {
    if (on) { next.add(code); if (catalogue.has(viewOf(code))) next.add(viewOf(code)); } else {
      next.delete(code);
      if (code.endsWith('.view')) for (const other of [...next]) if (viewOf(other) === code) next.delete(other);
    }
  }
  return next;
}

const VERB = {
  login: 'signed in', logout: 'signed out', login_failed: 'failed to sign in', password_change: 'changed their password', two_step_on: 'switched on two-step sign-in', two_step_off: 'switched off two-step sign-in', two_step_codes: 'made new spare codes', password_reset: 'reset the password of', session_revoke: 'ended', account_unlock: 'unlocked', account_disable: 'disabled', account_enable: 'enabled', role_assign: 'changed the roles of',
  create: 'created', update: 'changed', delete: 'deleted', approve: 'approved', reject: 'rejected', publish: 'published', submit: 'submitted', submitted: 'submitted', return: 'returned', export: 'exported', issue: 'issued', run: 'ran', reopened: 'reopened', request: 'requested', register: 'registered', import: 'imported',
  controller_approve: 'gave Controller approval to', allocate_room: 'gave a room to', apply_pay_package: 'set the pay package of', generate_seating: 'made the seating of', clearance_item: 'updated', marks_update: 'entered marks for', status_change: 'changed the status of', lock: 'locked',
  open: 'opened', decide: 'decided', place_hold: 'placed', register_override: 'registered with an override', assign_invigilator: 'assigned an invigilator to', generate_date_sheet: 'made the date sheet of', publish_date_sheet: 'published the date sheet of', reissue: 'reissued',
  photo_upload: 'uploaded the photo of', photo_delete: 'removed the photo of', start_clearance: 'started', update_contact: 'updated the contact details of', override_standing: 'changed the standing of', close: 'closed', cancel: 'cancelled', archive: 'archived', restore: 'restored', void: 'voided', post: 'posted', pay: 'paid', verify: 'verified', calculate: 'calculated', renew: 'renewed', release_hold: 'released', activate: 'activated', assign: 'assigned', transition: 'moved',
};
const NO_OBJECT = ['login', 'logout', 'login_failed', 'password_change'];
/** "published section result 22" */
export function auditSentence({ action, entityType, entityId }) {
  const verb = VERB[action] ?? sentence(action).toLowerCase();
  if (NO_OBJECT.includes(action)) return verb;
  return `${verb}${VERB[action] ? ' ' : ', '}${sentence(entityType).toLowerCase()}${entityId ? ` ${entityId}` : ''}`;
}
/** The action alone, for a history list: "Changed the roles". */
export const auditVerb = (action) => sentence((VERB[action] ?? action).replace(/ (of|to|for)$/, ''));
export const auditTone = (action) => (/fail|delete|disable|reject|revoke|dismiss/.test(action) ? 'danger' : /approve|publish|issue|enable|unlock/.test(action) ? 'success' : /reset|role|override|return|reopen/.test(action) ? 'warning' : 'neutral');

/** Field-by-field difference of two audit snapshots, nested keys joined with "›". */
export function auditDiff(before, after) {
  const flat = (value, prefix = '', out = {}) => {
    if (value && typeof value === 'object' && !Array.isArray(value)) for (const [key, item] of Object.entries(value)) flat(item, prefix ? `${prefix} › ${sentence(key).toLowerCase()}` : sentence(key), out);
    else out[prefix || 'Value'] = value;
    return out;
  };
  const a = before === null || before === undefined ? {} : flat(before); const b = after === null || after === undefined ? {} : flat(after);
  return [...new Set([...Object.keys(a), ...Object.keys(b)])].map((field) => ({ field, before: a[field], after: b[field], changed: JSON.stringify(a[field]) !== JSON.stringify(b[field]) }));
}

export function deviceOf(agent = '') {
  if (!agent) return { browser: 'Unknown device', system: '', mobile: false };
  const browser = /Edg\//.test(agent) ? 'Edge' : /OPR\//.test(agent) ? 'Opera' : /Chrome\//.test(agent) ? 'Chrome' : /Firefox\//.test(agent) ? 'Firefox' : /Safari\//.test(agent) ? 'Safari' : 'Other client';
  const system = /iPhone|iPad/.test(agent) ? 'iOS' : /Android/.test(agent) ? 'Android' : /Windows/.test(agent) ? 'Windows' : /Mac OS/.test(agent) ? 'macOS' : /Linux/.test(agent) ? 'Linux' : '';
  return { browser, system, mobile: /iPhone|iPad|Android/.test(agent) };
}
export const ipText = (ip) => (!ip ? '' : ['::1', '127.0.0.1', '::ffff:127.0.0.1'].includes(ip) ? 'This computer' : ip.replace('::ffff:', ''));

export function ago(value, now = Date.now()) {
  if (!value) return 'Never';
  const minutes = Math.floor((now - new Date(value).getTime()) / 60_000);
  if (minutes < 1) return 'Just now';
  if (minutes < 60) return `${minutes} min ago`;
  if (minutes < 1440) return `${Math.floor(minutes / 60)} h ago`;
  const days = Math.floor(minutes / 1440);
  return days === 1 ? 'Yesterday' : days < 30 ? `${days} days ago` : days < 365 ? `${Math.floor(days / 30)} mo ago` : `${Math.floor(days / 365)} y ago`;
}

/** RS1 — the departments a person heads, or the faculties they are dean of, in HR. */
export const suggestedScopes = (user, scope) => (scope === 'department' ? user.headOf ?? [] : user.deanOf ?? []).map((item) => Number(item.id));

/** RS1 — what is wrong with one row of the role form, or null. */
export function roleRowProblem(row, role, rows) {
  if (role?.optionalScope) {
    const same = rows.filter((other) => other.roleId === row.roleId);
    return same.length > 1 && (same.some((other) => !Number(other.scopeId)) || new Set(same.map((other) => Number(other.scopeId))).size < same.length) ? `Choose a different hostel in each row of ${role.name}.` : null;
  }
  if (!role?.scope) return null;
  if (!Number(row.scopeId)) return `Choose the ${role.scope} for ${role.name}.`;
  return rows.filter((other) => other.roleId === row.roleId && Number(other.scopeId) === Number(row.scopeId)).length > 1 ? `${role.name} is given twice for the same ${role.scope}.` : null;
}
