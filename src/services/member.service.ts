import { isAxiosError } from "axios";

import axiosInstance from "../axios/axios.config";

import type { ApiResponse } from "../models/api.model";
import type {
  MembersApiErrorBody,
  RemoveMemberResult,
  UpdateMemberRolePayload,
  WorkspaceMember,
} from "../models/member.model";

// GET /api/workspaces/:id/members
export async function getMembers(
  workspaceId: string,
): Promise<WorkspaceMember[]> {
  const response = await axiosInstance.get<ApiResponse<WorkspaceMember[]>>(
    `/workspaces/${workspaceId}/members`,
  );

  return response.data.data;
}

// PATCH /api/workspaces/:id/members/:userId  (admin only)
export async function updateMemberRole(
  workspaceId: string,
  userId: string,
  payload: UpdateMemberRolePayload,
): Promise<WorkspaceMember> {
  const response = await axiosInstance.patch<ApiResponse<WorkspaceMember>>(
    `/workspaces/${workspaceId}/members/${userId}`,
    payload,
  );

  return response.data.data;
}

// DELETE /api/workspaces/:id/members/:userId  (admin only)
export async function removeMember(
  workspaceId: string,
  userId: string,
): Promise<RemoveMemberResult> {
  const response = await axiosInstance.delete<ApiResponse<RemoveMemberResult>>(
    `/workspaces/${workspaceId}/members/${userId}`,
  );

  return response.data.data;
}

// ==========================================
// ERROR PARSING (members + invitations)
// ==========================================

export interface ParsedApiError {
  status: number | null;
  message: string;
  code?: string;
  assignedTasksCount?: number;
}

export function parseApiError(error: unknown): ParsedApiError {
  if (isAxiosError<MembersApiErrorBody>(error)) {
    const body = error.response?.data;

    return {
      status: error.response?.status ?? null,
      message:
        body?.message ??
        (error.response
          ? "Something went wrong. Please try again."
          : "Network error. Please check your connection."),
      code: body?.code,
      assignedTasksCount: body?.data?.assigned_tasks_count,
    };
  }

  return {
    status: null,
    message: "Unexpected error. Please try again.",
  };
}