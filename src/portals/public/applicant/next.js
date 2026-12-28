import { formatDate, formatDateTime, plural } from '@/shared/lib/format';

/** The one next thing an applicant does (`next.key` of the API) in words — home page and application page. */
export function nextWords(next, { registrationNo } = {}) {
  switch (next?.key) {
    case 'pay_processing': return { title: 'Pay the processing fee', text: `Print the voucher and pay at any listed bank by ${formatDate(next.dueAt)}. The payment shows here the next working day.`, action: 'voucher', button: 'Print voucher' };
    case 'pay_admission': return { title: 'Pay the admission fee', text: `Your seat is kept until ${formatDate(next.dueAt)}. Print the voucher and pay at any listed bank.`, action: 'voucher', button: 'Print voucher' };
    case 'upload_documents': return { title: `Upload ${plural(next.count, 'document')}`, text: 'A clear photo or a PDF of each one is enough.', action: 'documents', button: 'Upload documents' };
    case 'replace_document': return { title: `Replace: ${next.name}`, text: 'The admissions office could not accept this document. The reason stands beside it.', action: 'documents', button: 'Open documents' };
    case 'correct': return { title: 'Correct your application', text: 'The admissions office asked for a correction. Change the details, then send the application back.', action: 'correct', button: 'Correct details' };
    case 'print_slip': return { title: 'Print your roll-number slip', text: `Entry test on ${formatDateTime(next.dueAt)}. Bring the slip and your CNIC.`, action: 'slip', button: 'Print slip' };
    case 'offer': return { title: 'You have an offer', text: `Accept or decline it by ${formatDate(next.dueAt)}.`, action: 'offer', button: 'See the offer' };
    case 'enrolled': return { title: 'Welcome to Northbridge', text: `You are enrolled. Your registration number is ${registrationNo ?? 'on its way'}. Use it with this same password in the student portal.`, action: 'portal', button: 'Open the student portal' };
    case 'closed': return { title: 'This application is closed', text: 'Nothing more is needed from you.' };
    default: return { title: 'Nothing to do now', text: 'The admissions office is working on your application. Every update appears here.' };
  }
}
