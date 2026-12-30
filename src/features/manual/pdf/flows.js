import { flowOf } from '../guide';
import { breathe, INK, openPaper } from './paper';

const M = 40; const TOP = 176; const PAD = 11;
const COLUMNS = [{ x: 0, w: 172, title: 'Prepare' }, { x: 204, w: 184, title: 'Take action' }, { x: 420, w: 172, title: 'Review' }, { x: 624, w: 138, title: 'Continue' }];

/** One sheet: the way of one function from left to right. */
function sheet(paper, data, feature, pageOf) {
  const flow = flowOf(data, feature); const byId = data.byId; const wide = paper.w - M * 2;
  paper.art(feature.group, M, 30, 78); paper.text(feature.group, M + 92, 32, { size: 9.5, bold: true, colour: INK.red });
  paper.text(feature.name, M + 92, 45, { size: 21, bold: true, colour: INK.ink, lead: 1.2 }); paper.text(feature.description, M + 92, 74, { size: 10, colour: INK.soft, width: wide - 92, most: 2 });
  COLUMNS.forEach((column, n) => {
    const x = M + column.x; paper.circle(x + 9, 139, 9, n === 1 ? INK.red : INK.ink); paper.text(String(n + 1), x + 9, 132.6, { size: 9, bold: true, colour: INK.paper, align: 'center' });
    paper.text(column.title, x + 25, 131, { size: 11, bold: true, colour: INK.ink }); paper.path([[x, 157], [x + column.w, 157]], { line: n === 1 ? INK.red : INK.line, width: 1.2 });
  });
  const card = (n, y, title, note, { fill = INK.paper, line = INK.line, colour = INK.ink, form } = {}) => {
    const { w } = COLUMNS[n]; const x = M + COLUMNS[n].x; const head = paper.wrap(title, w - PAD * 2, 10.5, { bold: true }); const body = note ? paper.wrap(note, w - PAD * 2, 9) : [];
    const h = head.length * 14.7 + body.length * 12.6 + PAD * 2 + (body.length ? 2 : 0);
    paper.rect(x, y, w, h, { fill, line, radius: 6, width: 1 });
    const under = paper.text(head, x + PAD, y + PAD, { size: 10.5, bold: true, colour }); if (body.length) paper.text(body, x + PAD, under + 2, { size: 9, colour: colour === INK.ink ? INK.soft : colour });
    if (form && pageOf?.[form] && form !== feature.id) paper.link(x, y, w, h, pageOf[form]);
    return { x, y, w, h, left: [x, y + h / 2], right: [x + w, y + h / 2] };
  };
  const column = (n, items, gap = 12) => { let y = TOP; return items.map((item) => { const box = card(n, y, item.title, item.note, item.style ? { ...item.style, form: item.form } : { form: item.form }); y += box.h + (item.gap ?? gap); return box; }); };
  const needs = column(0, flow.needs.map((item) => ({ ...item, style: { fill: INK.wash } })));
  const work = column(1, flow.work.map((item) => ({ ...item, gap: 34, style: { fill: INK.red, line: INK.red, colour: INK.paper } })));
  const [check] = column(2, [{ ...flow.check, style: { line: INK.gold } }]);
  const next = column(3, flow.next.map((item) => ({ title: item.title, note: byId[item.id].group, form: item.id })), 8);
  // Several boxes meet in one line, and one line opens to several boxes.
  const meet = (from, to) => { const lane = to[0] - 16; from.forEach(([x, y]) => paper.path([[x, y], [lane, y], [lane, to[1]]], { line: INK.steel, width: 1.1 })); paper.arrow([[lane, to[1]], to]); };
  const open = (from, to) => { const lane = from[0] + 16; if (!to.length) return; paper.path([from, [lane, from[1]]], { line: INK.steel, width: 1.1 }); to.forEach((end) => paper.arrow([[lane, from[1]], [lane, end[1]], end])); };
  meet(needs.map((box) => box.right), work[0].left);
  const middle = work[0].x + work[0].w / 2; paper.arrow([[middle, work[0].y + work[0].h], [middle, work[1].y]]);
  paper.text(flow.arrows[0], middle + 8, work[0].y + work[0].h + 10, { size: 8.5, colour: INK.soft });
  const lane = check.x - 16; paper.arrow([work[1].right, [lane, work[1].right[1]], [lane, check.left[1]], check.left]);
  open(check.right, next.map((box) => box.left));
  // The way back when something has to change.
  const bottom = Math.max(...[...needs, ...work, check, ...next].map((box) => box.y + box.h)) + 16; const from = check.x + check.w / 2;
  paper.arrow([[from, check.y + check.h], [from, bottom], [middle, bottom], [middle, work[1].y + work[1].h]], { line: INK.gold, dash: [4, 3] });
  paper.text(flow.arrows[1], check.x + 4, check.y - 15, { size: 8.5, colour: INK.soft });
  paper.text('To change something', M, paper.h - 92, { size: 9, bold: true, colour: INK.ink }); paper.text(flow.back, M + 100, paper.h - 92, { size: 9, colour: INK.text, width: wide - 100, most: 1 });
  // Buttons of the screen, at the foot.
  let x = M; const y = paper.h - 71;
  paper.text('On this screen', x, y + 4, { size: 9, bold: true, colour: INK.ink }); x += 100;
  for (const action of feature.actions?.length ? feature.actions : ['View and search']) { const w = paper.width(action, 9) + 18; paper.rect(x, y, w, 20, { line: INK.steel, radius: 5 }); paper.text(action, x + 9, y + 3.8, { size: 9, colour: INK.ink }); x += w + 8; }
}

