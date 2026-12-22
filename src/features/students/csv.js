/** CSV helpers for A-411 Import students (docs/13 ST15). Plain RFC-4180: quoted fields, "" escapes, CRLF or LF. */

export const IMPORT_COLUMNS = ['registrationNo', 'fullName', 'fatherName', 'cnic', 'dob', 'gender', 'email', 'phone', 'programCode', 'batchCode', 'currentTermCode', 'currentSemester', 'cgpa', 'earnedCredits', 'guardianName', 'guardianPhone'];
export const REQUIRED_COLUMNS = ['fullName', 'fatherName', 'email', 'programCode', 'batchCode', 'currentTermCode', 'currentSemester'];

export function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  const source = String(text ?? '').replace(/^\uFEFF/, '');
  for (let index = 0; index < source.length; index += 1) {
    const char = source[index];
    if (quoted) {
      if (char === '"' && source[index + 1] === '"') { field += '"'; index += 1; }
      else if (char === '"') quoted = false;
      else field += char;
    } else if (char === '"') quoted = true;
    else if (char === ',') { row.push(field); field = ''; }
    else if (char === '\n' || char === '\r') {
      if (char === '\r' && source[index + 1] === '\n') index += 1;
      row.push(field); field = '';
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
    } else field += char;
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  return rows;
}

/** Header row → objects keyed by the known column names (case and spaces ignored). Unknown columns are reported. */
export function csvToRecords(text) {
  const [header = [], ...body] = parseCsv(text);
  const normal = (value) => value.trim().toLowerCase().replace(/[\s_-]/g, '');
  const map = header.map((name) => IMPORT_COLUMNS.find((column) => column.toLowerCase() === normal(name)) ?? null);
  const unknown = header.filter((_, index) => !map[index]).map((name) => name.trim()).filter(Boolean);
  const missing = REQUIRED_COLUMNS.filter((column) => !map.includes(column));
  const records = body.map((cells) => Object.fromEntries(map.map((column, index) => [column, (cells[index] ?? '').trim()]).filter(([column]) => column)));
  return { records, unknown, missing };
}

const quote = (value) => {
  const text = value === null || value === undefined ? '' : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
};
export const toCsv = (rows) => rows.map((row) => row.map(quote).join(',')).join('\r\n');

export function downloadCsv(name, rows) {
  const url = URL.createObjectURL(new Blob([`\uFEFF${toCsv(rows)}`], { type: 'text/csv;charset=utf-8' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: name });
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
