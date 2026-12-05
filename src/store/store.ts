import { configureStore } from "@reduxjs/toolkit";

import activeWorkspaceReducer, {
  ACTIVE_WORKSPACE_KEY,
} from "./activeWorkspaceSlice";

export const store = configureStore({
  reducer: {
    activeWorkspace: activeWorkspaceReducer,
    // Chaza / Deema: add your reducers here (through the integrator)
  },
});

// Persist activeWorkspaceId so it survives refresh
let lastSavedId: string | null = store.getState().activeWorkspace.activeWorkspaceId;

store.subscribe(() => {
  const id = store.getState().activeWorkspace.activeWorkspaceId;
  if (id === lastSavedId) return;
  lastSavedId = id;

  if (id) sessionStorage.setItem(ACTIVE_WORKSPACE_KEY, id);
  else sessionStorage.removeItem(ACTIVE_WORKSPACE_KEY);
});

export type RootState = ReturnType<typeof store.getState>;
export type AppDispatch = typeof store.dispatch;