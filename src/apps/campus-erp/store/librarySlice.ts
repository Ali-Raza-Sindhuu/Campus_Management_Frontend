import { createSlice, PayloadAction } from "@reduxjs/toolkit";

export type Book = { isbn: string; title: string; author: string; category: string; barcodes: string[] };
export type Loan = { id: string; barcode: string; isbn: string; roll: string; issued: string; due: string; returned?: string; fine: number };
export const LOAN_DAYS = 14, MAX_BOOKS = 3;
export const isbnOk = (s: string) => /^\d{13}$/.test(s) && [...s].reduce((n, c, i) => n + +c * (i % 2 ? 3 : 1), 0) % 10 === 0;
export const makeBarcodes = (isbn: string, n: number) => Array.from({ length: n }, (_, i) => `LIB-${isbn.slice(-6)}-${String(i + 1).padStart(2, "0")}`);
const B = (isbn: string, title: string, author: string, category: string, n: number): Book => ({ isbn, title, author, category, barcodes: makeBarcodes(isbn, n) });

const slice = createSlice({
  name: "library",
  initialState: {
    books: [
      B("9780262046305", "Introduction to Algorithms", "Cormen, Leiserson, Rivest, Stein", "Computer Science", 3),
      B("9780078022159", "Database System Concepts", "Silberschatz, Korth, Sudarshan", "Computer Science", 2),
      B("9781119800361", "Operating System Concepts", "Silberschatz, Galvin, Gagne", "Computer Science", 2),
      B("9780136681557", "Computer Networking: A Top-Down Approach", "Kurose, Ross", "Computer Science", 2),
      B("9780132350884", "Clean Code", "Robert C. Martin", "Software Engineering", 2),
    ] as Book[],
    loans: [] as Loan[], finePerDay: 10, clearance: {} as Record<string, string>,
  },
  reducers: {
    addBook: (s, a: PayloadAction<Book>) => { s.books.push(a.payload); },
    issueBook: (s, a: PayloadAction<Loan>) => { s.loans.unshift(a.payload); },
    returnBook: (s, a: PayloadAction<{ barcode: string; date: string; fine: number }>) => {
      const l = s.loans.find((x) => x.barcode === a.payload.barcode && !x.returned);
      if (l) { l.returned = a.payload.date; l.fine = a.payload.fine; }
    },
    setFinePerDay: (s, a: PayloadAction<number>) => { s.finePerDay = a.payload; },
    issueClearance: (s, a: PayloadAction<{ roll: string; no: string }>) => { s.clearance[a.payload.roll] = a.payload.no; },
  },
});
export const { addBook, issueBook, returnBook, setFinePerDay, issueClearance } = slice.actions;
export default slice.reducer;
