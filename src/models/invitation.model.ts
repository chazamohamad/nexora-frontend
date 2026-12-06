import type { WorkspaceRole } from "./member.model";

// ==========================================
// WORKSPACE INVITATION MODEL
// ==========================================

export type InvitationStatus =
  | "pending"
  | "accepted"
  | "expired"
  | "revoked";

export interface WorkspaceInvitation {
  id: string;
  workspace_id: string;
  invited_by: string | null;
  email: string;
  role: WorkspaceRole;
  status: InvitationStatus;
  expires_at: string;
  accepted_by: string | null;
  accepted_at: string | null;
  created_at: string;
}

export interface CreateInvitationPayload {
  email: string;
  role: WorkspaceRole;
}

// "token" is returned ONCE by the backend and can never be retrieved again
export interface CreateInvitationResult {
  invitation: WorkspaceInvitation;
  token: string;
}

export interface AcceptInvitationPayload {
  token: string;
}

export interface AcceptInvitationResult {
  workspace_id: string;
  role: WorkspaceRole;
}