/** Modules flows: A4 landscape, one sheet for each function. With more than one sheet, the first page is a linked list. */
export default async function flowsPdf(data, { features = data.features } = {}, report) {
  const all = { ...data, byId: Object.fromEntries(data.features.map((item) => [item.id, item])) };
  const paper = await openPaper({ title: 'Modules flows', orientation: 'landscape' }); const list = features.length > 1; const first = list ? 2 : 1;
  const pageOf = Object.fromEntries(features.map((item, n) => [item.id, first + n])); const modules = data.modules.filter((name) => features.some((item) => item.group === name));
  if (list) {
    paper.brand(M, 28); paper.text('Modules flows', M, 58, { size: 24, bold: true, colour: INK.ink, lead: 1.2 }); paper.text('Prepare, take action, review, continue: one sheet for each function.', M + 176, 69, { size: 10, colour: INK.soft });
    const step = (paper.w - M * 2) / 4; const lines = modules.flatMap((name) => [{ name }, ...features.filter((item) => item.group === name).map((item) => ({ item })), {}]);
    let x = M; let y = 108;
    lines.forEach((line) => {
      if (y > paper.h - 56 || (line.name && y > paper.h - 84)) { x += step; y = 108; }
      if (!line.name && !line.item) { if (y > 108) y += 6; return; }
      if (line.name) { paper.text(line.name, x, y, { size: 10, bold: true, colour: INK.red }); y += 15; return; }
      paper.text(line.item.name, x, y, { size: 8.8, colour: INK.text }); paper.text(String(pageOf[line.item.id]), x + step - 22, y, { size: 8.8, colour: INK.soft, align: 'right' });
      paper.link(x, y, step - 22, 12, pageOf[line.item.id]); y += 12.6;
    });
    features.forEach(() => paper.add());
  }
  let group; let chapter;
  for (const [n, feature] of features.entries()) {
    paper.doc.setPage(first + n);
    if (feature.group !== group) { group = feature.group; chapter = paper.mark(group, null, first + n); }
    paper.mark(feature.name, chapter, first + n); sheet(paper, all, feature, pageOf);
    if (n % 6 === 5) await breathe(report, n / features.length);
  }
  paper.foot('Modules flows', data.revision, { skip: list ? 1 : 0, margin: M });
  return paper.doc;
}
