import { jsPDF } from 'jspdf';
import { artOf, COLOURS, FIELD } from '../art';
import { loadFonts } from './fonts';

/** Paper is always white, so a PDF uses the light colours in both themes. */
export const INK = { ...COLOURS, text: '#36373e', soft: '#696b75', line: '#e2e2e5', wash: '#f5f5f6' };
const clean = (value) => String(value ?? '').replaceAll('→', '›').replace(/≤\s*/g, 'max. ').replace(/[^\u0020-\u017f–—‘’“”•…‹›−\n]/g, ' ');
/** The company that made the system: at the head of every page of every PDF. */
export const COMPANY = 'Infinity Bytes';
const HEAD = 36; // the strip of the company on an A4 page
const BASE = 0.76; // the baseline inside a line of text

/**
 * A thin layer over jsPDF: points from the top left, text that wraps and tells its height, and the drawings of the modules.
 * A layout draws on a whole sheet; `paper` sets that sheet a little smaller under the strip of the company, so no layout has
 * to know about the strip. With `cover`, page 1 fills the sheet and shows the company itself.
 */
export async function openPaper({ title, format = 'a4', orientation = 'portrait', cover = false, head = HEAD }) {
  const [regular, semibold] = await loadFonts();
  const doc = new jsPDF({ unit: 'pt', format, orientation, compress: true });
  doc.addFileToVFS('Geist-Regular.ttf', regular); doc.addFont('Geist-Regular.ttf', 'Geist', 'normal');
  doc.addFileToVFS('Geist-SemiBold.ttf', semibold); doc.addFont('Geist-SemiBold.ttf', 'Geist', 'bold');
  doc.setProperties({ title: `Northbridge University – ${title}`, subject: 'User manual of the campus management system', creator: 'Northbridge University' });
  const size = () => ({ w: doc.internal.pageSize.getWidth(), h: doc.internal.pageSize.getHeight() });
  const font = (points, bold) => { doc.setFont('Geist', bold ? 'bold' : 'normal'); doc.setFontSize(points); };

  const large = format === 'a3' ? 1.35 : 1; const strip = head * large; let whole = false;
  const isCover = () => cover && doc.getCurrentPageInfo().pageNumber === 1;
  /** From the sheet of the layout to the real page: `k` smaller, centred, below the strip. */
  const set = () => { if (whole || isCover()) return { k: 1, x: 0, y: 0 }; const { w, h } = size(); const k = (h - strip) / h; return { k, x: (w * (1 - k)) / 2, y: strip }; };

  const paper = {
    doc,
    get w() { return size().w; }, get h() { return size().h; }, get page() { return doc.getCurrentPageInfo().pageNumber; }, get pages() { return doc.getNumberOfPages(); },
    add(nextFormat = format, nextOrientation = orientation) { doc.addPage(nextFormat, nextOrientation); return paper.page; },
    /** Lines of a text at a width; the last allowed line ends with dots when there is more. */
    wrap(value, width, points = 10, { bold = false, most = Infinity } = {}) {
      font(points, bold); const all = doc.splitTextToSize(clean(value), width);
      if (all.length <= most) return all;
      const kept = all.slice(0, most); let last = kept.at(-1);
      while (last && doc.getTextWidth(`${last}…`) > width) last = last.slice(0, -1);
      kept[most - 1] = `${last.trimEnd()}…`; return kept;
    },
    width(value, points = 10, bold = false) { font(points, bold); return doc.getTextWidth(clean(value)); },
    /** Writes from `y` down and answers the y below the text. */
    text(value, x, y, { size: points = 10, bold = false, colour = INK.text, width, align = 'left', lead = 1.4, most } = {}) {
      const rows = Array.isArray(value) ? value : width ? paper.wrap(value, width, points, { bold, most }) : [clean(value)];
      const on = set(); font(points * on.k, bold); doc.setTextColor(colour);
      rows.forEach((row, n) => doc.text(row, on.x + x * on.k, on.y + (y + points * (BASE + (lead - 1) / 2) + n * points * lead) * on.k, { align }));
      return y + rows.length * points * lead;
    },
    rect(x, y, w, h, { fill, line, radius = 0, width = 0.75 } = {}) {
      const on = set(); const box = [on.x + x * on.k, on.y + y * on.k, w * on.k, h * on.k];
      if (fill) doc.setFillColor(fill); if (line) { doc.setDrawColor(line); doc.setLineWidth(width * on.k); }
      const style = fill && line ? 'FD' : fill ? 'F' : 'S';
      if (radius) doc.roundedRect(...box, radius * on.k, radius * on.k, style); else doc.rect(...box, style);
    },
    circle(x, y, r, fill) { const on = set(); doc.setFillColor(fill); doc.circle(on.x + x * on.k, on.y + y * on.k, r * on.k, 'F'); },
    path(points, { line = INK.steel, width = 1, dash } = {}) {
      const { k, ...on } = set(); doc.setDrawColor(line); doc.setLineWidth(width * k); doc.setLineCap('round'); doc.setLineJoin('round'); doc.setLineDashPattern((dash ?? []).map((part) => part * k), 0);
      doc.lines(points.slice(1).map(([x, y], n) => [x - points[n][0], y - points[n][1]]), on.x + points[0][0] * k, on.y + points[0][1] * k, [k, k], 'S'); doc.setLineDashPattern([], 0);
    },
    shape(points, fill) { const { k, ...on } = set(); doc.setFillColor(fill); doc.lines(points.slice(1).map(([x, y], n) => [x - points[n][0], y - points[n][1]]), on.x + points[0][0] * k, on.y + points[0][1] * k, [k, k], 'F', true); },
    arrow(points, { line = INK.steel, width = 1.1, head = 6, dash } = {}) {
      const [ax, ay] = points.at(-2); const [bx, by] = points.at(-1); const long = Math.hypot(bx - ax, by - ay) || 1; const ux = (bx - ax) / long; const uy = (by - ay) / long;
      paper.path([...points.slice(0, -1), [bx - ux * head * 0.8, by - uy * head * 0.8]], { line, width, dash });
      paper.shape([[bx, by], [bx - ux * head - uy * head * 0.5, by - uy * head + ux * head * 0.5], [bx - ux * head + uy * head * 0.5, by - uy * head - ux * head * 0.5]], line);
    },
    art(name, x, y, w) {
      const k = w / FIELD.w; const place = (points) => points.map(([px, py]) => [x + px * k, y + py * k]);
      for (const [kind, ...shape] of artOf(name)) {
        if (kind === 'r') { const [rx, ry, rw, rh, radius, colour] = shape; paper.rect(x + rx * k, y + ry * k, rw * k, rh * k, { fill: COLOURS[colour], radius: radius * k }); }
        else if (kind === 'c') { const [cx, cy, radius, colour] = shape; paper.circle(x + cx * k, y + cy * k, radius * k, COLOURS[colour]); }
        else if (kind === 'p') paper.shape(place(shape[0]), COLOURS[shape[1]]);
        else paper.path(place(shape[0]), { width: shape[1] * k, line: COLOURS[shape[2]] });
      }
    },
    image(bytes, x, y, w, h, alias) { const { k, ...on } = set(); doc.addImage(bytes, 'JPEG', on.x + x * k, on.y + y * k, w * k, h * k, alias, 'FAST'); },
    link(x, y, w, h, page) { const { k, ...on } = set(); doc.link(on.x + x * k, on.y + y * k, w * k, h * k, { pageNumber: page }); },
    mark(name, parent = null, page = paper.page) { return doc.outline.add(parent, clean(name), { pageNumber: page }); },
    /** Everything drawn by `work` is pale: the parts that a page is not about. */
    pale(work, opacity = 0.28) { doc.saveGraphicsState(); doc.setGState(new doc.GState({ opacity, 'stroke-opacity': opacity })); work(); doc.restoreGraphicsState(); },
    /** The N mark and the name of the university. */
    brand(x, y, colour = INK.ink) { paper.rect(x, y, 20, 20, { fill: INK.red, radius: 5 }); paper.text('N', x + 10, y + 3.6, { size: 10, bold: true, colour: INK.paper, align: 'center', lead: 1.2 }); paper.text('Northbridge University', x + 28, y + 3, { size: 10, bold: true, colour }); },
    /** The company on a cover: large, over a short bar. Answers the y below it. */
    company(x, y, { size: points = 28, colour = INK.red, bar = colour } = {}) {
      paper.text(COMPANY, x, y, { size: points, bold: true, colour, lead: 1.2 }); paper.rect(x, y + points * 1.32, points * 1.7, 3, { fill: bar, radius: 1.5 });
      return y + points * 1.32 + 3;
    },
    /** The strip at the head of a page: the company large on the left, the document on the right, and a line with its first part in crimson. */
    strip(name, margin) {
      const { k, x } = set(); const from = x + margin * k; const { w } = size(); const line = strip + 3 * large; const points = 18 * large; whole = true;
      paper.text(COMPANY, from, line - points * 1.22, { size: points, bold: true, colour: INK.red, lead: 1 });
      paper.text(name, w - from, line - 17 * large, { size: 9.5 * large, colour: INK.soft, align: 'right', lead: 1 });
      paper.rect(from, line, w - from * 2, 0.75, { fill: INK.line }); paper.rect(from, line - 0.75, paper.width(COMPANY, points, true), 2.25 * large, { fill: INK.red, radius: 1 }); whole = false;
    },
    /** The strip of every page but the cover, and the line at the foot of all but the skipped ones. Written last because it needs the number of pages. */
    foot(name, revision, { skip = 1, margin = 40 } = {}) {
      for (let page = 1; page <= paper.pages; page += 1) {
        doc.setPage(page); const { w, h } = size();
        if (!isCover()) paper.strip(name, margin);
        if (page <= skip) continue;
        paper.path([[margin, h - 30], [w - margin, h - 30]], { line: INK.line, width: 0.75 });
        paper.text(`Northbridge University   |   ${name}   |   Edition ${revision}`, margin, h - 24, { size: 7.5, colour: INK.soft });
        paper.text(`${page} / ${paper.pages}`, w - margin, h - 24, { size: 7.5, colour: INK.soft, align: 'right' });
      }
    },
  };
  return paper;
}

