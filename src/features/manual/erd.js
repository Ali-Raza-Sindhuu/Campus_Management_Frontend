/**
 * A-985: draws the tables of one module by itself. Parents stand left of the tables that point at them, each linked
 * group is laid out on its own, and the groups are packed into the shape of the screen.
 */
export const BOX = { w: 216, head: 30, row: 19, foot: 8 }; const GUTTER = 76; const AIR = 22;

const heightOf = (rows) => BOX.head + rows * BOX.row + BOX.foot;

function groupsOf(ids, links) {
  const home = new Map(ids.map((id) => [id, id]));
  const find = (id) => { let at = id; while (home.get(at) !== at) at = home.get(at); return at; };
  for (const link of links) home.set(find(link.from), find(link.to));
  const groups = new Map();
  for (const id of ids) { const key = find(id); groups.set(key, [...(groups.get(key) ?? []), id]); }
  return [...groups.values()].sort((a, b) => b.length - a.length);
}

/** Level of each table: one more than its deepest parent. A ring of links is opened where it closes. */
function levelsOf(ids, links) {
  const level = new Map(); const open = new Set();
  const visit = (id) => {
    if (level.has(id)) return level.get(id);
    open.add(id);
    const up = links.filter((link) => link.from === id && link.to !== id && !open.has(link.to)).map((link) => visit(link.to) + 1);
    open.delete(id); level.set(id, Math.max(0, ...up));
    return level.get(id);
  };
  ids.forEach(visit);
  // A parent moves next to its first child, so lines stay short.
  for (const id of ids) {
    const kids = links.filter((link) => link.to === id && link.from !== id).map((link) => level.get(link.from)).filter((value) => value > level.get(id));
    if (kids.length && !links.some((link) => link.from === id && link.to !== id)) level.set(id, Math.min(...kids) - 1);
  }
  return level;
}

function arrange(ids, links, sizes) {
  const level = levelsOf(ids, links); const last = Math.max(...level.values());
  const columns = Array.from({ length: last + 1 }, () => []);
  const cells = new Map(); const chains = [];
  const cell = (key, at, h) => { const item = { key, at, h, near: [], y: 0 }; cells.set(key, item); columns[at].push(item); return item; };
  for (const id of ids) cell(id, level.get(id), sizes.get(id));
  for (const link of links) {
    if (link.from === link.to || level.get(link.to) >= level.get(link.from)) continue;
    let before = cells.get(link.to); const chain = [before];
    for (let at = level.get(link.to) + 1; at < level.get(link.from); at += 1) { const gap = cell(`${link.from}.${link.column}/${at}`, at, 4); chain.push(gap); before.near.push(gap); gap.near.push(before); before = gap; }
    const end = cells.get(link.from); before.near.push(end); end.near.push(before); chain.push(end); chains.push({ link, chain });
  }
  const stack = (column) => { let y = 0; for (const item of column) { item.y = y; y += item.h + AIR; } };
  const middle = (item) => item.y + item.h / 2;
  const wish = (item) => (item.near.length ? item.near.reduce((sum, other) => sum + middle(other), 0) / item.near.length : middle(item));
  columns.forEach(stack);
  for (let turn = 0; turn < 14; turn += 1) {
    const order = turn % 2 ? [...columns].reverse() : columns;
    for (const column of order) { const wishes = new Map(column.map((item) => [item, wish(item)])); column.sort((a, b) => wishes.get(a) - wishes.get(b)); stack(column); }
  }
  // Pull every table towards its neighbours without touching the next one.
  for (let turn = 0; turn < 40; turn += 1) {
    for (const column of columns) {
      column.forEach((item) => { item.y = wish(item) - item.h / 2; });
      for (let n = 1; n < column.length; n += 1) column[n].y = Math.max(column[n].y, column[n - 1].y + column[n - 1].h + AIR);
      const over = column.reduce((sum, item) => sum + (item.y - (wish(item) - item.h / 2)), 0) / (column.length || 1);
      column.forEach((item) => { item.y -= over; });
    }
  }
  const top = Math.min(...[...cells.values()].map((item) => item.y));
  for (const item of cells.values()) item.y -= top;
  return { cells, chains, level, w: (last + 1) * BOX.w + last * GUTTER, h: Math.max(...[...cells.values()].map((item) => item.y + item.h)) };
}

/**
 * tables: [{ id, columns: [{ name, key }] }], links: [{ from, column, to, one }] of the whole database.
 * Answers boxes with their key rows, lines between tables of the module, and the size.
 */
