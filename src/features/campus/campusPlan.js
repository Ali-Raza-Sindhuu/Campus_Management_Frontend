/**
 * Turns the buildings of the API into a plan of the campus: real map positions in metres, footprints from the
 * covered area and the number of floors. Blocks that would touch are moved apart, the way a scale model is laid out.
 */
const METRES_PER_DEGREE = 111_320;
const SQM_PER_SQFT = 0.0929;
const GAP = 14;

export function campusPlan(buildings) {
  const placed = buildings.filter((row) => row.latitude && row.longitude);
  if (placed.length < 2) return null;
  const mean = (key) => placed.reduce((sum, row) => sum + Number(row[key]), 0) / placed.length;
  const [lat, lng] = [mean('latitude'), mean('longitude')];
  const east = METRES_PER_DEGREE * Math.cos((lat * Math.PI) / 180);
  const blocks = placed.map((row) => {
    const floors = Math.max(1, Number(row.totalFloors) || 1);
    const footprint = Math.max(500, ((Number(row.coveredAreaSqft) || 20_000) / floors) * SQM_PER_SQFT);
    return {
      building: row, floors, width: Math.sqrt(footprint * 1.4), depth: Math.sqrt(footprint / 1.4),
      x: (Number(row.longitude) - lng) * east, y: (lat - Number(row.latitude)) * METRES_PER_DEGREE,
    };
  });
  for (let round = 0; round < 200; round += 1) {
    let moved = false;
    for (let i = 0; i < blocks.length; i += 1) {
      for (let j = i + 1; j < blocks.length; j += 1) {
        const [a, b] = [blocks[i], blocks[j]];
        const overX = (a.width + b.width) / 2 + GAP - Math.abs(a.x - b.x);
        const overY = (a.depth + b.depth) / 2 + GAP - Math.abs(a.y - b.y);
        if (overX > 0.5 && overY > 0.5) {
          const axis = overX < overY ? 'x' : 'y';
          const push = (Math.min(overX, overY) / 2) * (a[axis] <= b[axis] ? 1 : -1);
          a[axis] -= push; b[axis] += push; moved = true;
        }
      }
    }
    if (!moved) break;
  }
  const edge = (pick, axis, size, sign) => pick(...blocks.map((block) => block[axis] + (sign * block[size]) / 2));
  const [left, right] = [edge(Math.min, 'x', 'width', -1), edge(Math.max, 'x', 'width', 1)];
  const [top, bottom] = [edge(Math.min, 'y', 'depth', -1), edge(Math.max, 'y', 'depth', 1)];
  const margin = 26;
  return {
    width: right - left + margin * 2,
    depth: bottom - top + margin * 2,
    blocks: blocks.map((block) => ({ ...block, x: block.x - left + margin - block.width / 2, y: block.y - top + margin - block.depth / 2 })),
  };
}
