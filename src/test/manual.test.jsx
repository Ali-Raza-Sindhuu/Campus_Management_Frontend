import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { buildDemo } from '@/features/manual/demoScript';
import { frontOf, WINDOW } from '@/features/manual/city';
import { BOX, drawAll } from '@/features/manual/erd';
import { planOf } from '@/features/manual/flowPlan';
import { placeOf, PLOT, roadOf } from '@/features/manual/sitePlan';
import { track } from '@/features/manual/tracks';
import { FlowDiagram } from '@/features/manual/components/FlowDiagram';
import { Skyline } from '@/features/manual/components/Rooms';
import { TableView } from '@/features/manual/components/TableView';

const field = (label, value, kind, help = '') => ({ label, value, kind, help });
const form = (actions) => ({
  sections: [{ title: 'Create cycle', fields: [field('Code *', 'FA27', 'text'), field('Term *', 'Fall 2027', 'select', 'The intake term.'), field('Active', 'Yes', 'check'), field('Hidden', 'No', 'check'), field('Total', '420', 'readonly')] }],
  actions, data: { columns: ['Code'], rows: [['FA27'], ['SP27']] },
});

describe('Show me (docs/13 §15)', () => {
  it('visits every field, presses the main button and ends at the list', () => {
    const { steps, adds } = buildDemo(form(['Cancel', 'Create cycle']));
    expect(steps.map((step) => `${step.verb} ${step.name}`.trim())).toEqual(['Type Code', 'Choose Term', 'Tick Active', 'Leave empty: Hidden', 'Read Total', 'Click Create cycle', 'The new line is in the list']);
    expect(steps[1].ms).toBeGreaterThan(steps[2].ms); // more time where there is help to read
    expect(adds).toBe(true);
  });
  it('does not promise a new line when the button only shows or changes something', () => {
    for (const action of ['Refresh', 'Approve', 'Save rules', 'Print', 'Clear']) expect(buildDemo(form([action])).adds, action).toBe(false);
    const { steps } = buildDemo(form([]));
    expect(steps.some((step) => step.kind === 'press')).toBe(false);
    expect(steps.at(-1).name).toBe('The list shows the result');
  });
});

describe('The city', () => {
  it('gives every feature its own window inside the wall', () => {
    for (const count of [1, 2, 7, 15]) {
      const front = frontOf('Finance', count);
      expect(front.windows).toHaveLength(count);
      expect(new Set(front.windows.map(({ x, y }) => `${x},${y}`)).size).toBe(count);
      for (const { x, y } of front.windows) { expect(x + WINDOW.w).toBeLessThan(front.w); expect(y + WINDOW.h).toBeLessThan(front.h); }
    }
  });
  const nodes = [['a', 0, 0], ['b', 1, 0], ['c', 1, 1], ['d', 2, 2]].map(([id, column, row]) => ({ id, column, row }));
  const edges = [['a', 'b'], ['b', 'c'], ['a', 'c'], ['a', 'd']].map(([from, to]) => ({ from, to }));
  it('starts and ends every road at the wall of its two buildings', () => {
    for (const edge of edges) {
      const { points } = roadOf(edge, nodes, edges);
      for (const [id, [x, y]] of [[edge.from, points[0]], [edge.to, points.at(-1)]]) {
        const box = placeOf(nodes.find((node) => node.id === id));
        const onSide = (x === box.x || x === box.x + PLOT) && y > box.y && y < box.y + PLOT;
        const onTop = (y === box.y || y === box.y + PLOT) && x > box.x && x < box.x + PLOT;
        expect(onSide || onTop, `${edge.from}-${edge.to} at ${id}`).toBe(true);
      }
      expect(track(points)).toMatch(/^M[\d.-]+ [\d.-]+( [LQ][\d. -]+)+$/);
    }
  });
  it('walks along the small street with the arrow keys and around its end', () => {
    const modules = ['Overview', 'Finance', 'Reports']; const onChange = vi.fn();
    render(<MemoryRouter><Skyline modules={modules} countOf={() => 3} value="Overview" href={(name) => `?module=${name}`} onChange={onChange} /></MemoryRouter>);
    fireEvent.keyDown(screen.getByRole('navigation', { name: 'Modules' }), { key: 'ArrowLeft' });
    expect(onChange).toHaveBeenLastCalledWith('Reports');
  });
});

