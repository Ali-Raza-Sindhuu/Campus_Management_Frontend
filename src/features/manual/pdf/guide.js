import { controlsOf, flowOf, GUIDE_LINES, PARTS, plain, rulesOf } from '../guide';
import { breathe, drawTable, INK, openPaper } from './paper';

const M = 40; const PER = GUIDE_LINES;

/** The screens arrive as WebP; a PDF needs JPEG. Six at a time. */
async function pictures(features, urlOf, report) {
  const found = new Map(); const queue = features.filter((item) => item.picture); let done = 0;
  const work = async () => {
    for (let item = queue.shift(); item; item = queue.shift()) {
      const response = await fetch(urlOf(item.id), { credentials: 'include' });
      if (!response.ok) throw new Error(`The picture of “${item.name}” could not be loaded.`);
      const bitmap = await createImageBitmap(await response.blob()); const canvas = Object.assign(document.createElement('canvas'), { width: bitmap.width, height: bitmap.height });
      const brush = canvas.getContext('2d'); brush.fillStyle = INK.paper; brush.fillRect(0, 0, bitmap.width, bitmap.height); brush.drawImage(bitmap, 0, 0); bitmap.close();
      const blob = await new Promise((resolve) => { canvas.toBlob(resolve, 'image/jpeg', 0.86); });
      found.set(item.id, { bytes: new Uint8Array(await blob.arrayBuffer()), w: canvas.width, h: canvas.height }); done += 1; report?.(done / features.length);
    }
  };
  await Promise.all(Array.from({ length: 6 }, work)); return found;
}

function cover(paper, data, features, modules, total) {
  const half = paper.w * 0.56;
  paper.rect(half, 0, paper.w - half, paper.h, { fill: INK.ink }); paper.company(M, 40, { size: 34 }); paper.brand(M, 108);
  paper.text('Illustrated user manual', M, 190, { size: 11, bold: true, colour: INK.red }); paper.text('System features', M, 210, { size: 38, bold: true, colour: INK.ink, lead: 1.15 }); paper.text('details', M, 254, { size: 38, bold: true, colour: INK.ink, lead: 1.15 });
  paper.text('Every screen of the campus management system: what it shows, its controls, its workflow and a worked example.', M, 312, { size: 12, colour: INK.soft, width: half - M * 2 - 20 });
  paper.path([[M, 452], [half - M, 452]], { line: INK.line });
  [['Edition', data.revision], ['Modules', modules.length], ['Functions', features.length], ['Pages', total]].forEach(([name, value], n) => { const x = M + n * 100; paper.text(name, x, 466, { size: 9, colour: INK.soft }); paper.text(String(value), x, 480, { size: 13, bold: true, colour: INK.ink }); });
  const shown = modules.slice(0, 15); const room = paper.w - half; const w = 100; const h = 88; const gap = 10; const x0 = half + (room - 3 * w - 2 * gap) / 2; const y0 = (paper.h - 5 * h - 4 * gap) / 2;
  shown.forEach((name, n) => { const x = x0 + (n % 3) * (w + gap); const y = y0 + Math.floor(n / 3) * (h + gap); paper.rect(x, y, w, h, { fill: INK.paper, radius: 7 }); paper.art(name, x + 14, y + 8, 72); paper.text(name, x + w / 2, y + 66, { size: 8.2, bold: true, colour: INK.ink, align: 'center' }); });
}

/** The head of a page of the guide: module, name and the way to the other three parts. */
function head(paper, feature, part, first) {
  paper.art(feature.group, M, 24, 60); paper.text(feature.group, M + 74, 25, { size: 9.5, bold: true, colour: INK.red }); paper.text(feature.name, M + 74, 37, { size: 20, bold: true, colour: INK.ink, lead: 1.2 });
  let x = paper.w - M;
  [...PARTS.map((item, n) => ({ title: item.title, page: first + n, on: n === part })), { title: 'Contents', page: 2 }].reverse().forEach((tab) => {
    const w = paper.width(tab.title, 9, true) + 20; x -= w;
    if (tab.on) paper.rect(x, 34, w, 22, { fill: INK.red, radius: 5 });
    paper.text(tab.title, x + w / 2, 38.6, { size: 9, bold: true, colour: tab.on ? INK.paper : INK.soft, align: 'center' }); paper.link(x, 34, w, 22, tab.page);
  });
  paper.path([[M, 74], [paper.w - M, 74]], { line: INK.line });
}

function screenPage(paper, feature, picture) {
  const wide = paper.w - M * 2; const y = paper.text(feature.description, M, 84, { size: 11, width: wide, colour: INK.text }) + 8; const room = paper.h - 48 - y;
  if (picture) {
    const k = Math.min(wide / picture.w, room / picture.h); const w = picture.w * k; const h = picture.h * k; const x = (paper.w - w) / 2;
    paper.image(picture.bytes, x, y, w, h, feature.id); paper.rect(x, y, w, h, { line: INK.steel, width: 0.75 }); return;
  }
  const { columns, rows } = feature.sample; const each = wide / columns.length;
  drawTable(paper, { x: M, y, bottom: paper.h - 48, onPage: () => y, columns: columns.map((title) => ({ title, width: each })), rows });
}

