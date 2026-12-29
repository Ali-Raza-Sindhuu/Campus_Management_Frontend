/** Square lines with round corners, used by every drawing of the manual. */
export function track(points, corner = 10) {
  const [first, ...rest] = points;
  let d = `M${first[0]} ${first[1]}`;
  rest.forEach(([x, y], i) => {
    const after = rest[i + 1];
    if (!after) { d += ` L${x} ${y}`; return; }
    const near = ([ax, ay]) => {
      const length = Math.hypot(ax - x, ay - y) || 1; const r = Math.min(corner, length / 2);
      return [x + ((ax - x) / length) * r, y + ((ay - y) / length) * r];
    };
    const [inX, inY] = near(points[i]); const [outX, outY] = near(after);
    d += ` L${inX} ${inY} Q${x} ${y} ${outX} ${outY}`;
  });
  return d;
}