export function drawModule(tables, links, shape = 2.2) {
  tables = Array.isArray(tables) ? tables : [];
  links = Array.isArray(links) ? links : [];
  const inside = new Set(tables.map((table) => table.id));
  const outgoing = (id) => links.filter((link) => link.from === id);
  const boxes = new Map(tables.map((table) => {
    // Keep every information_schema column in the card. Links are an annotation on a column,
    // not the condition for whether the column is rendered.
    const rows = (Array.isArray(table.columns) ? table.columns : []).map((column) => {
      const link = outgoing(table.id).find((item) => item.column === column.name);
      return { ...column, ...(link ?? {}), column: column.name, away: Boolean(link && (!inside.has(link.to) || link.to === table.id)) };
    });
    return [table.id, { ...table, rows, h: heightOf(rows.length) }];
  }));
  const inner = links.filter((link) => inside.has(link.from) && inside.has(link.to));
  const sizes = new Map([...boxes].map(([id, box]) => [id, box.h]));
  const groups = groupsOf(tables.map((table) => table.id), inner.filter((link) => link.from !== link.to));
  const drawn = groups.filter((ids) => ids.length > 1).map((ids) => arrange(ids, inner.filter((link) => ids.includes(link.from)), sizes));
  // Tables that stand alone share narrow stacks.
  const alone = groups.filter((ids) => ids.length === 1).map(([id]) => ({ cells: new Map([[id, { key: id, at: 0, h: sizes.get(id), y: 0 }]]), chains: [], w: BOX.w, h: sizes.get(id) }));
  const parts = [...drawn, ...alone];
  const area = parts.reduce((sum, part) => sum + (part.w + GUTTER) * (part.h + AIR * 2), 0);
  const limit = Math.max(...parts.map((part) => part.h), Math.sqrt(area / shape));
  // Columns of parts, filled from the top.
  let x = 0; const shelves = [];
  for (const part of parts) {
    let shelf = shelves.find((item) => item.w >= part.w && item.y + part.h <= (item.end ?? limit));
    if (!shelf) { shelf = { x, y: 0, w: part.w }; shelves.push(shelf); x += part.w + GUTTER; }
    part.x = shelf.x; part.y = shelf.y; shelf.y += part.h + AIR * 2;
    // What is left beside a narrow part can hold another one.
    if (shelf.w - part.w >= BOX.w + GUTTER) shelves.push({ x: shelf.x + part.w + GUTTER, y: part.y, w: shelf.w - part.w - GUTTER, end: part.y + part.h });
  }
  const lines = [];
  for (const part of parts) {
    for (const item of part.cells.values()) if (boxes.has(item.key)) Object.assign(boxes.get(item.key), { x: part.x + item.at * (BOX.w + GUTTER), y: part.y + item.y });
    const lanes = new Map();
    for (const { link, chain } of part.chains) {
      const child = boxes.get(link.from); const line = child.rows.findIndex((row) => row.column === link.column);
      const spots = chain.map((item, n) => {
        const left = part.x + item.at * (BOX.w + GUTTER); const y = part.y + item.y;
        if (n === 0) return { out: [left + BOX.w, y + BOX.head / 2] };
        if (n === chain.length - 1) return { in: [left, y + BOX.head + (line + 0.5) * BOX.row] };
        return { in: [left, y + 2], out: [left + BOX.w, y + 2] };
      });
      const points = [spots[0].out];
      for (let n = 1; n < spots.length; n += 1) {
        const a = points.at(-1); const b = spots[n].in; const key = `${chain[n].at}`; const turn = lanes.get(key) ?? new Map(); lanes.set(key, turn);
        if (!turn.has(chain[0].key)) turn.set(chain[0].key, turn.size); // lines from one parent share a lane
        const lane = b[0] - GUTTER + 18 + ((turn.get(chain[0].key) * 9) % (GUTTER - 36));
        if (Math.abs(a[1] - b[1]) > 0.5) points.push([lane, a[1]], [lane, b[1]]);
        points.push(b); if (spots[n].out) points.push(spots[n].out);
      }
      lines.push({ ...link, key: `${link.from}.${link.column}`, points });
    }
  }
  const all = [...boxes.values()];
  return { boxes: all, lines, width: Math.max(...all.map((box) => box.x + BOX.w)), height: Math.max(...all.map((box) => box.y + box.h)) };
}

/** Every module drawing on one sheet, in rows, in the shape of a wide screen. Answers plots with their place on the sheet. */
export const PLOT = { pad: 44, title: 130, gap: 56 };
export function drawAll({ groups, tables, links }, shape = 2.7) {
  groups = Array.isArray(groups) ? groups : [];
  tables = Array.isArray(tables) ? tables : [];
  links = Array.isArray(links) ? links : [];
  if (!groups.length || !tables.length) return { width: 960, height: 420, plots: [], at: new Map() };
  const plots = groups.map((group) => {
    const drawing = drawModule(tables.filter((table) => table.group === group), links);
    return { group, ...drawing, w: Math.max(drawing.width + PLOT.pad * 2, (group.length + 4) * 62), h: drawing.height + PLOT.pad + PLOT.title };
  }).sort((a, b) => b.h - a.h);
  const rowsFor = (limit) => {
    const shelves = []; let width = 0; let height = 0;
    for (const plot of plots) {
      // A lower plot may stand on top of another one inside a row that is already open.
      const spot = shelves.find((shelf) => plot.w <= shelf.w && shelf.used + plot.h <= shelf.h) ?? null;
      if (spot) { plot.x = spot.x; plot.y = spot.y + spot.used; spot.used += plot.h + PLOT.gap; continue; }
      let row = shelves.findLast((shelf) => shelf.row); let x = row ? row.end + PLOT.gap : 0;
      if (!row || x + plot.w > limit) { row = { row: true, x: 0, y: height, w: 0, h: plot.h, used: Infinity, end: 0 }; shelves.push(row); x = 0; height += plot.h + PLOT.gap; }
      plot.x = x; plot.y = row.y; row.end = x + plot.w; width = Math.max(width, row.end);
      shelves.push({ x, y: row.y, w: plot.w, h: row.h, used: plot.h + PLOT.gap });
    }
    return { width, height: height - PLOT.gap };
  };
  const widest = Math.max(...plots.map((plot) => plot.w));
  const tries = Array.from({ length: 24 }, (_, n) => widest * (1 + n * 0.12));
  const score = (limit) => { const { width, height } = rowsFor(limit); return Math.min(shape / width, 1 / height); };
  const best = tries.reduce((a, b) => (score(b) > score(a) ? b : a));
  const size = rowsFor(best); const at = new Map();
  for (const plot of plots) for (const box of plot.boxes) at.set(box.id, { ...box, x: plot.x + PLOT.pad + box.x, y: plot.y + PLOT.title + box.y, group: plot.group });
  return { ...size, plots, at };
}