function controlsPage(paper, feature, form) {
  const wide = paper.w - M * 2; const rows = controlsOf(form); const helps = rows.some((row) => row.help); const sections = form.sections.length > 1;
  paper.text('What you fill in or read', M, 88, { size: 13, bold: true, colour: INK.ink });
  const shares = [sections ? 0.17 : 0, 0.24, 0.13, helps ? 0.2 : 0.46, helps ? 0.26 : 0]; const total = shares.reduce((a, b) => a + b, 0);
  const columns = [['Part', 0], ['Field', 1], ['What to do', 2], ['Example', 3], ['Meaning', 4]].filter(([, n]) => shares[n]).map(([title, n]) => ({ title, n, width: (wide * shares[n]) / total, bold: n === 1, colour: n === 1 ? INK.ink : INK.text }));
  const size = rows.length > 13 ? 8.2 : 9.2; const pad = rows.length > 13 ? 5 : rows.length > 9 ? 6 : 8;
  let part;
  const y = drawTable(paper, { x: M, y: 112, bottom: paper.h - 34, onPage: () => 112, size, pad, columns, rows: rows.map((row) => { const cells = [row.section === part ? '' : row.section, row.required ? `${row.name} (required)` : row.name, row.kind, row.value || '–', row.help]; part = row.section; return columns.map(({ n }) => cells[n]); }) });
  let x = M; const top = Math.min(y + 14, paper.h - 60); const actions = feature.actions?.length ? feature.actions : [];
  if (!actions.length) return;
  paper.text('Buttons', x, top + 3, { size: 10, bold: true, colour: INK.ink }); x += 58;
  actions.forEach((action, n) => { const w = paper.width(action, 9, true) + 22; const main = n === actions.length - 1; paper.rect(x, top, w, 21, { fill: main ? INK.red : INK.paper, line: main ? INK.red : INK.steel, radius: 5 }); paper.text(action, x + w / 2, top + 4.2, { size: 9, bold: true, colour: main ? INK.paper : INK.ink, align: 'center' }); x += w + 8; });
}

function workflowPage(paper, feature, form, flow, pageOf) {
  const left = 252; const x = M + left + 34; const wide = paper.w - M - x;
  paper.text('Before you start', M, 88, { size: 13, bold: true, colour: INK.ink }); paper.text('What to do', x, 88, { size: 13, bold: true, colour: INK.ink });
  let y = 116;
  for (const item of flow.needs) {
    const rows = paper.wrap(item.note, left - 28, 9.5); const h = 34 + rows.length * 13.3; paper.rect(M, y, left, h, { fill: INK.wash, radius: 6 });
    paper.text(item.title, M + 14, y + 10, { size: 10.5, bold: true, colour: INK.red }); paper.text(rows, M + 14, y + 25, { size: 9.5 }); if (pageOf[item.form]) paper.link(M, y, left, h, pageOf[item.form]); y += h + 8;
  }
  const size = form.instructions.length > 5 ? 10.5 : 11.5; let at = 116;
  form.instructions.forEach((step, n) => {
    const rows = paper.wrap(step, wide - 38, size); const h = Math.max(rows.length * size * 1.4, 22) + 18;
    if (n < form.instructions.length - 1) paper.path([[x + 12, at + 26], [x + 12, at + h - 2]], { line: INK.line, width: 1.4 });
    paper.circle(x + 12, at + 12, 12, INK.red); paper.text(String(n + 1), x + 12, at + 4.6, { size: 10.5, bold: true, colour: INK.paper, align: 'center' }); paper.text(rows, x + 38, at + 4, { size, colour: INK.text }); at += h;
  });
  if (!flow.next.length) return;
  const top = paper.h - 96; paper.path([[M, top], [paper.w - M, top]], { line: INK.line }); paper.text('Goes on in', M, top + 10, { size: 9.5, bold: true, colour: INK.soft }); let px = M;
  for (const item of flow.next) { const words = `${item.title}  ›  ${pageOf[item.id] ?? item.group}`; const w = paper.width(words, 10, true) + 26; if (px + w > paper.w - M) break; paper.text(words, px, top + 28, { size: 10, bold: true, colour: INK.red }); if (pageOf[item.id]) paper.link(px, top + 26, w, 18, pageOf[item.id]); px += w; }
}

