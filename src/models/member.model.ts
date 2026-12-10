// ==========================================
// WORKSPACE MEMBER MODEL
// Shared with the task assignment module (coordinate changes with Chaza)
// ==========================================

export type WorkspaceRole = "admin" | "contributor";

export interface MemberProfile {
  id: string;
  full_name: string;
  username: string | null;
  avatar_url: string | null;
}

export interface WorkspaceMember {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  joined_at: string;
  created_at: string;
  profile: MemberProfile | null;
}

export interface UpdateMemberRolePayload {
  role: WorkspaceRole;
}
// ==========================================
// ERROR BODY RETURNED BY THE BACKEND
// ==========================================

export interface MembersApiErrorBody {
  success: false;
  message: string;
  // "LAST_ADMIN" | "MEMBER_HAS_ASSIGNED_TASKS" on some 409 responses
  code?: string;
  data?: {
    assigned_tasks_count?: number;
  };
}

// Returned by DELETE /workspaces/:id/members/:userId
export interface RemoveMemberResult {
  id: string;
  workspace_id: string;
  user_id: string;
  role: WorkspaceRole;
  unassigned_tasks_count: number;
}