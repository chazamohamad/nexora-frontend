import { createSlice, type PayloadAction } from "@reduxjs/toolkit";
import type { RootState } from "./store";

export const ACTIVE_WORKSPACE_KEY = "nexora_active_workspace_id";

interface ActiveWorkspaceState {
  activeWorkspaceId: string | null;
}

// Restore the selection after a page refresh
const initialState: ActiveWorkspaceState = {
  activeWorkspaceId: sessionStorage.getItem(ACTIVE_WORKSPACE_KEY),
};

const activeWorkspaceSlice = createSlice({
  name: "activeWorkspace",
  initialState,
  reducers: {
    setActiveWorkspaceId(state, action: PayloadAction<string>) {
      state.activeWorkspaceId = action.payload;
    },
    clearActiveWorkspace(state) {
      state.activeWorkspaceId = null;
    },
  },
});

// ACTIONS (used by Lamita; others only dispatch if needed)
export const { setActiveWorkspaceId, clearActiveWorkspace } =
  activeWorkspaceSlice.actions;

// SELECTOR (used by Chaza's Tasks + Deema's Members)
export const selectActiveWorkspaceId = (state: RootState) =>
  state.activeWorkspace.activeWorkspaceId;

export default activeWorkspaceSlice.reducer;