function practicePage(paper, feature, form, flow) {
  const wide = paper.w - M * 2; const filled = form.sections.flatMap((section) => section.fields).filter((item) => item.value).slice(0, 8); const half = Math.ceil(filled.length / 2);
  paper.text('A worked example', M, 88, { size: 13, bold: true, colour: INK.ink }); const rows = [];
  for (let n = 0; n < half; n += 1) rows.push([filled[n], filled[n + half]]);
  const cell = wide / 2; const boxTop = 112; const line = 25; paper.rect(M, boxTop, wide, rows.length * line + 14, { fill: INK.wash, radius: 6 });
  rows.forEach((pair, n) => pair.forEach((item, side) => { if (!item) return; const x = M + side * cell + 14; const y = boxTop + 11 + n * line; paper.text(plain(item.label), x, y, { size: 9.5, colour: INK.soft, width: 162, most: 1 }); paper.text(item.value, x + 168, y, { size: 9.5, bold: true, colour: INK.ink, width: cell - 196, most: 1 }); }));
  let y = boxTop + rows.length * line + 30; const action = feature.actions?.at(-1);
  paper.text(action ? `Click ${action}. The list then shows` : 'The list shows', M, y, { size: 10.5, bold: true, colour: INK.ink }); y += 20;
  const columns = form.data.columns; const longest = columns.map((title, n) => Math.min(30, Math.max(String(title).length, ...form.data.rows.map((row) => String(row[n]).length), 6))); const sum = longest.reduce((a, b) => a + b, 0);
  y = drawTable(paper, { x: M, y, bottom: paper.h, onPage: () => 0, size: columns.length > 6 ? 8 : 9, pad: 6, columns: columns.map((title, n) => ({ title, width: (wide * longest[n]) / sum })), rows: form.data.rows.slice(0, 2) }) + 18;
  const half2 = wide * 0.62; paper.text('Rules to remember', M, y, { size: 12, bold: true, colour: INK.ink }); paper.text('To change something', M + half2 + 30, y, { size: 12, bold: true, colour: INK.ink });
  paper.text(flow.back, M + half2 + 30, y + 22, { size: 10, width: wide - half2 - 30 }); let at = y + 22;
  for (const rule of rulesOf(form)) { const lines = paper.wrap(rule, half2 - 16, 10); if (at + lines.length * 14 > paper.h - 36) break; paper.circle(M + 3, at + 7, 2.2, INK.red); at = paper.text(lines, M + 14, at, { size: 10 }) + 4; }
}

/** System features details: the illustrated guide, A4 landscape. Four pages for every function, linked with each other. */
export default async function guidePdf(data, { features = data.features, urlOf }, report) {
  const modules = data.modules.filter((name) => features.some((item) => item.group === name)); const lists = Math.ceil(features.length / PER); const first = 2 + lists;
  const pageOf = Object.fromEntries(features.map((item, n) => [item.id, first + n * 4])); const all = { ...data, byId: Object.fromEntries(data.features.map((item) => [item.id, item])) };
  const shots = await pictures(features, urlOf, (part) => report?.(part * 0.7));
  const paper = await openPaper({ title: 'System features details', orientation: 'landscape', cover: true }); cover(paper, data, features, modules, first - 1 + features.length * 4); const wide = paper.w - M * 2;
  for (let n = 0; n < lists; n += 1) {
    paper.add(); if (!n) paper.mark('Contents'); paper.text('Contents', M, 32, { size: 20, bold: true, colour: INK.ink, lead: 1.2 }); paper.text(`${n + 1} of ${lists}`, paper.w - M, 40, { size: 9.5, colour: INK.soft, align: 'right' });
    const from = 64; const step = 19.6; const cols = [0, wide * 0.36, ...[0.64, 0.75, 0.87, 0.98].map((share) => wide * share)];
    paper.rect(M, from, wide, 21, { fill: INK.ink, radius: 4 }); ['Function', 'Module', ...PARTS.map((part) => part.title)].forEach((title, i) => paper.text(title, M + cols[i] + (i < 2 ? 10 : 0), from + 4.8, { size: 8.5, bold: true, colour: INK.paper, align: i < 2 ? 'left' : 'right' }));
    features.slice(n * PER, (n + 1) * PER).forEach((item, i) => {
      const y = from + 22 + i * step; if (i % 2) paper.rect(M, y, wide, step, { fill: INK.wash });
      paper.text(item.name, M + 10, y + 3.4, { size: 9.5, bold: true, colour: INK.ink }); paper.text(item.group, M + cols[1] + 10, y + 3.4, { size: 9.5, colour: INK.soft }); paper.link(M, y, cols[2] - 60, step, pageOf[item.id]);
      PARTS.forEach((_, part) => { const page = pageOf[item.id] + part; paper.text(String(page), M + cols[part + 2], y + 3.4, { size: 9.5, bold: true, colour: INK.red, align: 'right' }); paper.link(M + cols[part + 2] - 40, y, 48, step, page); });
    });
  }
  let group; let chapter;
  for (const [n, feature] of features.entries()) {
    const form = data.forms[feature.id]; const flow = flowOf(all, feature); const page = pageOf[feature.id];
    if (feature.group !== group) { group = feature.group; chapter = paper.mark(group, null, page); }
    [() => screenPage(paper, feature, shots.get(feature.id)), () => controlsPage(paper, feature, form), () => workflowPage(paper, feature, form, flow, pageOf), () => practicePage(paper, feature, form, flow)].forEach((draw, part) => { paper.add(); if (!part) paper.mark(feature.name, chapter); head(paper, feature, part, page); draw(); });
    if (n % 4 === 3) await breathe(report, 0.7 + (0.3 * n) / features.length);
  }
  paper.foot('System features details', data.revision, { margin: M });
  return paper.doc;
}
