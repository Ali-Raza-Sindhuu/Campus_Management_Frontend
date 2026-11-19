import { createSlice, PayloadAction } from '@reduxjs/toolkit';

export type SISProgressionEvent = {
  id: string;
  studentId: string;
  standing: 'Good Standing' | 'Academic Probation' | 'Insufficient Records';
  cgpa: number | null;
  threshold: number;
  note: string;
  reviewedAt: string;
};
type State = { events: SISProgressionEvent[] };
const initialState: State = { events: [] };
const slice = createSlice({
  name: 'sisProgression',
  initialState,
  reducers: {
    recordProgressionReview: (state, action: PayloadAction<SISProgressionEvent>) => {
      const event = action.payload;
      if (!event.studentId || state.events.some((item) => item.id === event.id)) return;
      state.events.unshift(event);
    },
  },
});
export const { recordProgressionReview } = slice.actions;
export default slice.reducer;
