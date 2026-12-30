import { BOX, drawModule } from '../erd';
import { breathe, INK, openPaper } from './paper';

const M = 44; const MARK = { primary: 'PK', link: 'FK', unique: 'UQ' };

/** Which module points at which: a square with the number of links. */
function matrix(paper, data, groups, pageOf) {
  const home = new Map(data.tables.map((table) => [table.id, table.group])); const count = new Map();
  for (const link of data.links) { const key = `${home.get(link.from)}|${home.get(link.to)}`; count.set(key, (count.get(key) ?? 0) + 1); }
  const x0 = M + 190; const y0 = 232; const cell = Math.min(66, (paper.w - M - x0) / groups.length); const row = 38;
  groups.forEach((name, n) => { paper.art(name, x0 + n * cell + 7, y0 - 78, cell - 14); paper.text(paper.wrap(name, cell - 4, 7.6, { bold: true }), x0 + (n + 0.5) * cell, y0 - 38, { size: 7.6, bold: true, colour: INK.ink, align: 'center', lead: 1.2 }); });
  groups.forEach((from, r) => {
    const y = y0 + r * row; if (r % 2 === 0) paper.rect(M, y, x0 - M + cell * groups.length, row, { fill: INK.wash });
    paper.text(from, M + 10, y + 7, { size: 11, bold: true, colour: INK.ink }); paper.text(`${data.tables.filter((table) => table.group === from).length} tables, page ${pageOf[from]}`, M + 10, y + 21, { size: 7.8, colour: INK.soft }); paper.link(M, y, x0 - M, row, pageOf[from]);
    groups.forEach((to, c) => { const links = count.get(`${from}|${to}`); if (!links) return; const x = x0 + (c + 0.5) * cell; const own = from === to; paper.rect(x - 14, y + 7, 28, 24, { fill: own ? INK.ink : INK.red, radius: 5 }); paper.text(String(links), x, y + 11, { size: 11, bold: true, colour: INK.paper, align: 'center' }); });
  });
}

function diagram(paper, name, tables, links) {
  // Only the key columns: the lists behind the drawing carry the rest.
  const keys = tables.map((table) => ({ ...table, columns: table.columns.filter((column) => column.key === 'primary' || column.key === 'link') })); const room = { w: paper.w - M * 2, h: paper.h - 150 };
  // Of several arrangements, the one that is printed largest.
  const scale = (drawing) => Math.min(1.1, room.w / drawing.width, room.h / drawing.height); const drawing = [1, 1.6, 2.4, 3.4].map((shape) => drawModule(keys, links, shape)).reduce((a, b) => (scale(b) > scale(a) ? b : a)); const k = scale(drawing); const x0 = M + (room.w - drawing.width * k) / 2; const y0 = 104 + (room.h - drawing.height * k) / 2;
  for (const line of drawing.lines) {
    const points = line.points.map(([x, y]) => [x0 + x * k, y0 + y * k]); const [bx, by] = points.at(-1); const [ax, ay] = points[0]; const look = { line: INK.steel, width: 1.2 * k };
    paper.path(points, { ...look, dash: line.soft ? [5 * k, 4 * k] : undefined }); paper.path([[ax + 7 * k, ay - 5 * k], [ax + 7 * k, ay + 5 * k]], look);
    paper.path(line.one ? [[bx - 7 * k, by - 5 * k], [bx - 7 * k, by + 5 * k]] : [[bx, by - 6 * k], [bx - 10 * k, by], [bx, by + 6 * k]], look);
  }
  for (const box of drawing.boxes) {
    const x = x0 + box.x * k; const y = y0 + box.y * k; const w = BOX.w * k; const h = box.h * k;
    paper.rect(x, y, w, h, { fill: INK.paper, line: INK.steel, radius: 4 * k, width: 0.9 * k }); paper.rect(x, y, w, BOX.head * k, { fill: INK.ink, radius: 4 * k }); paper.rect(x, y + (BOX.head - 5) * k, w, 5 * k, { fill: INK.ink });
    paper.text(box.id, x + 10 * k, y + 6 * k, { size: 12.5 * k * Math.min(1, ((BOX.w - 20) * k) / paper.width(box.id, 12.5 * k, true)), bold: true, colour: INK.paper });
    box.rows.forEach((row, n) => {
      const top = y + (BOX.head + n * BOX.row + 2.5) * k; paper.text(MARK[row.key], x + 8 * k, top + 1.5 * k, { size: 8 * k, bold: true, colour: row.key === 'link' ? INK.red : INK.soft });
      paper.text(row.column, x + 28 * k, top, { size: 10 * k, colour: INK.text }); if (row.away && paper.width(row.column, 10 * k) + paper.width(row.to, 9 * k) < (BOX.w - 44) * k) paper.text(row.to, x + w - 8 * k, top + 0.6 * k, { size: 9 * k, colour: INK.red, align: 'right' });
    });
  }
}

