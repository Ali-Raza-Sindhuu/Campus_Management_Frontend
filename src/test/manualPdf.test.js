import { readFileSync } from 'node:fs';
import { describe, expect, it, vi } from 'vitest';
import { ART, artOf, COLOURS, FIELD } from '@/features/manual/art';
import { controlsOf, flowOf, guidePages, rulesOf } from '@/features/manual/guide';
import { buildPdf } from '@/features/manual/pdf';
import { CARD, systemPlan } from '@/features/manual/systemPlan';

vi.mock('@/features/manual/pdf/fonts', async () => {
  const { readFileSync: read } = await import('node:fs');
  return { loadFonts: async () => ['Regular', 'SemiBold'].map((name) => read(`src/features/manual/pdf/fonts/Geist-${name}.ttf`).toString('base64')) };
});

// Remembers which words are written on which page.
const { written } = vi.hoisted(() => ({ written: [] }));
vi.mock('jspdf', async (load) => {
  const real = await load();
  return { ...real, jsPDF: function Recorder(options) { const doc = new real.jsPDF(options); const write = doc.text; doc.text = (...args) => { written.push([doc.getCurrentPageInfo().pageNumber, args[0]]); return write.apply(doc, args); }; return doc; } };
});

const modules = ['Finance', 'Students'];
const features = [['fees', 'Finance'], ['refunds', 'Finance'], ['records', 'Students']].map(([id, group]) => ({ id, group, name: `The ${id}`, description: 'What it does → and why, ≤ 5.', actions: id === 'refunds' ? [] : ['Save'], steps: ['Do it.'], note: '', picture: false, sample: { columns: ['Code'], rows: [['A1']] } }));
const stages = (links = []) => [{ title: 'First', note: 'one' }, { title: 'Second', note: 'two' }, { title: 'Third', note: 'three', links }];
const manual = {
  revision: '2026-12-30', modules, features,
  flows: { fees: { needs: [{ title: 'Need', note: 'a', form: 'records' }], stages: stages([{ title: 'Money back', form: 'refunds' }, { title: 'Again', form: 'refunds' }]), arrows: ['then', 'done'], returnLabel: 'Go back.' }, refunds: { needs: [{ title: 'Fee', note: 'b', form: 'fees' }], stages: stages(), arrows: ['x', 'y'], returnLabel: 'Undo.' }, records: { needs: [{ title: 'Papers', note: 'c' }], stages: stages(), arrows: ['x', 'y'], returnLabel: 'Edit.' } },
  forms: Object.fromEntries(features.map(({ id }) => [id, { id, instructions: ['Open it.', 'Save it.'], rule: 'One rule. Another rule.', sections: [{ title: 'Part', fields: [{ label: 'Code *', value: 'A1', kind: 'text', help: '' }, { label: 'Kind', value: '', kind: 'select', help: 'The kind.' }] }], data: { columns: ['Code'], rows: [['A1']] } }])),
  system: {
    nodes: [{ id: 'a', title: 'Finance', group: 'Finance', note: 'n', column: 0, row: 0 }, { id: 'b', title: 'Students', group: 'Students', note: 'n', column: 1, row: 1 }, { id: 'c', title: 'Settings', group: 'Settings', note: 'n', support: true }],
    edges: [{ from: 'a', to: 'b', label: 'Fees' }], stories: [{ id: 's', title: 'A walk', steps: [{ node: 'a', text: 'Start.' }, { node: 'b', text: 'End.' }] }],
  },
};
const database = { revision: '2026-12-30', groups: modules, links: [{ from: 'invoices', column: 'student_id', to: 'students', one: false }], tables: [
  { id: 'students', group: 'Students', text: 'People.', columns: [{ name: 'id', type: 'number', key: 'primary' }] },
  { id: 'invoices', group: 'Finance', text: 'Bills.', columns: [{ name: 'id', type: 'number', key: 'primary' }, { name: 'student_id', type: 'number', key: 'link' }] },
] };
const textOf = (blob) => new Promise((resolve) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.readAsBinaryString(blob); });
const sizeOf = (text) => text.match(/\/MediaBox \[0 0 ([\d.]+) ([\d.]+)/).slice(1).map((value) => Math.round(Number(value)));

describe('The PDFs of the manual', () => {
  it('has another document for every chapter: its own paper and pages', async () => {
    const made = {};
    for (const [slug, data] of [['software-features', manual], ['system-flow', manual], ['modules-flows', manual], ['system-features-details', manual], ['database', database]]) {
      const { blob, pages } = await buildPdf(slug, data, {}); const text = await textOf(blob);
      expect(text.startsWith('%PDF-')).toBe(true); expect(text).not.toMatch(/NaN|undefined/);
      made[slug] = { pages, size: sizeOf(text) };
    }
    expect(made['software-features']).toMatchObject({ pages: 3, size: [595, 842] }); // index and two modules, upright
    expect(made['system-flow']).toMatchObject({ pages: 3, size: [842, 595] }); // map, one journey, list
    expect(made['modules-flows']).toMatchObject({ pages: 4, size: [842, 595] }); // list and three sheets
    expect(made['system-features-details']).toMatchObject({ pages: guidePages(3), size: [842, 595] });
    expect(made.database).toMatchObject({ pages: 5, size: [1191, 842] }); // A3: links, then diagram and columns of two modules
  });
  it('names the company once at the head of every page, covers included', async () => {
    for (const [slug, data] of [['software-features', manual], ['system-flow', manual], ['modules-flows', manual], ['system-features-details', manual], ['database', database]]) {
      written.length = 0; const { pages } = await buildPdf(slug, data, {});
      expect(written.filter(([, words]) => words === 'Infinity Bytes').map(([page]) => page), slug).toEqual(Array.from({ length: pages }, (_, n) => n + 1));
    }
  });
  it('makes only the part that was chosen', async () => {
    expect((await buildPdf('modules-flows', manual, { features: [features[0]] })).pages).toBe(1);
    expect((await buildPdf('system-features-details', manual, { features: [features[0]] })).pages).toBe(guidePages(1));
    expect((await buildPdf('database', database, { group: 'Finance' })).pages).toBe(2);
  });
});

describe('What the chapters derive from the content', () => {
  it('continues with every other page once, and with the pages that need this one', () => {
    expect(flowOf(manual, features[0]).next.map((item) => item.id)).toEqual(['refunds']);
    expect(flowOf(manual, features[2]).next.map((item) => item.id)).toEqual(['fees']);
  });
  it('names the controls and splits the rules', () => {
    expect(controlsOf(manual.forms.fees)).toEqual([{ section: 'Part', name: 'Code', required: true, kind: 'Type', value: 'A1', help: '' }, { section: 'Part', name: 'Kind', required: false, kind: 'Choose', value: '', help: 'The kind.' }]);
    expect(rulesOf(manual.forms.fees)).toEqual(['One rule.', 'Another rule.']);
  });
  it('starts and ends every road at the edge of a card', () => {
    const { boxes, edges, support } = systemPlan(manual.system); expect(support).toHaveLength(1);
    for (const edge of edges) for (const [id, [x, y]] of [[edge.from, edge.points[0]], [edge.to, edge.points.at(-1)]]) {
      const box = boxes[id]; expect(x === box.x || x === box.x + CARD.w || y === box.y || y === box.y + CARD.h, `${edge.key} at ${id}`).toBe(true);
    }
  });
  it('draws every module inside its field, in colours that the screen has too', () => {
    const tokens = readFileSync('src/styles/tokens.css', 'utf8');
    for (const [name, hex] of Object.entries(COLOURS)) expect(tokens, name).toContain(`--art-${name}: ${hex};`);
    for (const name of Object.keys(ART)) for (const [kind, x, y, w, h] of artOf(name)) if (kind === 'r') { expect(x, name).toBeGreaterThanOrEqual(0); expect(y, name).toBeGreaterThanOrEqual(0); expect(x + w, name).toBeLessThanOrEqual(FIELD.w); expect(y + h, name).toBeLessThanOrEqual(FIELD.h); }
  });
});
