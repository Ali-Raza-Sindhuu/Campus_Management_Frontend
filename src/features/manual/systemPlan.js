/** A-982: places the modules of the map and draws the arrows between them. Used by the screen and by the PDF. */
export const CARD = { w: 168, h: 122 };
const GAP = { x: 108, y: 66 }; const PAD = 6;

export function systemPlan(map) {
  const boxes = Object.fromEntries(map.nodes.filter((node) => !node.support).map((node) => [node.id, { ...node, x: PAD + node.column * (CARD.w + GAP.x), y: PAD + node.row * (CARD.h + GAP.y) }]));
  const edges = map.edges.map((edge) => {
    const a = boxes[edge.from]; const b = boxes[edge.to]; const dx = b.column - a.column; const dy = b.row - a.row;
    const key = `${edge.from}-${edge.to}`; const midA = [a.x + CARD.w / 2, a.y + CARD.h / 2]; const midB = [b.x + CARD.w / 2, b.y + CARD.h / 2];
    // Beside each other: a straight line, the words above it.
    if (dy === 0) {
      const way = Math.sign(dx); const points = [[midA[0] + way * CARD.w / 2, midA[1]], [midB[0] - way * CARD.w / 2, midB[1]]];
      return { ...edge, key, points, spot: { x: (points[0][0] + points[1][0]) / 2, y: midA[1] - 9, align: 'middle' } };
    }
    // Above each other: a straight line, the words at its right.
    if (dx === 0 && Math.abs(dy) === 1) {
      const way = Math.sign(dy); const points = [[midA[0], midA[1] + way * CARD.h / 2], [midB[0], midB[1] - way * CARD.h / 2]];
      return { ...edge, key, points, spot: { x: midA[0] + 9, y: (points[0][1] + points[1][1]) / 2 + 4, align: 'start' } };
    }
    // The same column, further away: through the lane at the left.
    if (dx === 0) {
      const lane = a.x - 20; const end = midB[1] + 32;
      return { ...edge, key, points: [[a.x, midA[1]], [lane, midA[1]], [lane, end], [b.x, end]], spot: { x: lane - 8, y: a.y - GAP.y / 2 + 22, align: 'end' } };
    }
    // Another row and column: through the lane between the rows.
    const way = Math.sign(dy); const lane = a.y + (way > 0 ? CARD.h : 0) + way * GAP.y / 2; const out = midA[0] - 46;
    return { ...edge, key, points: [[out, midA[1] + way * CARD.h / 2], [out, lane], [midB[0], lane], [midB[0], midB[1] - way * CARD.h / 2]], spot: { x: midB[0] + 10, y: lane - 8, align: 'start' } };
  });
  const all = Object.values(boxes);
  return { boxes, edges, support: map.nodes.filter((node) => node.support), width: Math.max(...all.map((box) => box.x)) + CARD.w + PAD, height: Math.max(...all.map((box) => box.y)) + CARD.h + PAD };
}
