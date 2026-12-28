/** Turns an audit row into a sentence: "verified a payment", never a bare "Verify". */
const SENTENCES = {
  login: 'signed in', logout: 'signed out', login_failed: 'failed to sign in', password_change: 'changed their password', two_step_on: 'switched on two-step sign-in', two_step_off: 'switched off two-step sign-in', two_step_codes: 'made new spare codes', password_reset: 'reset a password',
  session_revoke: 'ended a session', role_assign: 'changed the roles of a user', account_unlock: 'unlocked an account', account_disable: 'disabled an account', account_enable: 'enabled an account',
  generate_date_sheet: 'generated a date sheet', publish_date_sheet: 'published a date sheet', generate_seating: 'generated a seating plan',
  allocate_room: 'allocated an exam room', release_room: 'released an exam room', assign_invigilator: 'assigned an invigilator', remove_invigilator: 'removed an invigilator',
  marks_update: 'updated marks', mark_day_present: 'marked staff attendance', apply_pay_package: 'applied a pay package', appoint_dean: 'appointed a dean', appoint_hod: 'appointed a head of department',
  activate_term: 'activated students for a term', bill_term: 'billed a term', clearance_item: 'updated a clearance item', start_clearance: 'started a clearance',
  override_standing: 'overrode an academic standing', photo_upload: 'uploaded a photo', photo_delete: 'removed a photo', update_contact: 'updated contact details',
  update_program_seats: 'updated programme seats', place_hold: 'placed a hold', release_hold: 'released a hold', condone_attendance: 'condoned attendance', controller_approve: 'gave final approval to results',
  register_override: 'registered a student by override', stage_change: 'moved a candidate to another stage', status_change: 'changed a status',
};

const VERBS = {
  create: 'created', update: 'updated', delete: 'deleted', approve: 'approved', verify: 'verified', publish: 'published', submit: 'submitted', submitted: 'submitted',
  record: 'recorded', generate: 'generated', issue: 'issued', post: 'posted', calculate: 'calculated', cancel: 'cancelled', close: 'closed', lock: 'locked', run: 'ran',
  register: 'registered', drop: 'dropped', withdraw: 'withdrew', import: 'imported', export: 'exported', request: 'requested', decide: 'decided', open: 'opened',
  reopened: 'reopened', return: 'returned', confer: 'conferred', waive: 'waived', reverse: 'reversed', end: 'ended', award: 'awarded', pay: 'paid', save: 'saved',
  hire: 'hired', invoice: 'invoiced', match: 'matched', split: 'split', reissue: 'reissued', reinstate: 'reinstated', discarded: 'discarded',
};

const NOUNS = { user: 'user account', term: 'term', invoice: 'fee voucher', id_card: 'ID card', journal: 'journal entry', section_result: 'section result', transcript: 'transcript', term_billing: 'term billing' };

export function activityText({ action, entityType }) {
  if (SENTENCES[action]) return SENTENCES[action];
  const verb = VERBS[action] ?? `did "${String(action).replaceAll('_', ' ')}" on`;
  if (!entityType) return verb;
  const noun = NOUNS[entityType] ?? String(entityType).replaceAll('_', ' ');
  const article = /^(?:[aeio]|un)/i.test(noun) ? 'an' : 'a';
  return `${verb} ${article} ${noun}`;
}
