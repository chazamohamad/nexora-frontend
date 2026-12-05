import axiosInstance from "../axios/axios.config";

import type { ApiResponse } from "../models/api.model";
import type {
  CreatedWorkspace,
  CreateWorkspaceInput,
  TaskCounts,
  UpdateWorkspaceInput,
  Workspace,
  WorkspaceMemberPreview,
  WorkspaceStats,
} from "../models/workspace.model";

// GET /api/workspaces
export async function getWorkspaces(): Promise<Workspace[]> {
  const response =
    await axiosInstance.get<ApiResponse<{ workspaces: Workspace[] }>>(
      "/workspaces",
    );
  return response.data.data.workspaces;
}

// GET /api/workspaces/:id
export async function getWorkspaceDetails(id: string): Promise<Workspace> {
  const response = await axiosInstance.get<
    ApiResponse<{ workspace: Workspace }>
  >(`/workspaces/${id}`);
  return response.data.data.workspace;
}

// POST /api/workspaces  (creator becomes admin automatically)
export async function createWorkspace(
  input: CreateWorkspaceInput,
): Promise<Workspace> {
  const response = await axiosInstance.post<
    ApiResponse<{ workspace: CreatedWorkspace }>
  >("/workspaces", input);

  return { ...response.data.data.workspace, role: "admin" };
}

// PATCH /api/workspaces/:id  (admin only)
export async function updateWorkspace(
  id: string,
  input: UpdateWorkspaceInput,
): Promise<Workspace> {
  const response = await axiosInstance.patch<
    ApiResponse<{ workspace: Workspace }>
  >(`/workspaces/${id}`, input);
  return response.data.data.workspace;
}

// DELETE /api/workspaces/:id  (admin only)
export async function deleteWorkspace(id: string): Promise<void> {
  await axiosInstance.delete(`/workspaces/${id}`);
}

// ---- Stats: GET /workspaces/:id/members + GET /workspaces/:id/tasks/count
interface RawMember {
  user_id: string;
  profile: {
    full_name: string | null;
    username: string | null;
    avatar_url: string | null;
  } | null;
}

export async function getWorkspaceStats(id: string): Promise<WorkspaceStats> {
  const [membersResult, tasksResult] = await Promise.allSettled([
    axiosInstance.get<ApiResponse<RawMember[]>>(`/workspaces/${id}/members`),
    axiosInstance.get<ApiResponse<TaskCounts>>(`/workspaces/${id}/tasks/count`),
  ]);

  let memberCount: number | null = null;
  let members: WorkspaceMemberPreview[] = [];

  if (membersResult.status === "fulfilled") {
    const raw = membersResult.value.data.data;
    memberCount = raw.length;
    members = raw.map((m) => ({
      id: m.user_id,
      name: m.profile?.full_name || m.profile?.username || "?",
      avatarUrl: m.profile?.avatar_url ?? null,
    }));
  }

  const taskCounts =
    tasksResult.status === "fulfilled" ? tasksResult.value.data.data : null;

  return { memberCount, members, taskCounts };
}

export interface WorkspaceAssignee {
  id: string;
  name: string;
  avatarUrl: string | null;
}

export async function getWorkspaceMembers(
  workspaceId: string,
): Promise<WorkspaceAssignee[]> {
  const response = await axiosInstance.get<ApiResponse<RawMember[]>>(
    `/workspaces/${workspaceId}/members`,
  );

  return response.data.data.map((member) => ({
    id: member.user_id,
    name:
      member.profile?.full_name ||
      member.profile?.username ||
      "Workspace member",
    avatarUrl: member.profile?.avatar_url ?? null,
  }));
}

export function totalTasks(counts: TaskCounts | null): number | null {
  if (!counts) return null;
  return counts.todo + counts.in_progress + counts.in_review + counts.done;
}
