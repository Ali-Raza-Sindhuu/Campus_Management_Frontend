/** A-982: the campus seen from above at an angle. Modules stand on a grid; roads follow the grid and never cross a building. */
export const PLOT = 76; const PITCH = 186; const LANE = 13;
const ACROSS = 1.02; const DOWN = 0.37;

export const placeOf = (node) => ({ x: node.column * PITCH, y: node.row * PITCH });

/** Ground point (and height) to drawing point. */
export const lift = (x, y, z = 0) => [(x - y) * ACROSS, (x + y) * DOWN - z];

/** Ground points of the road between two modules and the spot for its sign. */
export function roadOf(edge, nodes, edges) {
  const from = nodes.find((node) => node.id === edge.from); const to = nodes.find((node) => node.id === edge.to);
  const a = placeOf(from); const b = placeOf(to); const half = PLOT / 2;
  if (from.column === to.column) {
    const down = to.row > from.row; const x = a.x + half; const y1 = down ? a.y + PLOT : a.y; const y2 = down ? b.y : b.y + PLOT;
    return { points: [[x, y1], [x, y2]], spot: [x, (y1 + y2) / 2] };
  }
  const right = to.column > from.column; const x1 = right ? a.x + PLOT : a.x; const x2 = right ? b.x : b.x + PLOT;
  if (from.row === to.row) return { points: [[x1, a.y + half], [x2, a.y + half]], spot: [(x1 + x2) / 2, a.y + half] };
  const gap = (PITCH - PLOT) / 2; const down = to.row > from.row;
  /** Is this side of the module already used by a straight road? */
  const straight = (node, side) => edges.some((item) => {
    if (item.from !== node.id && item.to !== node.id) return false;
    const other = nodes.find((entry) => entry.id === (item.from === node.id ? item.to : item.from));
    return other.row === node.row && Math.sign(other.column - node.column) === side;
  });
  const y1 = a.y + half + (straight(from, right ? 1 : -1) ? (down ? LANE : -LANE) : 0);
  if (Math.abs(to.row - from.row) === 1) {
    const lane = right ? x2 - gap : x2 + gap; const y2 = b.y + half + (straight(to, right ? -1 : 1) ? (down ? -LANE : LANE) : 0);
    return { points: [[x1, y1], [lane, y1], [lane, y2], [x2, y2]], spot: [lane, (y1 + y2) / 2] };
  }
  // Farther away: past the module on the outside, then in from above or below.
  const lane = right ? b.x + PLOT + gap : b.x - gap; const x = b.x + half; const y2 = down ? b.y : b.y + PLOT; const shelf = down ? y2 - gap : y2 + gap;
  return { points: [[x1, y1], [lane, y1], [lane, shelf], [x, shelf], [x, y2]], spot: [(x1 + lane) / 2, y1] };
}

/** Heights of the blocks: the busier the office, the taller the building. */
const TALL = { finance: 82, hr: 66, admissions: 66, academics: 66, exams: 50, students: 50, services: 48, campus: 32, registration: 34, access: 50, settings: 32, website: 32, comms: 32, reports: 48 };
export const tallOf = (id) => TALL[id] ?? 44;

/** The three faces of a block, its windows and the point above its roof. */
export function blockOf(node) {
  const { x, y } = placeOf(node); const z = tallOf(node.id); const line = (points) => points.map((point) => lift(...point).join(',')).join(' ');
  const far = PLOT; const windows = [];
  for (let level = 14; level + 12 < z; level += 18) {
    for (let n = 0; n < 4; n += 1) {
      const a = 9 + n * 17; const b = a + 9;
      windows.push(line([[x + a, y + far, level], [x + b, y + far, level], [x + b, y + far, level + 9], [x + a, y + far, level + 9]]), line([[x + far, y + a, level], [x + far, y + b, level], [x + far, y + b, level + 9], [x + far, y + a, level + 9]]));
    }
  }
  return {
    roof: line([[x, y, z], [x + far, y, z], [x + far, y + far, z], [x, y + far, z]]),
    left: line([[x, y + far, 0], [x + far, y + far, 0], [x + far, y + far, z], [x, y + far, z]]),
    right: line([[x + far, y, 0], [x + far, y + far, 0], [x + far, y + far, z], [x + far, y, z]]),
    lawn: line([[x - 14, y - 14], [x + far + 14, y - 14], [x + far + 14, y + far + 14], [x - 14, y + far + 14]]),
    top: lift(x + far / 2, y + far / 2, z), door: lift(x + far / 2, y + far / 2, 0), windows,
  };
}
