import { createSlice, PayloadAction } from '@reduxjs/toolkit';

interface UiState {
  /** Desktop: expanded sidebar (true) or compact icon rail (false). */
  sidebarOpen: boolean;
  /** Small screens: off-canvas navigation drawer visibility. */
  mobileNavOpen: boolean;
}

const initialState: UiState = {
  sidebarOpen: true,
  mobileNavOpen: false,
};

export const uiSlice = createSlice({
  name: 'ui',
  initialState,
  reducers: {
    toggleSidebar: (state) => {
      state.sidebarOpen = !state.sidebarOpen;
    },
    setSidebarOpen: (state, action: PayloadAction<boolean>) => {
      state.sidebarOpen = action.payload;
    },
    setMobileNavOpen: (state, action: PayloadAction<boolean>) => {
      state.mobileNavOpen = action.payload;
    },
  },
});

export const { toggleSidebar, setSidebarOpen, setMobileNavOpen } = uiSlice.actions;
export default uiSlice.reducer;
