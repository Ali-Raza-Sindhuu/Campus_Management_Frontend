const A4_WIDTH = 595;
const A4_HEIGHT = 842;

const clean = (value) => String(value ?? '').replace(/[\\()\r\n]/g, (character) => ({ '\\': '\\\\', '(': '\\(', ')': '\\)', '\r': ' ', '\n': ' ' }[character])).replace(/[^\x20-\x7E]/g, '-');
const wrap = (value, limit = 76) => {
  const words = clean(value).split(/\s+/); const lines = []; let line = '';
  for (const word of words) { if (line && `${line} ${word}`.length > limit) { lines.push(line); line = word; } else line = line ? `${line} ${word}` : word; }
  if (line) lines.push(line); return lines;
};

function text(x, y, value, size = 10, color = '0.12 0.15 0.20') {
  return `BT /F1 ${size} Tf ${color} rg 1 0 0 1 ${x} ${y} Tm (${clean(value)}) Tj ET`;
}

function pageContent(lines, index, total) {
  const commands = ['q 0.98 0.98 0.99 rg 0 0 595 842 re f Q', '0.69 0.06 0.19 rg 0 810 595 32 re f'];
  commands.push(text(40, 821, 'NORTHBRIDGE UNIVERSITY  |  CAMPUS MANAGEMENT SYSTEM', 9, '1 1 1'));
  let y = 774;
  for (const line of lines) {
    if (line.type === 'title') { commands.push(text(40, y, line.value, 25, '0.08 0.10 0.15')); y -= 30; }
    else if (line.type === 'subtitle') { commands.push(text(40, y, line.value, 11, '0.34 0.38 0.46')); y -= 24; }
    else if (line.type === 'module') { commands.push(`0.93 0.94 0.96 rg 32 ${y - 10} 531 26 re f`); commands.push(text(42, y, line.value, 12, '0.08 0.10 0.15')); y -= 34; }
    else if (line.type === 'feature') { commands.push(text(48, y, `- ${line.name}`, 10, '0.69 0.06 0.19')); y -= 16; for (const part of wrap(line.description, 86).slice(0, 3)) { commands.push(text(66, y, part, 9, '0.25 0.28 0.34')); y -= 13; } y -= 5; }
    else if (line.type === 'body') { for (const part of wrap(line.value, 86)) { commands.push(text(40, y, part, 10, '0.25 0.28 0.34')); y -= 15; } y -= 8; }
  }
  commands.push(text(40, 24, `Campus Management System  |  User Manual  |  ${index} / ${total}`, 8, '0.42 0.45 0.52'));
  return commands.join('\n');
}

export function buildManualPdf(data) {
  const overview = data.overview ?? {};
  const pages = [[
    { type: 'title', value: 'System Features Details' },
    { type: 'subtitle', value: `Campus Management System  |  Edition ${overview.edition ?? data.revision ?? ''}` },
    { type: 'body', value: overview.description ?? 'A practical guide to the Campus Management System modules, workflows and available features.' },
    { type: 'body', value: `${overview.modules ?? data.modules?.length ?? 0} modules, ${overview.features ?? data.features?.length ?? 0} features, and ${overview.screenshots ?? 0} screen references.` },
    { type: 'module', value: 'Manual contents' },
    { type: 'body', value: 'Software Features - complete feature index and descriptions.' },
    { type: 'body', value: 'System Flow - how campus modules connect.' },
    { type: 'body', value: 'Modules Flows - step-by-step workflows and linked pages.' },
    { type: 'body', value: 'System Features Details - this illustrated guide.' },
    { type: 'body', value: 'Database Relationships - tables and relationships behind the system.' },
  ]];
  for (const module of data.modules ?? []) {
    const features = (data.features ?? []).filter((feature) => feature.group === module);
    const lines = [{ type: 'title', value: 'System Features' }, { type: 'subtitle', value: 'Campus Management System feature catalogue' }, { type: 'module', value: `${module} (${features.length} features)` }];
    features.forEach((feature) => lines.push({ type: 'feature', name: feature.name, description: feature.description || feature.steps?.join(' - ') || 'Feature available in this module.' }));
    pages.push(lines);
  }

  const objects = ['<< /Type /Catalog /Pages 2 0 R >>', '', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>'];
  const pageIds = pages.map((_, index) => 4 + index * 2); objects[1] = `<< /Type /Pages /Kids [${pageIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pages.length} >>`;
  pages.forEach((lines, index) => {
    const pageId = 4 + index * 2; const contentId = pageId + 1; const content = pageContent(lines, index + 1, pages.length);
    objects.push(`<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${A4_WIDTH} ${A4_HEIGHT}] /Resources << /Font << /F1 3 0 R >> >> /Contents ${contentId} 0 R >>`);
    objects.push(`<< /Length ${content.length} >>\nstream\n${content}\nendstream`);
  });
  let output = '%PDF-1.4\n% Campus Management System\n'; const offsets = [0];
  objects.forEach((object, index) => { offsets[index + 1] = output.length; output += `${index + 1} 0 obj\n${object}\nendobj\n`; });
  const start = output.length; output += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n`; for (let i = 1; i <= objects.length; i += 1) output += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  output += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${start}\n%%EOF`;
  return new Blob([output], { type: 'application/pdf' });
}
