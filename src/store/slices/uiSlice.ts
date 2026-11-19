import { createSlice, type PayloadAction } from '@reduxjs/toolkit';

export interface UiState {
  isMobileNavOpen: boolean;
}

const initialState: UiState = {
  isMobileNavOpen: false,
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
  },
});

export const { setMobileNavOpen, toggleMobileNav } = uiSlice.actions;
export const selectIsMobileNavOpen = (state: { ui: UiState }) => state.ui.isMobileNavOpen;
export default uiSlice.reducer;
