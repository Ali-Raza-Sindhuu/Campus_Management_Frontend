/** What the flow diagram, the illustrated guide and their PDFs derive from the written content. Nothing is made up here. */
export const PARTS = [{ id: 'screen', title: 'Screen' }, { id: 'controls', title: 'Controls' }, { id: 'workflow', title: 'Workflow' }, { id: 'practice', title: 'Practice' }];

/** The four columns of a flow: what is needed, the work, the check, and the pages that come next. */
export function flowOf(data, feature) {
  const byId = data.byId ?? Object.fromEntries(data.features.map((item) => [item.id, item]));
  const flow = data.flows[feature.id]; const [first, second, third] = flow.stages;
  const seen = new Set([feature.id]); const next = [];
  const add = (id, title) => { if (byId[id] && !seen.has(id)) { seen.add(id); next.push({ id, title: title ?? byId[id].name, group: byId[id].group }); } };
  for (const stage of flow.stages) for (const item of stage.links ?? []) add(item.form, item.title);
  for (const stage of flow.stages) add(stage.form);
  // Few links of its own: the pages that need this one first come next.
  if (next.length < 3) for (const other of data.features) if (next.length < 3 && data.flows[other.id]?.needs.some((item) => item.form === feature.id)) add(other.id);
  return { needs: flow.needs, work: [first, second], check: third, arrows: flow.arrows, back: flow.returnLabel, next: next.slice(0, 5) };
}

export const plain = (label) => label.replace(/\s*\*$/, '');
const KINDS = { text: 'Type', area: 'Type', select: 'Choose', date: 'Pick a date', check: 'Tick', readonly: 'Read only', file: 'Upload', number: 'Type a number' };
/** The controls of a screen, in the order of its form. */
export const controlsOf = (form) => form.sections.flatMap((section) => section.fields.map((item) => ({ section: section.title, name: plain(item.label), required: /\*$/.test(item.label), kind: KINDS[item.kind] ?? 'Type', value: item.value || '', help: item.help || '' })));
export const rulesOf = (form) => form.rule.split(/(?<=\.)\s+(?=[A-Z0-9])/).filter(Boolean);
/** Pages of the printed guide: a cover, the contents, and four pages for each function. */
export const GUIDE_LINES = 24; // functions on one page of contents
export const guidePages = (count) => 1 + Math.ceil(count / GUIDE_LINES) + count * PARTS.length;
