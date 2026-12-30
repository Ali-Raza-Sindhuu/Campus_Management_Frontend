/**
 * The drawing of each module (docs/10 §11), as plain shapes on a 120 × 80 field, so that the screen (Art.jsx) and the
 * PDFs (pdf/paper.js) draw the very same picture. A shape is one of:
 *   ['r', x, y, w, h, radius, colour] · ['c', x, y, radius, colour] · ['p', [[x, y], …], colour] · ['l', [[x, y], …], width, colour]
 */
export const FIELD = { w: 120, h: 80 };
/** Flat colours on paper. On the screen the same names are tokens (`--art-*`), so the dark theme can change them. */
export const COLOURS = { ink: '#232429', red: '#94142f', rose: '#c45a6e', gold: '#d4a017', steel: '#9b9ca5', mist: '#e2e2e5', paper: '#ffffff' };

const r = (x, y, w, h, radius, colour) => ['r', x, y, w, h, radius, colour];
const c = (x, y, radius, colour) => ['c', x, y, radius, colour];
const p = (colour, ...points) => ['p', points, colour];
const l = (colour, width, ...points) => ['l', points, width, colour];
const lines = (x, y, w, n, step = 7) => Array.from({ length: n }, (_, i) => r(x, y + i * step, i === n - 1 ? w * 0.6 : w, 3, 1.5, 'mist'));

function gear(x, y, inner, outer, teeth, colour) {
  const points = []; const part = Math.PI / teeth;
  for (let n = 0; n < teeth; n += 1) for (const [turn, reach] of [[-0.62, inner], [-0.36, outer], [0.36, outer], [0.62, inner]]) {
    const angle = (2 * n + turn) * part; points.push([x + Math.cos(angle) * reach, y + Math.sin(angle) * reach]);
  }
  return ['p', points, colour];
}

