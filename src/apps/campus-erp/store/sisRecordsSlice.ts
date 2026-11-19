import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type StudentStatus = 'Active' | 'On Leave' | 'Suspended' | 'Withdrawn' | 'Graduated';
export type StudentRecord = {
  id: string;
  studentNumber: string;
  fullName: string;
  email: string;
  phone: string;
  cnic: string;
  programCode: string;
  sessionId: string;
  shift: string;
  status: StudentStatus;
  sourceApplicationId?: string;
  createdAt: string;
  updatedAt: string;
  statusHistory: Array<{ status: StudentStatus; changedAt: string; note: string }>;
};
type SISRecordsState = { records: StudentRecord[] };
const initialState: SISRecordsState = { records: [] };

const normalize = (value: string) => value.trim().toLowerCase();
const digits = (value: string) => value.replace(/\D/g, '');

const slice = createSlice({
  name: 'sisRecords',
  initialState,
  reducers: {
    addStudentRecord: (state, action: PayloadAction<StudentRecord>) => {
      const record = action.payload;
      const studentNumber = normalize(record.studentNumber);
      const email = normalize(record.email);
      const cnic = digits(record.cnic);
      const duplicate = state.records.some((item) => item.id === record.id || normalize(item.studentNumber) === studentNumber || (!!cnic && digits(item.cnic) === cnic) || normalize(item.email) === email || (!!record.sourceApplicationId && item.sourceApplicationId === record.sourceApplicationId));
      if (!duplicate && studentNumber && email && cnic.length === 13) state.records.unshift(record);
    },
    updateStudentRecord: (state, action: PayloadAction<Pick<StudentRecord, 'id'> & Partial<Omit<StudentRecord, 'id' | 'statusHistory' | 'createdAt'>>>) => {
      const record = state.records.find((item) => item.id === action.payload.id);
      if (!record) return;
      const studentNumber = normalize(action.payload.studentNumber ?? record.studentNumber);
      const email = normalize(action.payload.email ?? record.email);
      const cnic = digits(action.payload.cnic ?? record.cnic);
      const duplicate = state.records.some((item) => item.id !== record.id && (normalize(item.studentNumber) === studentNumber || (!!cnic && digits(item.cnic) === cnic) || normalize(item.email) === email));
      if (duplicate || !studentNumber || !email || cnic.length !== 13) return;
      Object.assign(record, action.payload, { studentNumber: (action.payload.studentNumber ?? record.studentNumber).trim(), email, updatedAt: new Date().toISOString() });
    },
    changeStudentStatus: (state, action: PayloadAction<{ id: string; status: StudentStatus; note: string }>) => {
      const record = state.records.find((item) => item.id === action.payload.id);
      if (!record || record.status === action.payload.status) return;
      const allowed: Record<StudentStatus, StudentStatus[]> = {
        Active: ['On Leave', 'Suspended', 'Withdrawn', 'Graduated'],
        'On Leave': ['Active', 'Withdrawn'],
        Suspended: ['Active', 'Withdrawn'],
        Withdrawn: [],
        Graduated: [],
      };
      if (!allowed[record.status].includes(action.payload.status)) return;
      record.status = action.payload.status;
      record.updatedAt = new Date().toISOString();
      record.statusHistory.unshift({ status: action.payload.status, changedAt: record.updatedAt, note: action.payload.note.trim() || 'Status updated by administrator' });
    },
  },
});

export const { addStudentRecord, updateStudentRecord, changeStudentStatus } = slice.actions;
export default slice.reducer;