/** A table that continues on the next page with its headings. `columns`: [{ title, width, bold?, colour? }]. */
export function drawTable(paper, { x, y, columns, rows, bottom, onPage, size = 9, pad = 7, head = true }) {
  const total = columns.reduce((sum, column) => sum + column.width, 0);
  const heading = (top) => {
    if (!head) return top;
    paper.rect(x, top, total, 20, { fill: INK.ink, radius: 3 }); let at = x;
    for (const column of columns) { paper.text(column.title, at + pad, top + 4.5, { size: 7.8, bold: true, colour: INK.paper }); at += column.width; }
    return top + 20;
  };
  let top = heading(y);
  rows.forEach((row, n) => {
    const cells = row.map((cell, i) => paper.wrap(cell ?? '', columns[i].width - pad * 2, size, { bold: columns[i].bold }));
    const height = Math.max(...cells.map((lines) => lines.length)) * size * 1.4 + pad * 1.5;
    if (top + height > bottom) { top = heading(onPage()); }
    if (n % 2) paper.rect(x, top, total, height, { fill: INK.wash });
    let at = x;
    cells.forEach((lines, i) => {
      paper.text(lines, at + pad, top + pad * 0.75, { size, bold: columns[i].bold, colour: columns[i].colour ?? INK.text });
      at += columns[i].width;
    });
    top += height;
  });
  return top;
}

/** Lets the browser draw between two long pieces of work, and reports how far it is (0 to 1). */
export const breathe = (report, part) => new Promise((resolve) => { report?.(Math.min(1, part)); setTimeout(resolve, 0); });
