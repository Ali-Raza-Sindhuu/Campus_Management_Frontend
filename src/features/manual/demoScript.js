/**
 * "Show me" (docs/13 §15): turns an example form into the moves of the pointer.
 * One step per field, then the main button, then the list. No step invents a value: all of them come from the example.
 */
const VERBS = { text: 'Type', area: 'Write', select: 'Choose', date: 'Pick', readonly: 'Read' };
/** Buttons that put a new line in the list. */
const ADDS = /^(Create|Add|Record|Place|Open|Book|Issue|Award|Request|Register|Schedule|Plan|Lend|Give|Submit|Write|Publish|New|Save (window|event|slot|contract|draft|·|\d))/;

export const plainLabel = (label) => label.replace(/\s*\*$/, '');
export const isRequired = (label) => /\*$/.test(label.trim());

function fieldStep(field, target) {
  const name = plainLabel(field.label);
  const verb = field.kind === 'check' ? (field.value === 'Yes' ? 'Tick' : 'Leave empty:') : VERBS[field.kind] ?? 'Type';
  const typing = ['text', 'area'].includes(field.kind) ? Math.min(field.value.length * 45, 1200) : 500;
  return { kind: field.kind, target, verb, name, help: field.help ?? '', ms: 900 + typing + (field.help ? 900 : 0) };
}

export function buildDemo(form) {
  const steps = form.sections.flatMap((section, s) => section.fields.map((field, f) => fieldStep(field, `${s}-${f}`)));
  const action = form.actions.at(-1);
  const adds = Boolean(action && ADDS.test(action));
  if (action) steps.push({ kind: 'press', target: 'action', verb: 'Click', name: action, help: '', ms: 1500 });
  steps.push({ kind: 'done', target: 'list', verb: '', name: adds ? 'The new line is in the list' : 'The list shows the result', help: '', ms: 0 });
  return { steps, adds };
}
