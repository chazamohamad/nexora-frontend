export type WorkspaceRole = "admin" | "contributor";

// GET /workspaces  (item) + GET/PATCH /workspaces/:id
export interface Workspace {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  created_by?: string; // not returned by the list endpoint
  role: WorkspaceRole;
}

// POST /workspaces returns the workspace WITHOUT role (creator is always admin)
export type CreatedWorkspace = Omit<Workspace, "role">;

export interface CreateWorkspaceInput {
  name: string;
  description?: string | null;
}

export interface UpdateWorkspaceInput {
  name?: string;
  description?: string | null;
}

// ---- Stats shown on workspace cards / details (from members + tasks count APIs)
export interface WorkspaceMemberPreview {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export interface TaskCounts {
  todo: number;
  in_progress: number;
  in_review: number;
  done: number;
}

export interface WorkspaceStats {
  memberCount: number | null; // null = request failed
  members: WorkspaceMemberPreview[];
  taskCounts: TaskCounts | null;
}