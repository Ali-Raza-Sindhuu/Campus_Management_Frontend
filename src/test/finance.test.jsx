import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { parseStatement } from '@/portals/admin/pages/FinanceReconciliationPage';
import { VOUCHER_TEMPLATES } from '@/features/finance/components/FinanceUi';
import { TEMPLATES, Receipt } from '@/features/finance/components/VoucherTemplates';
import { allNavItems } from '@/portals/admin/nav';

const voucher = {
  template: 'bank3', notes: 'Keep the student copy.', lateFeeRule: { graceDays: 0, perDay: 100, cap: 3000 },
  institution: { name: 'Northbridge University', address: '1 University Avenue', city: 'Lahore' },
  banks: [{ bankName: 'Habib Bank Limited', accountNo: '0412-7900-1234-01', iban: 'PK36HABB0004127900123401' }],
  voucher: { challanNo: '100126000031', sequence: 1, installments: 2, amount: 114000, paid: 0, issueDate: '2026-11-20', dueDate: '2026-12-05', validUntil: '2026-12-20', status: 'unpaid', invoiceNo: 'INV-26-000031', payerType: 'student', termName: 'Spring 2027', payerReference: 'NBU-SP27-000004', payerName: 'Fatima Zahra', fatherName: 'Zahid Hussain', programCode: 'BSCS', batchCode: 'BSCS-SP27' },
  lines: [{ code: 'TUITION', description: 'Tuition fee', amount: 165000 }, { code: 'CONCESSION', description: 'Employee Ward Concession (50% of tuition)', amount: -82500 }],
  schedule: [{ challanNo: '100126000031', sequence: 1, amount: 114000, paid: 0, dueDate: '2026-12-05', status: 'unpaid' }, { challanNo: '100126000035', sequence: 2, amount: 31500, paid: 0, dueDate: '2027-02-28', status: 'unpaid' }],
  previousArrears: 0, amounts: { payable: 114000, payableAfterDue: 115500, surcharge: 1500, inWords: 'Rupees One Lakh Fourteen Thousand Only' }, consumer: { oneBill: '100126000031' },
};

describe('finance', () => {
  it('reads a bank settlement CSV in either date format and reports bad lines', () => {
    const { lines, errors } = parseStatement('Date,Consumer No,Amount,Description\n2026-12-20,100126000031,114000,KUICKPAY\n21/12/2026,100126000032,"78,600",HBL\nbad,1,0,x');
    expect(lines).toEqual([
      { date: '2026-12-20', reference: '100126000031', amount: 114000, description: 'KUICKPAY' },
      { date: '2026-12-21', reference: '100126000032', amount: 78600, description: 'HBL' },
    ]);
    expect(errors).toHaveLength(1);
    expect(parseStatement('reference,value\nx,1').errors[0]).toMatch(/date/);
  });

  it('offers exactly the five voucher templates, each with a renderer', () => {
    expect(VOUCHER_TEMPLATES.map((row) => row.value)).toEqual(['bank3', 'bank4', 'digital', 'statement', 'compact']);
    for (const { value } of VOUCHER_TEMPLATES) expect(typeof TEMPLATES[value]).toBe('function');
  });

  it('prints a 3-copy bank challan with consumer number, instalment, concession and after-due amount', () => {
    const Bank3 = TEMPLATES.bank3;
    render(<Bank3 d={voucher} />);
    for (const label of ['Bank copy', 'University copy', 'Student copy']) expect(screen.getByText(label)).toBeTruthy();
    expect(screen.getAllByText('100126000031').length).toBeGreaterThanOrEqual(3);
    expect(screen.getAllByText('Instalment 1 of 2')).toHaveLength(3);
    expect(screen.getAllByText('(82,500)')).toHaveLength(3);
    expect(screen.getAllByText('PKR 115,500')).toHaveLength(3);
  });

  it('renders every template and the receipt without crashing', () => {
    for (const Template of Object.values(TEMPLATES)) { const { unmount } = render(<Template d={voucher} />); unmount(); }
    render(<Receipt data={{ institution: voucher.institution, inWords: 'Rupees One Lakh Fourteen Thousand Only', payment: { receiptNo: 'RCP-26-000027', amount: 114000, lateFee: 0, payerType: 'student', payerName: 'Fatima Zahra', payerReference: 'NBU-SP27-000004', paidOn: '2026-12-03', method: 'cheque', allocations: [{ challanNo: '100126000031', invoiceNo: 'INV-26-000031', termCode: 'SP27', amount: 114000 }] } }} />);
    expect(screen.getByText('RCP-26-000027')).toBeTruthy();
  });

  it('marks every Finance page live, including Student accounts', () => {
    const finance = allNavItems.filter((item) => item.to.startsWith('/admin/finance'));
    expect(finance.map((item) => item.id)).toContain('A-614');
    expect(finance.every((item) => item.status === 'live')).toBe(true);
  });
});
