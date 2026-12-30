import { CARD, systemPlan } from '../systemPlan';
import { breathe, drawTable, INK, openPaper } from './paper';

function drawMap(paper, plan, { x, y, k, story }) {
  const at = ([px, py]) => [x + px * k, y + py * k]; const order = story?.steps.map((step) => step.node) ?? [];
  const lit = new Set(order.slice(1).map((id, n) => `${order[n]}-${id}`));
  const words = ({ label, spot }) => paper.text(label, x + spot.x * k, y + (spot.y - 13) * k, { size: 12 * k, colour: INK.soft, align: { start: 'left', middle: 'center', end: 'right' }[spot.align] });
  const road = (edge) => {
    const on = lit.has(edge.key); const points = edge.points.map(at);
    paper.path(points, { line: INK.paper, width: 7 * k }); // a gap where two lines cross
    paper.arrow(points, { line: on ? INK.red : INK.steel, width: (on ? 3 : 1.5) * k, head: 10 * k });
    if (!story) words(edge);
  };
  const card = (box) => {
    const [px, py] = at([box.x, box.y]); const n = order.indexOf(box.id); const middle = px + (CARD.w * k) / 2;
    paper.rect(px, py, CARD.w * k, CARD.h * k, { fill: INK.paper, line: n >= 0 ? INK.red : INK.line, width: (n >= 0 ? 2 : 1.2) * k, radius: 10 * k });
    paper.art(box.group, middle - 49 * k, py + 9 * k, 98 * k);
    paper.text(box.title, middle, py + 80 * k, { size: 13 * k, bold: true, colour: INK.ink, align: 'center' });
    paper.text(box.note, middle, py + 98 * k, { size: 10 * k, colour: INK.soft, align: 'center' });
    if (n >= 0) { paper.circle(px, py, 12 * k, INK.red); paper.text(String(n + 1), px, py - 9 * k, { size: 12 * k, bold: true, colour: INK.paper, align: 'center' }); }
  };
  const [near, far] = [plan.edges.filter((edge) => !story || lit.has(edge.key)), plan.edges.filter((edge) => story && !lit.has(edge.key))];
  const boxes = Object.values(plan.boxes);
  if (story) paper.pale(() => { far.forEach(road); boxes.filter((box) => !order.includes(box.id)).forEach(card); });
  near.forEach(road); boxes.filter((box) => !story || order.includes(box.id)).forEach(card);
}

/** System flow: A4 landscape. The whole map on one page, a page for each journey, and the list of what moves where. */
export default async function systemPdf(data, _options, report) {
  const map = data.system; const plan = systemPlan(map); const names = Object.fromEntries(map.nodes.map((node) => [node.id, node.title]));
  const paper = await openPaper({ title: 'System flow', orientation: 'landscape' }); const M = 40; const wide = paper.w - M * 2;
  paper.brand(M, 28); paper.text('System flow', M, 56, { size: 24, bold: true, colour: INK.ink, lead: 1.2 });
  paper.text('One student record connects the modules. An arrow shows what one module gives to the next.', paper.w - M, 67, { size: 10, colour: INK.soft, align: 'right' });
  const k = Math.min(wide / plan.width, 390 / plan.height); paper.mark('The whole map');
  drawMap(paper, plan, { x: (paper.w - plan.width * k) / 2, y: 96, k });
  plan.support.forEach((node, n) => {
    const x = M + n * (wide / plan.support.length); const w = wide / plan.support.length - 10;
    paper.rect(x + 5, 496, w, 58, { fill: INK.wash, radius: 6 }); paper.art(node.group, x + 14, 502, 68);
    paper.text(node.title, x + 92, 505, { size: 10.5, bold: true, colour: INK.ink }); paper.text(node.note, x + 92, 521, { size: 8.5, colour: INK.soft, width: w - 100, most: 2 });
  });
  for (const [n, story] of map.stories.entries()) {
    paper.add(); paper.mark(story.title);
    paper.text(`Journey ${n + 1} of ${map.stories.length}`, M, 34, { size: 9.5, colour: INK.red, bold: true }); paper.text(story.title, M, 48, { size: 24, bold: true, colour: INK.ink, lead: 1.2 });
    let y = 108;
    story.steps.forEach((step, i) => {
      const last = i === story.steps.length - 1; const end = paper.text(step.text, M + 32, y + 17, { size: 10, colour: INK.text, width: 168 });
      if (!last) paper.path([[M + 10, y + 24], [M + 10, Math.max(end, y + 60) + 6]], { line: INK.red, width: 1.4 });
      paper.circle(M + 10, y + 10, 10, INK.red); paper.text(String(i + 1), M + 10, y + 3, { size: 10, bold: true, colour: INK.paper, align: 'center' });
      paper.text(names[step.node], M + 32, y, { size: 12, bold: true, colour: INK.ink }); y = Math.max(end, y + 60) + 14;
    });
    drawMap(paper, plan, { x: M + 226, y: 118, k: (wide - 226) / plan.width, story });
    await breathe(report, (n + 1) / (map.stories.length + 1));
  }
  paper.add(); paper.mark('What moves between the modules');
  paper.text('What moves between the modules', M, 34, { size: 20, bold: true, colour: INK.ink, lead: 1.2 });
  drawTable(paper, { x: M, y: 74, bottom: paper.h - 44, onPage: () => { paper.add(); return 40; }, size: 10, pad: 8,
    columns: [{ title: 'From', width: wide * 0.27, bold: true }, { title: 'What moves', width: wide * 0.46, colour: INK.red }, { title: 'To', width: wide * 0.27, bold: true }],
    rows: map.edges.map((edge) => [names[edge.from], edge.label, names[edge.to]]) });
  paper.foot('System flow', data.revision, { skip: 0, margin: M });
  return paper.doc;
}
