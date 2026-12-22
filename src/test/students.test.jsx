import { describe, expect, it } from 'vitest';
import { csvToRecords, parseCsv, toCsv } from '@/features/students/csv';
import { TRANSITIONS } from '@/features/students/components/StudentUi';

describe('Students import CSV (docs/13 ST15)', () => {
  it('parses quoted fields, escaped quotes, CRLF and blank lines', () => {
    expect(parseCsv('a,b\r\n"x, y","say ""hi"""\r\n\r\n1,2')).toEqual([['a', 'b'], ['x, y', 'say "hi"'], ['1', '2']]);
  });
  it('maps headers case-insensitively and reports unknown / missing columns', () => {
    const { records, unknown, missing } = csvToRecords('Full Name,FATHERNAME,email,programCode,batch_code,currentTermCode,Remarks\nAyesha Khan,Imran Khan,a@x.pk,BSCS,BSCS-SP27,SP27,hello');
    expect(records[0]).toMatchObject({ fullName: 'Ayesha Khan', fatherName: 'Imran Khan', batchCode: 'BSCS-SP27' });
    expect(records[0].Remarks).toBeUndefined();
    expect(unknown).toEqual(['Remarks']);
    expect(missing).toEqual(['currentSemester']);
  });
  it('round-trips through toCsv', () => {
    const rows = [['name', 'note'], ['Ali, Jr.', 'He said "ok"']];
    expect(parseCsv(toCsv(rows))).toEqual(rows);
  });
});

describe('Student status transitions (ST4)', () => {
  it('never offers graduated and keeps dismissed final', () => {
    expect(Object.values(TRANSITIONS).flat()).not.toContain('graduated');
    expect(TRANSITIONS.dismissed).toEqual([]);
    expect(TRANSITIONS.suspended).toEqual(['active', 'dismissed']);
  });
});
