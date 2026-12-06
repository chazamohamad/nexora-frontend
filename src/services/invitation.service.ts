import axiosInstance from "../axios/axios.config";

import type { ApiResponse } from "../models/api.model";
import type {
  AcceptInvitationPayload,
  AcceptInvitationResult,
  CreateInvitationPayload,
  CreateInvitationResult,
  WorkspaceInvitation,
} from "../models/invitation.model";

// GET /api/workspaces/:id/invitations  (admin only)
export async function getInvitations(
  workspaceId: string,
): Promise<WorkspaceInvitation[]> {
  const response = await axiosInstance.get<ApiResponse<WorkspaceInvitation[]>>(
    `/workspaces/${workspaceId}/invitations`,
  );

  return response.data.data;
}

// POST /api/workspaces/:id/invitations  (admin only)
// The raw token is returned ONCE and can never be retrieved again.
export async function createInvitation(
  workspaceId: string,
  payload: CreateInvitationPayload,
): Promise<CreateInvitationResult> {
  const response = await axiosInstance.post<ApiResponse<CreateInvitationResult>>(
    `/workspaces/${workspaceId}/invitations`,
    payload,
  );

  return response.data.data;
}

// POST /api/invitations/accept  (any authenticated user with a matching email)
export async function acceptInvitation(
  payload: AcceptInvitationPayload,
): Promise<AcceptInvitationResult> {
  const response = await axiosInstance.post<ApiResponse<AcceptInvitationResult>>(
    "/invitations/accept",
    payload,
  );

  return response.data.data;
}

// DELETE /api/workspaces/:id/invitations/:invitationId  (admin only)
export async function revokeInvitation(
  workspaceId: string,
  invitationId: string,
): Promise<void> {
  await axiosInstance.delete(
    `/workspaces/${workspaceId}/invitations/${invitationId}`,
  );
}