describe('The production flow', () => {
  const step = (id, kind, lane, column, extra) => ({ id, kind, phase: 'p', lane, column, title: `Step ${id}`, text: 'Work.', screens: [], writes: [], ...extra });
  const data = { features: [], production: {
    student: { name: 'Ayesha Example' }, phases: [{ id: 'p', title: 'Phase' }], lanes: [{ id: 'one', title: 'Office one' }, { id: 'two', title: 'Office two' }],
    steps: [step('a', 'start', 'one', 0), step('b', 'check', 'two', 1, { who: 'Registrar', entry: ['Papers', 'Checked'] }), step('c', 'end', 'one', 2)],
    links: [{ from: 'a', to: 'b', label: '' }, { from: 'b', to: 'c', label: 'Yes' }, { from: 'b', to: 'a', label: 'No, again', out: 'bottom', in: 'bottom' }],
  } };
  it('joins every line to the edge of its two shapes', () => {
    const { shapes, lines } = planOf(data.production);
    for (const line of lines) for (const [id, [x, y]] of [[line.from, line.points[0]], [line.to, line.points.at(-1)]]) {
      const shape = shapes[id];
      expect(Math.abs(x - shape.x) === shape.halfW || Math.abs(y - shape.y) === shape.halfH, `${line.key} at ${id}`).toBe(true);
    }
  });
  it('shows both answers of a question and follows them', () => {
    const onStep = vi.fn();
    render(<MemoryRouter><FlowDiagram data={data} stepId="b" onStep={onStep} onPhase={() => {}} /></MemoryRouter>);
    const card = screen.getByRole('complementary', { name: 'Step b' });
    expect(card.textContent).toContain('Checked');
    fireEvent.click(within(card).getByRole('button', { name: /^No/ }));
    expect(onStep).toHaveBeenLastCalledWith('a');
    fireEvent.click(screen.getByRole('button', { name: 'Next step' }));
    expect(onStep).toHaveBeenLastCalledWith('c');
  });
});

describe('The sheet of tables', () => {
  const column = (name, key) => ({ name, type: 'number', required: true, ...(key ? { key } : {}) });
  const table = (id, group, ...links) => ({ id, group, text: `${id} text`, columns: [column('id', 'primary'), ...links.map((name) => column(name, 'link'))] });
  const data = {
    groups: ['Students', 'Finance'],
    tables: [table('students', 'Students'), table('guardians', 'Students', 'student_id'), table('ring_a', 'Finance', 'b_id'), table('ring_b', 'Finance', 'a_id'), table('invoices', 'Finance', 'student_id', 'parent_id'), table('alone', 'Finance')],
    links: [['guardians', 'student_id', 'students'], ['invoices', 'student_id', 'students'], ['invoices', 'parent_id', 'invoices'], ['ring_a', 'b_id', 'ring_b'], ['ring_b', 'a_id', 'ring_a']].map(([from, name, to]) => ({ from, column: name, to, one: false })),
  };
  it('places every table once and never on top of another one, also with rings and links to itself', () => {
    const { at } = drawAll(data); const boxes = [...at.values()];
    expect(boxes).toHaveLength(data.tables.length);
    for (const a of boxes) for (const b of boxes) if (a.id < b.id) expect(a.x < b.x + BOX.w && b.x < a.x + BOX.w && a.y < b.y + b.h && b.y < a.y + a.h, `${a.id} on ${b.id}`).toBe(false);
  });
  it('shows for one table what it points to and who uses it', () => {
    const onOpen = vi.fn();
    render(<TableView data={data} table={data.tables[0]} back="All modules" onOpen={onOpen} onBack={() => {}} />);
    expect(screen.getByText('Points to no other table')).toBeTruthy();
    expect(screen.getByText('Used by 2 tables')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'invoices' }));
    expect(onOpen).toHaveBeenCalledWith('invoices');
  });
});
