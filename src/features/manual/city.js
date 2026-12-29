/**
 * The manual as one university city (docs/13 §15). A module is a building, a feature is one of its windows.
 * All sizes are drawing units; nothing here is a rule of the system.
 */
export const WINDOW = { w: 28, h: 21, stepX: 36, stepY: 36 };
const SIDE = 11; const BASE = 30; const GAP = 16; const NARROW = 82; // room for a name under a small building

const SHAPES = {
  Overview: [1, 'clock'], Academics: [3, 'temple'], Registration: [2, 'gable'], Examinations: [2, 'steps'], Admissions: [3, 'arch'], Students: [2, 'gable'], Campus: [2, 'flat'], Finance: [3, 'tower'],
  'Human resources': [2, 'slant'], 'Campus services': [3, 'dome'], Website: [1, 'mast'], Communication: [2, 'dish'], Reports: [1, 'bars'], Settings: [2, 'saw'], 'Security & access': [2, 'castle'],
};

/** The front of one building: size, roof and the place of every window, first feature top left. */
export function frontOf(module, count) {
  const [columns, roof] = SHAPES[module] ?? [2, 'flat'];
  const floors = Math.max(1, Math.ceil(count / columns));
  const w = columns * WINDOW.stepX - (WINDOW.stepX - WINDOW.w) + SIDE * 2;
  return {
    roof, columns, floors, w, h: floors * WINDOW.stepY + BASE,
    windows: Array.from({ length: count }, (_, n) => ({ x: SIDE + (n % columns) * WINDOW.stepX, y: 12 + Math.floor(n / columns) * WINDOW.stepY })),
  };
}

/** Name of a module in one or two short lines. */
export const linesOf = (module) => (module.length > 13 ? [module.slice(0, module.lastIndexOf(' ')), module.slice(module.lastIndexOf(' ') + 1)] : [module]);

/** All buildings side by side. */
export function streetOf(modules, countOf) {
  let x = 0;
  const sites = modules.map((module) => {
    const front = frontOf(module, countOf(module));
    const slot = Math.max(front.w, NARROW);
    const site = { module, ...front, x: x + (slot - front.w) / 2, middle: x + slot / 2 };
    x += slot + GAP;
    return site;
  });
  return { sites, width: x - GAP, height: Math.max(...sites.map((site) => site.h)) + ROOF };
}
export const ROOF = 52; // room for the highest roof
