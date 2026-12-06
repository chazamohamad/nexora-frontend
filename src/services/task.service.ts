import axiosInstance from "../axios/axios.config";

import type { ApiResponse } from "../models/api.model";

import type {
  Task,
  TaskFilters,
  TaskPagination,
  WorkspaceTaskCounts,
  CreateTaskInput,
} from "../models/task.model";

// ==========================================
// GET WORKSPACE TASK COUNTS
// ==========================================

export async function getWorkspaceTaskCounts(
  workspaceId: string,
): Promise<WorkspaceTaskCounts> {
  const response = await axiosInstance.get<ApiResponse<WorkspaceTaskCounts>>(
    `/workspaces/${workspaceId}/tasks/count`,
  );

  return response.data.data;
}

// ==========================================
// GET WORKSPACE TASKS
// ==========================================

export async function getWorkspaceTasks(
  workspaceId: string,
  filters: TaskFilters = {},
): Promise<{
  tasks: Task[];
  pagination: TaskPagination;
}> {
  const response = await axiosInstance.get<
    ApiResponse<{
      tasks: Task[];
      pagination: TaskPagination;
    }>
  >(`/workspaces/${workspaceId}/tasks`, {
    params: {
      page: filters.page ?? 1,

      limit: filters.limit ?? 20,

      sortOrder: filters.sortOrder ?? "desc",

      ...(filters.status && {
        status: filters.status,
      }),

      ...(filters.priority && {
        priority: filters.priority,
      }),

      ...(filters.userId && {
        userId: filters.userId,
      }),

      ...(filters.search && {
        search: filters.search,
      }),
    },
  });

  return response.data.data;
}

// ==========================================
// CREATE TASK
// ==========================================

export async function createWorkspaceTask(
  workspaceId: string,
  input: CreateTaskInput,
): Promise<Task> {
  const response = await axiosInstance.post<ApiResponse<{ task: Task }>>(
    `/workspaces/${workspaceId}/tasks`,
    input,
  );

  return response.data.data.task;
}

// ==========================================
// UPDATE TASK
// ==========================================

export async function updateTask(
  taskId: string,
  input: Partial<CreateTaskInput>,
): Promise<Task> {
  const response = await axiosInstance.patch<ApiResponse<{ task: Task }>>(
    `/tasks/${taskId}`,
    input,
  );

  return response.data.data.task;
}

// ==========================================
// DELETE TASK
// ==========================================

export async function deleteTask(taskId: string): Promise<void> {
  await axiosInstance.delete(`/tasks/${taskId}`);
}
