/** A-984: geometry of the production flow. A step stands in the lane of its office; lines leave and enter at a side of the shape. */
export const COLUMN = 162; export const LANE = 150; export const TOP = 64;
const SIZE = { step: [66, 36], check: [73, 50], start: [44, 23], end: [58, 23] };

export function planOf({ steps, lanes, links, phases }) {
  const row = Object.fromEntries(lanes.map((lane, n) => [lane.id, n]));
  const shapes = Object.fromEntries(steps.map((step) => {
    const [halfW, halfH] = SIZE[step.kind];
    return [step.id, { ...step, halfW, halfH, x: step.column * COLUMN + COLUMN / 2, y: TOP + row[step.lane] * LANE + LANE / 2 }];
  }));
  const side = (shape, name) => ({ right: [shape.x + shape.halfW, shape.y], left: [shape.x - shape.halfW, shape.y], top: [shape.x, shape.y - shape.halfH], bottom: [shape.x, shape.y + shape.halfH] })[name];
  const lines = links.map((link) => {
    const from = shapes[link.from]; const to = shapes[link.to]; const out = link.out ?? 'right'; const into = link.in ?? 'left';
    const a = side(from, out); const b = side(to, into); let points;
    if (out === into) { // around: over the top or under the bottom
      const y = out === 'top' ? Math.min(a[1], b[1]) - 12 : Math.max(a[1], b[1]) + 11;
      points = [a, [a[0], y], [b[0], y], b];
    } else if (out === 'right') points = a[1] === b[1] ? [a, b] : [a, [to.x - COLUMN / 2, a[1]], [to.x - COLUMN / 2, b[1]], b];
    else points = a[0] === b[0] ? [a, b] : [a, [a[0], b[1]], b];
    const sign = { right: [a[0] - 4, a[1] - 13], top: [a[0] + 8, a[1] - 17], bottom: [a[0] + 8, a[1] + 26] }[out];
    const back = out === 'top' && into === 'top'; // its answer stands at the left, inside its own phase
    if (back) sign[0] = a[0] - 8;
    return { ...link, back, key: `${link.from}-${link.to}`, points, sign, side: Boolean(link.out) && link.label.startsWith('No') };
  });
  const bands = phases.map((phase) => {
    const own = steps.filter((step) => step.phase === phase.id).map((step) => step.column);
    const x = Math.min(...own) * COLUMN;
    return { ...phase, x, w: (Math.max(...own) + 1) * COLUMN - x };
  });
  return { shapes, lines, bands, width: (Math.max(...steps.map((step) => step.column)) + 1) * COLUMN, height: TOP + lanes.length * LANE };
}

/** Breaks a short title into lines that fit a shape. */
export function wrap(text, letters) {
  return String(text).split(' ').reduce((lines, word) => {
    const last = lines.at(-1);
    if (last && `${last} ${word}`.length <= letters) lines[lines.length - 1] = `${last} ${word}`; else lines.push(word);
    return lines;
  }, []);
}