export const ART = {
  Overview: [r(50, 58, 20, 10, 0, 'steel'), r(38, 66, 44, 5, 2.5, 'ink'), r(16, 8, 88, 52, 5, 'ink'), r(21, 13, 78, 42, 2, 'paper'), r(27, 19, 28, 14, 2, 'red'), r(27, 37, 28, 13, 2, 'mist'), r(62, 38, 6, 12, 1, 'steel'), r(72, 30, 6, 20, 1, 'gold'), r(82, 21, 6, 29, 1, 'red')],
  Academics: [p('red', [36, 34], [60, 45], [84, 34], [84, 55], [72, 62], [60, 64], [48, 62], [36, 55]), p('ink', [60, 9], [108, 28], [60, 47], [12, 28]), l('gold', 2.5, [60, 28], [99, 33], [99, 52]), c(99, 55, 4, 'gold')],
  Registration: [r(28, 9, 56, 65, 5, 'ink'), r(33, 16, 46, 53, 2, 'paper'), r(45, 4, 22, 10, 3, 'steel'), ...[27, 42, 57].flatMap((y, n) => [r(38, y - 4, 9, 9, 2, n < 2 ? 'red' : 'mist'), r(52, y - 1.5, 21, 3, 1.5, 'mist'), ...(n < 2 ? [l('paper', 1.8, [40, y + 0.5], [42, y + 2.5], [45, y - 2])] : [])]), p('gold', [90, 24], [98, 28], [83, 58], [75, 54]), p('ink', [75, 54], [83, 58], [74, 66])],
  Examinations: [r(26, 5, 56, 70, 5, 'ink'), r(30, 9, 48, 62, 2, 'paper'), l('red', 4, [38, 36], [47, 15], [56, 36]), l('red', 4, [41, 29], [53, 29]), ...lines(37, 44, 32, 3), c(84, 52, 19, 'ink'), c(84, 52, 14.5, 'paper'), l('ink', 3, [84, 42], [84, 52]), l('red', 3, [84, 52], [91, 56])],
  Admissions: [r(20, 26, 80, 46, 4, 'ink'), r(29, 6, 62, 50, 3, 'steel'), r(31, 8, 58, 48, 2, 'paper'), r(37, 14, 24, 5, 2.5, 'red'), ...lines(37, 24, 46, 2), p('red', [20, 30], [60, 56], [100, 30], [100, 72], [20, 72]), c(60, 57, 9, 'gold'), l('ink', 2.2, [56, 57], [59, 60], [64.5, 53.5])],
  Students: [c(28, 35, 9, 'steel'), r(13, 47, 30, 26, 11, 'ink'), c(92, 35, 9, 'steel'), r(77, 47, 30, 26, 11, 'ink'), r(36, 42, 48, 32, 14, 'red'), c(60, 29, 12.5, 'gold'), p('ink', [60, 6], [82, 15], [60, 24], [38, 15]), l('ink', 2, [80, 15], [80, 27])],
  Campus: [r(24, 32, 72, 34, 0, 'mist'), p('red', [14, 28], [60, 5], [106, 28]), c(60, 19, 4.5, 'paper'), r(20, 28, 80, 6, 0, 'ink'), ...[28, 42, 72, 86].map((x) => r(x, 34, 7, 31, 0, 'steel')), r(53, 43, 14, 23, 1, 'gold'), r(18, 65, 84, 5, 0, 'ink'), r(12, 70, 96, 4, 0, 'steel')],
  Finance: [r(16, 14, 66, 46, 4, 'red'), r(21, 19, 56, 36, 2, 'paper'), c(49, 37, 10, 'red'), l('paper', 2.4, [45, 41], [45, 33], [53, 41], [53, 33]), r(26, 24, 8, 3, 1.5, 'mist'), r(64, 47, 8, 3, 1.5, 'mist'), ...[0, 1, 2, 3, 4].map((n) => r(74, 65 - n * 8, 32, 7, 3, n % 2 ? 'ink' : 'gold'))],
  'Human resources': [l('red', 4, [44, 2], [60, 17], [76, 2]), r(34, 15, 52, 60, 5, 'ink'), r(39, 24, 42, 46, 2, 'paper'), r(54, 17.5, 12, 3.5, 1.7, 'steel'), r(47, 46, 26, 12, 6, 'red'), c(60, 38, 8, 'gold'), r(45, 62, 30, 3, 1.5, 'mist')],
  'Campus services': [r(12, 16, 72, 44, 7, 'red'), r(18, 23, 16, 14, 2, 'paper'), r(37, 23, 16, 14, 2, 'paper'), r(56, 23, 22, 14, 2, 'paper'), r(12, 44, 72, 5, 0, 'gold'), c(29, 61, 9, 'ink'), c(29, 61, 3.5, 'paper'), c(67, 61, 9, 'ink'), c(67, 61, 3.5, 'paper'), r(90, 24, 8, 46, 1.5, 'ink'), r(90, 31, 8, 4, 0, 'gold'), r(99, 32, 8, 38, 1.5, 'steel'), r(99, 58, 8, 4, 0, 'paper')],
  Website: [r(14, 8, 92, 62, 5, 'ink'), r(18, 20, 84, 46, 2, 'paper'), c(22, 14, 2, 'red'), c(29, 14, 2, 'gold'), c(36, 14, 2, 'steel'), r(24, 26, 34, 18, 2, 'red'), ...lines(24, 50, 34, 2, 6), c(80, 43, 15, 'steel'), c(80, 43, 12.5, 'paper'), l('steel', 2, [67, 43], [93, 43]), l('steel', 2, [80, 30], [80, 56]), l('steel', 2, [80, 30], [74, 36], [74, 50], [80, 56]), l('steel', 2, [80, 30], [86, 36], [86, 50], [80, 56])],
  Communication: [p('steel', [30, 46], [44, 48], [49, 71], [38, 71]), r(14, 27, 22, 21, 5, 'ink'), p('red', [34, 27], [76, 9], [76, 66], [34, 48]), r(75, 6, 6, 63, 3, 'ink'), l('gold', 3.5, [90, 24], [100, 17]), l('gold', 3.5, [91, 38], [105, 38]), l('gold', 3.5, [90, 52], [100, 59])],
  Reports: [r(18, 7, 84, 66, 5, 'ink'), r(23, 12, 74, 56, 2, 'paper'), r(31, 48, 9, 14, 1, 'steel'), r(45, 41, 9, 21, 1, 'red'), r(59, 45, 9, 17, 1, 'steel'), r(73, 33, 9, 29, 1, 'red'), l('gold', 3, [31, 36], [47, 26], [62, 31], [85, 18]), c(47, 26, 3.2, 'gold'), c(62, 31, 3.2, 'gold'), c(85, 18, 3.2, 'gold')],
  Settings: [gear(50, 42, 24, 31, 9, 'ink'), c(50, 42, 11, 'paper'), gear(90, 24, 12.5, 17, 8, 'red'), c(90, 24, 5.5, 'paper'), c(91, 61, 7, 'gold')],
  'Security & access': [p('ink', [60, 3], [94, 13], [93, 40], [84, 58], [60, 76], [36, 58], [27, 40], [26, 13]), p('red', [60, 10], [87, 18], [86, 39], [79, 53], [60, 67]), c(60, 32, 8.5, 'paper'), p('paper', [57, 36], [63, 36], [67, 54], [53, 54])],
};
export const artOf = (name) => ART[name] ?? ART.Overview;
