import { campusPlan } from './campusPlan';

/**
 * The plan as a flat map. A campus that is longer from north to south is turned a quarter on wide screens so that it
 * fills the page: north then points to the right (`north` is the angle of the arrow).
 */
export function campusMap(buildings, { landscape = false } = {}) {
  const plan = campusPlan(buildings);
  if (!plan) return null;
  const turned = landscape && plan.depth > plan.width;
  const blocks = plan.blocks.map((block, index) => ({
    number: index + 1, building: block.building,
    ...(turned ? { x: plan.depth - block.y - block.depth, y: block.x, width: block.depth, height: block.width } : { x: block.x, y: block.y, width: block.width, height: block.depth }),
  }));
  return { width: turned ? plan.depth : plan.width, height: turned ? plan.width : plan.depth, north: turned ? 90 : 0, blocks };
}
