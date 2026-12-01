import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface UiState {
  isMobileNavOpen: boolean;
  selectedAcademicTermId: number | null;
}

const initialState: UiState = {
  isMobileNavOpen: false,
  selectedAcademicTermId: null,
};

const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    setMobileNavOpen(state, action: PayloadAction<boolean>) {
      state.isMobileNavOpen = action.payload;
    },
    toggleMobileNav(state) {
      state.isMobileNavOpen = !state.isMobileNavOpen;
    },
    setSelectedAcademicTermId(state, action: PayloadAction<number | null>) {
      state.selectedAcademicTermId = action.payload;
    },
  },
});

export const { setMobileNavOpen, toggleMobileNav, setSelectedAcademicTermId } = uiSlice.actions;
export const selectIsMobileNavOpen = (state: { ui: UiState }) => state.ui.isMobileNavOpen;
export default uiSlice.reducer;