/** The dictionary: every table with all its columns, in four columns of an A3 page. */
function dictionary(paper, name, tables, links) {
  const wide = (paper.w - M * 2 - 54) / 4; const top = 92; const bottom = paper.h - 46; const open = () => { paper.add(); paper.text(name, M, 34, { size: 20, bold: true, colour: INK.ink, lead: 1.2 }); paper.text('All tables and columns', paper.w - M, 44, { size: 10, colour: INK.soft, align: 'right' }); };
  open(); let column = 0; let y = top; const next = () => { column += 1; y = top; if (column > 3) { open(); column = 0; } };
  for (const table of tables) {
    const words = paper.wrap(table.text, wide - 20, 8.6); const intro = 24 + words.length * 12 + 8; const row = 14;
    if (y > top && y + intro + (table.columns.length * row + intro > bottom - top ? 6 : table.columns.length) * row > bottom) next();
    let start = y; const x = () => M + column * (wide + 18);
    paper.rect(x(), y, wide, 21, { fill: INK.ink, radius: 4 }); paper.text(table.id, x() + 9, y + 3.6, { size: 9.6, bold: true, colour: INK.paper }); paper.text(words, x() + 9, y + 25, { size: 8.6, colour: INK.soft }); y += intro;
    const frame = () => paper.rect(x(), start, wide, y - start + 3, { line: INK.line, radius: 4 });
    for (const [n, item] of table.columns.entries()) {
      if (y + row > bottom) { frame(); next(); start = y; y += 4; }
      const link = links.find((entry) => entry.from === table.id && entry.column === item.name); if (n % 2) paper.rect(x() + 1, y, wide - 2, row, { fill: INK.wash });
      if (item.key) paper.text(MARK[item.key], x() + 9, y + 2, { size: 7, bold: true, colour: item.key === 'link' ? INK.red : INK.soft });
      paper.text(item.name, x() + 28, y + 1.4, { size: 8.2, colour: INK.ink }); const left = wide - 44 - paper.width(item.name, 8.2);
      paper.text(link ? `› ${link.to}` : item.type, x() + wide - 8, y + 1.7, { size: 7.6, colour: link ? INK.red : INK.soft, align: 'right', width: Math.max(24, left), most: 1 }); y += row;
    }
    frame(); y += 16;
  }
}

/** Database flow: an atlas in A3 landscape. Who is joined to whom, then for each module its diagram and its dictionary. */
export default async function databasePdf(data, { group } = {}, report) {
  const groups = data.groups.filter((name) => (!group || name === group) && data.tables.some((table) => table.group === name));
  const paper = await openPaper({ title: 'Database flow', format: 'a3', orientation: 'landscape' }); const pageOf = {}; const cover = groups.length > 1;
  for (const [n, name] of groups.entries()) {
    const tables = data.tables.filter((table) => table.group === name); if (cover || n) paper.add(); pageOf[name] = paper.page; const chapter = paper.mark(name);
    paper.art(name, M, 26, 84); paper.text(name, M + 100, 32, { size: 26, bold: true, colour: INK.ink, lead: 1.2 }); paper.text(`${tables.length} ${tables.length === 1 ? 'table' : 'tables'}. A bar means one, a fork means many, a dashed line is kept by the program. Names in red are tables of another module.`, M + 100, 64, { size: 10.5, colour: INK.soft });
    diagram(paper, name, tables, data.links); const after = paper.pages + 1; dictionary(paper, name, tables, data.links); paper.mark('Tables and columns', chapter, after);
    await breathe(report, (n + 1) / groups.length);
  }
  if (cover) {
    paper.doc.setPage(1); paper.brand(M, 34); paper.text('Database flow', M, 64, { size: 32, bold: true, colour: INK.ink, lead: 1.2 });
    paper.text(`${data.tables.length} tables, ${data.links.length} links, ${groups.length} modules. Read a line from the left: how many links its tables have to the module above.`, M + 236, 80, { size: 11, colour: INK.soft }); matrix(paper, data, data.groups.filter((name) => pageOf[name]), pageOf);
  }
  paper.foot('Database flow', data.revision, { skip: 0, margin: M });
  return paper.doc;
}
