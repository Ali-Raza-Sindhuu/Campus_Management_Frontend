import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';
import { buildDemo } from '@/features/manual/demoScript';
import { NODE, place, routeOf, track } from '@/features/manual/mapRoutes';
import { MODULE_ICONS } from '@/features/manual/moduleIcons';
import { ModuleWheel } from '@/features/manual/components/ModuleWheel';
import { ProductionLine } from '@/features/manual/components/ProductionLine';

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

describe('The map', () => {
  const nodes = [['a', 0, 0], ['b', 1, 0], ['c', 1, 1], ['d', 2, 2]].map(([id, column, row]) => ({ id, column, row }));
  const edges = [['a', 'b'], ['b', 'c'], ['a', 'c'], ['a', 'd']].map(([from, to]) => ({ from, to }));
  it('starts and ends every track on the edge of its two modules', () => {
    for (const edge of edges) {
      const { points } = routeOf(edge, nodes, edges);
      for (const [id, [x, y]] of [[edge.from, points[0]], [edge.to, points.at(-1)]]) {
        const box = place(nodes.find((node) => node.id === id));
        const onSide = (x === box.x || x === box.x + NODE.w) && y > box.y && y < box.y + NODE.h;
        const onTop = (y === box.y || y === box.y + NODE.h) && x > box.x && x < box.x + NODE.w;
        expect(onSide || onTop, `${edge.from}-${edge.to} at ${id}`).toBe(true);
      }
      expect(track(points)).toMatch(/^M[\d.-]+ [\d.-]+( [LQ][\d. -]+)+$/);
    }
  });
});

describe('The turntable', () => {
  const modules = Object.keys(MODULE_ICONS);
  const wheel = (value, onChange) => (
    <MemoryRouter><ModuleWheel modules={modules} covers={{}} value={value} href={(name) => `?module=${name}`} onChange={onChange} /></MemoryRouter>
  );
  it('turns with the arrow keys and goes around the end', () => {
    const onChange = vi.fn();
    const { rerender } = render(wheel(modules[0], onChange));
    expect(modules).toHaveLength(15);
    fireEvent.keyDown(screen.getByRole('navigation', { name: 'Modules' }), { key: 'ArrowUp' });
    expect(onChange).toHaveBeenLastCalledWith(modules.at(-1));
    rerender(wheel(modules.at(-1), onChange));
    expect(screen.getByRole('link', { current: true }).textContent).toBe(modules.at(-1));
    fireEvent.keyDown(screen.getByRole('navigation', { name: 'Modules' }), { key: 'ArrowDown' });
    expect(onChange).toHaveBeenLastCalledWith(modules[0]);
  });
});

describe('The production line', () => {
  const station = (id, phase) => ({ id, phase, title: `Station ${id}`, photo: '/media/site/x.jpg', who: 'Registrar', text: 'Work.', screens: ['one'], entry: { label: `Label ${id}`, value: `Value ${id}` } });
  const data = { features: [{ id: 'one', name: 'One', picture: true }], production: { student: { name: 'Ayesha Example', programme: 'BSCS', intake: 'Fall' }, phases: [{ id: 'p', title: 'Phase' }], stations: ['a', 'b', 'c'].map((id) => station(id, 'p')) } };
  it('gives the file one entry for every station reached', () => {
    const onStation = vi.fn();
    render(<ProductionLine data={data} stationId="b" onStation={onStation} />);
    const file = screen.getByRole('complementary', { name: 'File of Ayesha Example' });
    expect(file.textContent).toContain('Value a');
    expect(file.textContent).toContain('Value b');
    expect(file.textContent).not.toContain('Value c');
    fireEvent.click(screen.getByRole('button', { name: 'Next station' }));
    expect(onStation).toHaveBeenCalledWith('c');
  });
});
