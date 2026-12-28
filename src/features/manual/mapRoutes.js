/** Geometry of the system map: modules on a grid, connections drawn as square tracks with round corners. */
export const NODE = { w: 184, h: 66 };
const PITCH = { x: 254, y: 134 };
const PORT = 15; // a track that bends enters beside a straight one, never on top of it
const CORNER = 12;

export const place = (node) => ({ x: node.column * PITCH.x, y: node.row * PITCH.y });

/** Square path through the points with rounded corners. */
export function track(points) {
  const [first, ...rest] = points;
  let d = `M${first[0]} ${first[1]}`;
  rest.forEach(([x, y], i) => {
    const after = rest[i + 1];
    if (!after) { d += ` L${x} ${y}`; return; }
    const before = points[i];
    const near = ([ax, ay], [bx, by]) => {
      const length = Math.hypot(bx - ax, by - ay) || 1;
      const r = Math.min(CORNER, length / 2);
      return [bx + ((ax - bx) / length) * r, by + ((ay - by) / length) * r];
    };
    const [inX, inY] = near(before, [x, y]);
    const [outX, outY] = near(after, [x, y]);
    d += ` L${inX} ${inY} Q${x} ${y} ${outX} ${outY}`;
  });
  return d;
}

/** Points from one module to another, and the spot for the label. */
export function routeOf(edge, nodes, edges) {
  const from = nodes.find((node) => node.id === edge.from);
  const to = nodes.find((node) => node.id === edge.to);
  const a = place(from); const b = place(to);
  const midY = (box) => box.y + NODE.h / 2;
  if (from.column === to.column) {
    const down = to.row > from.row;
    const x = a.x + NODE.w / 2;
    const y1 = down ? a.y + NODE.h : a.y; const y2 = down ? b.y : b.y + NODE.h;
    return { points: [[x, y1], [x, y2]], spot: [x, (y1 + y2) / 2] };
  }
  const right = to.column > from.column;
  const x1 = right ? a.x + NODE.w : a.x;
  if (from.row === to.row) {
    const x2 = right ? b.x : b.x + NODE.w;
    return { points: [[x1, midY(a)], [x2, midY(a)]], spot: [(x1 + x2) / 2, midY(a)] };
  }
  const gap = (PITCH.x - NODE.w) / 2;
  const down = to.row > from.row;
  /** Is this side of the module already used by a straight track? */
  const straight = (node, side) => edges.some((item) => {
    if (item.from !== node.id && item.to !== node.id) return false;
    const other = nodes.find((entry) => entry.id === (item.from === node.id ? item.to : item.from));
    return other.row === node.row && Math.sign(other.column - node.column) === side;
  });
  const y1 = midY(a) + (straight(from, right ? 1 : -1) ? (down ? PORT : -PORT) : 0);
  if (Math.abs(to.row - from.row) === 1) {
    const x2 = right ? b.x : b.x + NODE.w;
    const lane = right ? x2 - gap : x2 + gap;
    const y2 = midY(b) + (straight(to, right ? -1 : 1) ? (down ? -PORT : PORT) : 0);
    return { points: [[x1, y1], [lane, y1], [lane, y2], [x2, y2]], spot: [lane, (y1 + y2) / 2] };
  }
  // Farther away: past the module on the outside, then in from above or below.
  const lane = right ? b.x + NODE.w + gap : b.x - gap;
  const x2 = b.x + NODE.w / 2;
  const y2 = down ? b.y : b.y + NODE.h;
  const shelf = down ? y2 - (PITCH.y - NODE.h) / 2 : y2 + (PITCH.y - NODE.h) / 2;
  return { points: [[x1, y1], [lane, y1], [lane, shelf], [x2, shelf], [x2, y2]], spot: [(x1 + lane) / 2, y1] };
}
