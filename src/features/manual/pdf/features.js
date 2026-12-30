import { drawTable, breathe, INK, openPaper } from './paper';

/** Software features: a printed catalogue, A4 portrait. The first page is the index, every module starts with its drawing. */
export default async function featuresPdf(data, { features = data.features } = {}, report) {
  const paper = await openPaper({ title: 'Software features', cover: true }); const M = 40; const wide = paper.w - M * 2;
  const modules = data.modules.map((name) => ({ name, rows: features.filter((item) => item.group === name) })).filter((item) => item.rows.length);
  // Page 1: a crimson head and the index.
  paper.rect(0, 0, paper.w, 214, { fill: INK.red }); paper.company(M, 28, { colour: INK.paper, bar: INK.gold }); const own = paper.width('Northbridge University', 11, true); const mark = paper.w - M - own - 31; paper.rect(mark, 34, 22, 22, { fill: INK.paper, radius: 5 });
  paper.text('N', mark + 11, 38.5, { size: 11, bold: true, colour: INK.red, align: 'center', lead: 1.2 }); paper.text('Northbridge University', mark + 31, 38, { size: 11, bold: true, colour: INK.paper });
  paper.text('Software features', M, 106, { size: 34, bold: true, colour: INK.paper, lead: 1.15 });
  paper.text(`${features.length} ${features.length === 1 ? 'function' : 'functions'} in ${modules.length} ${modules.length === 1 ? 'module' : 'modules'}. What each one does, and what you can do there.`, M, 154, { size: 11, colour: INK.paper, width: wide });
  const cell = wide / 3; const starts = [];
  modules.forEach(({ name, rows }, n) => {
    const x = M + (n % 3) * cell; const y = 236 + Math.floor(n / 3) * 110;
    paper.rect(x + 3, y, cell - 6, 100, { line: INK.line, radius: 6 }); paper.art(name, x + 14, y + 11, 66);
    paper.text(name, x + 14, y + 61, { size: 10, bold: true, colour: INK.ink }); paper.text(`${rows.length} ${rows.length === 1 ? 'function' : 'functions'}`, x + 14, y + 76, { size: 8.5, colour: INK.soft });
    starts.push({ x: x + 3, y, w: cell - 6, h: 100, page: x + cell - 14, line: y + 76 });
  });
  const pages = [];
  for (const [n, { name, rows }] of modules.entries()) {
    const open = (again) => {
      const page = paper.add(); paper.art(name, M, 32, 54); paper.text(name, M + 66, 38, { size: 19, bold: true, colour: INK.ink, lead: 1.2 });
      if (again) paper.text('continued', M + 66 + paper.width(name, 19, true) + 8, 47, { size: 9, colour: INK.soft });
      return page;
    };
    pages.push(open(false)); paper.mark(name);
    drawTable(paper, {
      x: M, y: 80, bottom: paper.h - 44, onPage: () => { open(true); return 80; },
      columns: [{ title: 'Function', width: wide * 0.24, bold: true, colour: INK.red }, { title: 'What it does', width: wide * 0.46 }, { title: 'What you can do', width: wide * 0.3, colour: INK.soft }],
      rows: rows.map((item) => [item.name, item.description, item.actions?.length ? item.actions.join(', ') : 'View and search']),
    });
    await breathe(report, (n + 1) / modules.length);
  }
  paper.doc.setPage(1);
  starts.forEach((box, n) => { paper.text(`p. ${pages[n]}`, box.page, box.line, { size: 8.5, bold: true, colour: INK.red, align: 'right' }); paper.link(box.x, box.y, box.w, box.h, pages[n]); });
  paper.foot('Software features', data.revision, { margin: M });
  return paper.doc;
}
