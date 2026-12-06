import { useCallback, useEffect, useState } from "react";
import { useParams } from "react-router";

import type {
  Workspace,
  WorkspaceMemberPreview,
} from "../../models/workspace.model";

import type {
  Task,
  TaskStatus,
  WorkspaceTaskCounts,
  TaskFilters,
  CreateTaskInput,
  TaskPagination,
} from "../../models/task.model";

import {
  getWorkspaceDetails,
  getWorkspaceStats,
} from "../../services/workspace.service";

import {
  getWorkspaceTaskCounts,
  getWorkspaceTasks,
  createWorkspaceTask,
  updateTask,
  deleteTask,
} from "../../services/task.service";

import CustomDropdown from "../../components/common/CustomDropdown";
import DeleteTaskModal from "../../components/workspaces/DeleteTaskModal";
import TaskCreateModal from "../../components/workspaces/TaskCreateModal";

import InviteMemberModal from "../../components/members/InviteMemberModal";
import MemberAvatar from "../../components/members/MemberAvatar";
import MembersSection from "../../components/members/MembersSection";

import { getErrorMessage } from "../../utils/api-error";

// ==========================================
// TYPES
// ==========================================

type Tab = "overview" | "list" | "members";

type TaskPriority = Task["priority"];

interface TaskUpdateInput {
  status?: TaskStatus;
  priority?: TaskPriority;
}

// ==========================================
// STATUS CONFIGURATION
// ==========================================

const STATUS_CONFIG: Record<
  TaskStatus,
  {
    label: string;
    badge: string;
    dropdown: string;
  }
> = {
  todo: {
    label: "To Do",
    badge: "bg-todo-bg text-todo",
    dropdown: "!bg-todo-bg !text-todo",
  },

  in_progress: {
    label: "In Progress",
    badge: "bg-in-progress-bg text-in-progress",
    dropdown: "!bg-in-progress-bg !text-in-progress",
  },

  in_review: {
    label: "In Review",
    badge: "bg-in-review-bg text-in-review",
    dropdown: "!bg-in-review-bg !text-in-review",
  },

  done: {
    label: "Done",
    badge: "bg-done-bg text-done",
    dropdown: "!bg-done-bg !text-done",
  },
};

// ==========================================
// PRIORITY CONFIGURATION
// ==========================================

const PRIORITY_CONFIG: Record<
  TaskPriority,
  {
    label: string;
    dropdown: string;
  }
> = {
  low: {
    label: "Low",
    dropdown: "!bg-priority-low-bg !text-priority-low",
  },

  medium: {
    label: "Medium",
    dropdown: "!bg-priority-medium-bg !text-priority-medium",
  },

  high: {
    label: "High",
    dropdown: "!bg-priority-high-bg !text-priority-high",
  },
};

// ==========================================
// AVATAR COLORS
// ==========================================

const AVATAR_COLORS = [
  {
    background: "bg-avatar-purple",
    ring: "ring-avatar-purple",
  },
  {
    background: "bg-avatar-teal",
    ring: "ring-avatar-teal",
  },
  {
    background: "bg-avatar-blue",
    ring: "ring-avatar-blue",
  },
  {
    background: "bg-avatar-pink",
    ring: "ring-avatar-pink",
  },
  {
    background: "bg-avatar-amber",
    ring: "ring-avatar-amber",
  },
  {
    background: "bg-avatar-navy",
    ring: "ring-avatar-navy",
  },
];

// ==========================================
// GET USER AVATAR COLOR
// ==========================================

function getAvatarColor(userId: string, members: WorkspaceMemberPreview[]) {
  const sortedMembers = [...members].sort((a, b) => a.id.localeCompare(b.id));

  const memberIndex = sortedMembers.findIndex((member) => member.id === userId);

  if (memberIndex === -1) {
    return AVATAR_COLORS[0];
  }

  return AVATAR_COLORS[memberIndex % AVATAR_COLORS.length];
}

// ==========================================
// DATE HELPERS
// ==========================================

function formatDate(date: string) {
  const value = new Date(date);

  if (Number.isNaN(value.getTime())) {
    return "—";
  }

  return value.toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function formatRelativeDate(date: string) {
  const value = new Date(date).getTime();

  if (Number.isNaN(value)) {
    return "—";
  }

  const diff = Date.now() - value;
  const minutes = Math.floor(diff / 60000);

  if (minutes < 1) return "Just now";

  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);

  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);

  if (days < 7) return `${days}d ago`;

  return formatDate(date);
}

// ==========================================
// USER HELPERS
// ==========================================

function getUserName(
  user: Task["assignee"],
  assigneeId: string | null,
  members: WorkspaceMemberPreview[],
) {
  if (!assigneeId) {
    return "Unassigned";
  }

  const workspaceMember = members.find((member) => member.id === assigneeId);

  return (
    user?.full_name ||
    user?.username ||
    workspaceMember?.name ||
    "Workspace member"
  );
}

function getInitials(name: string) {
  if (name === "Unassigned") {
    return "—";
  }

  return (
    name
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

// ==========================================
// WORKSPACE DETAILS PAGE
// ==========================================

function WorkspaceDetailsPage() {
  const { id } = useParams<{ id: string }>();

  // ==========================================
  // WORKSPACE STATES
  // ==========================================

  const [workspace, setWorkspace] = useState<Workspace | null>(null);

  const [counts, setCounts] = useState<WorkspaceTaskCounts | null>(null);

  // ==========================================
  // MEMBERS STATES
  // ==========================================

  const [members, setMembers] = useState<WorkspaceMemberPreview[]>([]);

  const [membersLoading, setMembersLoading] = useState(false);

  const [membersError, setMembersError] = useState("");

  // ==========================================
  // TASK STATES
  // ==========================================

  const [tasks, setTasks] = useState<Task[]>([]);

  const [pagination, setPagination] = useState<TaskPagination | null>(null);

  // ==========================================
  // TAB STATES
  // ==========================================

  const [activeTab, setActiveTab] = useState<Tab>("overview");

  // ==========================================
  // FILTER STATES
  // ==========================================

  const [search, setSearch] = useState("");

  const [statusFilter, setStatusFilter] = useState<TaskStatus | "">("");

  const [page, setPage] = useState(1);

  // ==========================================
  // LOADING STATES
  // ==========================================

  const [isLoading, setIsLoading] = useState(true);

  const [isTasksLoading, setIsTasksLoading] = useState(false);

  // ==========================================
  // ERROR STATES
  // ==========================================

  const [pageError, setPageError] = useState("");

  const [taskError, setTaskError] = useState("");

  // ==========================================
  // MODAL STATES
  // ==========================================

  const [isCreateOpen, setIsCreateOpen] = useState(false);

  const [taskToEdit, setTaskToEdit] = useState<Task | null>(null);

  const [taskToDelete, setTaskToDelete] = useState<Task | null>(null);

  const [updatingTaskId, setUpdatingTaskId] = useState<string | null>(null);

  const [isInviteOpen, setIsInviteOpen] = useState(false);

  // ==========================================
  // LOAD WORKSPACE
  // ==========================================

  const loadWorkspace = useCallback(async () => {
    if (!id) return;

    setIsLoading(true);
    setPageError("");

    try {
      const [workspaceData, countsData] = await Promise.all([
        getWorkspaceDetails(id),
        getWorkspaceTaskCounts(id),
      ]);

      setWorkspace(workspaceData);
      setCounts(countsData);
    } catch (error: unknown) {
      setPageError(getErrorMessage(error));
    } finally {
      setIsLoading(false);
    }
  }, [id]);

  // ==========================================
  // LOAD WORKSPACE MEMBERS
  // ==========================================

  const loadMembers = useCallback(async () => {
    if (!id) return;

    setMembersLoading(true);
    setMembersError("");

    try {
      const result = await getWorkspaceStats(id);

      if (result.memberCount === null) {
        throw new Error("Unable to retrieve workspace members.");
      }

      setMembers(result.members);
    } catch (error: unknown) {
      setMembersError(getErrorMessage(error));
    } finally {
      setMembersLoading(false);
    }
  }, [id]);

  // ==========================================
  // LOAD WORKSPACE TASKS
  // ==========================================

  const loadTasks = useCallback(async () => {
    if (!id || activeTab === "members") return;

    setIsTasksLoading(true);
    setTaskError("");

    const filters: TaskFilters = {
      page: activeTab === "overview" ? 1 : page,

      limit: activeTab === "overview" ? 5 : 20,

      sortOrder: "desc",

      ...(activeTab === "list" && search.trim()
        ? { search: search.trim() }
        : {}),

      ...(activeTab === "list" && statusFilter ? { status: statusFilter } : {}),
    };

    try {
      const result = await getWorkspaceTasks(id, filters);

      setTasks(result.tasks);
      setPagination(result.pagination);
    } catch (error: unknown) {
      setTaskError(getErrorMessage(error));
    } finally {
      setIsTasksLoading(false);
    }
  }, [id, activeTab, page, search, statusFilter]);

  // ==========================================
  // INITIAL DATA LOADING
  // ==========================================

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  useEffect(() => {
    loadMembers();
  }, [loadMembers]);

  useEffect(() => {
    loadTasks();
  }, [loadTasks]);

  // ==========================================
  // REFRESH TASK COUNTS
  // ==========================================

  const refreshCounts = async () => {
    if (!id) return;

    try {
      const updatedCounts = await getWorkspaceTaskCounts(id);

      setCounts(updatedCounts);
    } catch (error: unknown) {
      setTaskError(getErrorMessage(error));
    }
  };

  // ==========================================
  // CREATE TASK
  // ==========================================

  const handleCreateTask = async (input: CreateTaskInput) => {
    if (!id) return;

    try {
      await createWorkspaceTask(id, input);
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error));
    }

    setIsCreateOpen(false);

    await loadTasks();
    await refreshCounts();
  };

  // ==========================================
  // INLINE TASK UPDATE
  // ==========================================

  const handleTaskUpdate = async (taskId: string, updates: TaskUpdateInput) => {
    if (updatingTaskId) return;

    try {
      setUpdatingTaskId(taskId);
      setTaskError("");

      await updateTask(taskId, updates);

      if (
        statusFilter &&
        updates.status &&
        updates.status !== statusFilter &&
        tasks.length === 1 &&
        page > 1
      ) {
        setPage((current) => current - 1);
      } else {
        await loadTasks();
      }

      if (updates.status) {
        await refreshCounts();
      }
    } catch (error: unknown) {
      setTaskError(getErrorMessage(error));
    } finally {
      setUpdatingTaskId(null);
    }
  };

  // ==========================================
  // UPDATE TASK USING MODAL
  // ==========================================

  const handleEditTask = async (input: CreateTaskInput) => {
    if (!taskToEdit || !id) return;

    const { title, description, status, priority, assignee_id, due_date } =
      input;

    try {
      await updateTask(taskToEdit.id, {
        title,
        description,
        status,
        priority,
        assignee_id,
        due_date,
      });
    } catch (error: unknown) {
      throw new Error(getErrorMessage(error));
    }

    setTaskToEdit(null);

    if (
      statusFilter &&
      status &&
      status !== statusFilter &&
      tasks.length === 1 &&
      page > 1
    ) {
      setPage((current) => current - 1);
    } else {
      await loadTasks();
    }

    await refreshCounts();
  };

  // ==========================================
  // DELETE TASK
  // ==========================================

  const handleDeleteTask = async () => {
    if (!taskToDelete || !id) return;

    await deleteTask(taskToDelete.id);

    setTaskToDelete(null);

    if (tasks.length === 1 && page > 1) {
      setPage((current) => current - 1);
    } else {
      await loadTasks();
    }

    await refreshCounts();
  };

  // ==========================================
  // CHANGE TAB
  // ==========================================

  const changeTab = (tab: Tab) => {
    setActiveTab(tab);
    setPage(1);
    setSearch("");
    setStatusFilter("");
  };

  // ==========================================
  // LOADING WORKSPACE
  // ==========================================

  if (isLoading) {
    return (
      <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <div className="h-20 animate-pulse rounded-2xl bg-muted-surface" />

        <div className="h-12 animate-pulse rounded-xl bg-muted-surface" />

        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[1, 2, 3, 4].map((item) => (
            <div
              key={item}
              className="h-28 animate-pulse rounded-2xl bg-muted-surface"
            />
          ))}
        </div>
      </div>
    );
  }

  // ==========================================
  // WORKSPACE ERROR
  // ==========================================

  if (pageError || !workspace) {
    return (
      <div className="px-4 py-8 sm:px-6 lg:px-8">
        <div
          role="alert"
          className="rounded-2xl border border-error/20 bg-error-bg p-6 text-center"
        >
          <p className="text-sm text-error">
            {pageError || "Workspace not found."}
          </p>

          <button
            type="button"
            onClick={loadWorkspace}
            className="mt-4 rounded-xl bg-button-primary px-5 py-2.5 text-sm font-semibold text-text-inverse hover:bg-button-hover"
          >
            Try again
          </button>
        </div>
      </div>
    );
  }

  // ==========================================
  // MAIN UI
  // ==========================================

  return (
    <div className="space-y-6 px-4 py-6 sm:px-6 lg:px-8">
      {/* ================================== */}
      {/* WORKSPACE HEADER */}
      {/* ================================== */}

      <section className="flex flex-col justify-between gap-5 xl:flex-row xl:items-center">
        <div className="flex min-w-0 items-center gap-4">
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-in-review-bg text-in-review">
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="h-8 w-8"
            >
              <path d="m8 8-5 4 5 4" />
              <path d="m16 8 5 4-5 4" />
              <path d="m14 4-4 16" />
            </svg>
          </div>

          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="truncate text-2xl font-bold text-text-primary sm:text-[28px]">
                {workspace.name}
              </h1>

              <span
                className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                  workspace.role === "admin"
                    ? "bg-in-review-bg text-in-review"
                    : "bg-soft-mint text-primary"
                }`}
              >
                {workspace.role}
              </span>
            </div>

            <p className="mt-1 text-sm text-text-secondary">
              {workspace.description || "No workspace description."}
            </p>
          </div>
        </div>

        {/* Members Preview, Invite and Create Task */}

        <div className="flex flex-wrap items-center gap-3">
          {members.length > 0 && (
            <div
              className="flex items-center -space-x-2"
              aria-label={`${members.length} workspace members`}
            >
              {members.slice(0, 4).map((member) => (
                <MemberAvatar
                  key={member.id}
                  userId={member.id}
                  name={member.name}
                  avatarUrl={member.avatarUrl}
                  allUserIds={members.map((item) => item.id)}
                  size="sm"
                  className="ring-2 ring-surface"
                />
              ))}

              {members.length > 4 && (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-muted-surface text-[10px] font-semibold text-text-secondary ring-2 ring-surface">
                  +{members.length - 4}
                </span>
              )}
            </div>
          )}

          {/* Invite Members */}

          {workspace.role === "admin" && (
            <button
              type="button"
              onClick={() => setIsInviteOpen(true)}
              className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-border bg-surface px-4 text-sm font-semibold text-text-primary shadow-sm transition hover:bg-soft-mint"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-5 w-5"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />

                <circle cx="9" cy="7" r="4" />

                <path d="M19 8v6M16 11h6" />
              </svg>
              Invite Members
            </button>
          )}

          {/* Create Task */}

          <button
            type="button"
            onClick={() => setIsCreateOpen(true)}
            className="flex h-11 shrink-0 items-center justify-center gap-2 rounded-xl bg-button-primary px-5 text-sm font-semibold text-text-inverse shadow-sm transition hover:bg-button-hover"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
            >
              <path d="M12 5v14M5 12h14" />
            </svg>
            Create Task
          </button>
        </div>
      </section>

      {/* ================================== */}
      {/* WORKSPACE TABS */}
      {/* ================================== */}

      <nav className="flex gap-2 overflow-x-auto border-b border-divider">
        {/* Overview */}

        <button
          type="button"
          onClick={() => changeTab("overview")}
          className={`flex shrink-0 items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-semibold transition ${
            activeTab === "overview"
              ? "bg-button-primary text-text-inverse"
              : "text-text-secondary hover:bg-soft-mint hover:text-primary"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
          >
            <rect x="3" y="3" width="7" height="7" rx="1.5" />

            <rect x="14" y="3" width="7" height="7" rx="1.5" />

            <rect x="3" y="14" width="7" height="7" rx="1.5" />

            <rect x="14" y="14" width="7" height="7" rx="1.5" />
          </svg>
          Overview
        </button>

        {/* List */}

        <button
          type="button"
          onClick={() => changeTab("list")}
          className={`flex shrink-0 items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-semibold transition ${
            activeTab === "list"
              ? "bg-button-primary text-text-inverse"
              : "text-text-secondary hover:bg-soft-mint hover:text-primary"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
          >
            <path d="M9 6h12M9 12h12M9 18h12" />

            <circle cx="4" cy="6" r="1" />

            <circle cx="4" cy="12" r="1" />

            <circle cx="4" cy="18" r="1" />
          </svg>
          List
        </button>

        {/* Members */}

        <button
          type="button"
          onClick={() => changeTab("members")}
          className={`flex shrink-0 items-center gap-2 rounded-t-xl px-5 py-3 text-sm font-semibold transition ${
            activeTab === "members"
              ? "bg-button-primary text-text-inverse"
              : "text-text-secondary hover:bg-soft-mint hover:text-primary"
          }`}
        >
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            className="h-5 w-5"
          >
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />

            <circle cx="9" cy="7" r="4" />

            <path d="M22 21v-2a4 4 0 0 0-3-3.87" />

            <path d="M16 3.13a4 4 0 0 1 0 7.75" />
          </svg>
          Members
        </button>
      </nav>

      {/* ================================== */}
      {/* OVERVIEW */}
      {/* ================================== */}

      {activeTab === "overview" && (
        <>
          {/* Task Statistics */}

          <section className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <StatCard
              title="To Do"
              value={counts?.todo}
              icon="check"
              color="bg-todo-bg text-todo"
            />

            <StatCard
              title="In Progress"
              value={counts?.in_progress}
              icon="play"
              color="bg-in-progress-bg text-in-progress"
            />

            <StatCard
              title="In Review"
              value={counts?.in_review}
              icon="eye"
              color="bg-in-review-bg text-in-review"
            />

            <StatCard
              title="Done"
              value={counts?.done}
              icon="done"
              color="bg-done-bg text-done"
            />
          </section>

          {/* Recent Tasks */}

          <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-divider px-5 py-5">
              <h2 className="text-xl font-bold text-text-primary">
                Recent tasks
              </h2>

              <button
                type="button"
                onClick={() => changeTab("list")}
                className="text-sm font-semibold text-primary underline decoration-primary/30 underline-offset-4 hover:text-secondary"
              >
                View all tasks
              </button>
            </div>

            {taskError ? (
              <ErrorMessage message={taskError} onRetry={loadTasks} />
            ) : (
              <TaskTable
                tasks={tasks}
                members={members}
                isLoading={isTasksLoading}
                onTaskUpdate={handleTaskUpdate}
                updatingTaskId={updatingTaskId}
                onEdit={setTaskToEdit}
                onDelete={setTaskToDelete}
                compact
              />
            )}
          </section>
        </>
      )}

      {/* ================================== */}
      {/* LIST VIEW */}
      {/* ================================== */}

      {activeTab === "list" && (
        <section className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
          {/* List Header */}

          <div className="flex flex-col gap-4 border-b border-divider p-5 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <h2 className="text-xl font-bold text-text-primary">All tasks</h2>

              <p className="mt-1 text-sm text-text-secondary">
                {pagination?.total ?? 0} tasks in this workspace
              </p>
            </div>

            {/* Search and Filter */}

            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setPage(1);
                }}
                placeholder="Search tasks..."
                aria-label="Search tasks"
                className="h-11 rounded-xl border border-border bg-surface px-3 text-sm text-text-primary shadow-sm outline-none transition placeholder:text-text-muted hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10"
              />

              <div className="w-full sm:w-44">
                <CustomDropdown
                  value={statusFilter}
                  onChange={(value) => {
                    setStatusFilter(value as TaskStatus | "");
                    setPage(1);
                  }}
                  ariaLabel="Filter tasks by status"
                  options={[
                    {
                      value: "",
                      label: "All statuses",
                    },
                    {
                      value: "todo",
                      label: "To Do",
                    },
                    {
                      value: "in_progress",
                      label: "In Progress",
                    },
                    {
                      value: "in_review",
                      label: "In Review",
                    },
                    {
                      value: "done",
                      label: "Done",
                    },
                  ]}
                />
              </div>
            </div>
          </div>

          {/* Tasks Table */}

          {taskError ? (
            <ErrorMessage message={taskError} onRetry={loadTasks} />
          ) : (
            <>
              <TaskTable
                tasks={tasks}
                members={members}
                isLoading={isTasksLoading}
                onTaskUpdate={handleTaskUpdate}
                updatingTaskId={updatingTaskId}
                onEdit={setTaskToEdit}
                onDelete={setTaskToDelete}
              />

              {/* Pagination */}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-divider px-5 py-4">
                <p className="text-xs text-text-secondary">
                  Page {pagination?.page ?? 1} of {pagination?.totalPages ?? 0}
                </p>

                <div className="flex gap-2">
                  <button
                    type="button"
                    disabled={!pagination?.hasPreviousPage || isTasksLoading}
                    onClick={() => setPage((current) => current - 1)}
                    className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text-secondary transition hover:bg-soft-mint disabled:opacity-40"
                  >
                    Previous
                  </button>

                  <button
                    type="button"
                    disabled={!pagination?.hasNextPage || isTasksLoading}
                    onClick={() => setPage((current) => current + 1)}
                    className="rounded-lg border border-border px-4 py-2 text-xs font-semibold text-text-secondary transition hover:bg-soft-mint disabled:opacity-40"
                  >
                    Next
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      )}

      {/* ================================== */}
      {/* MEMBERS TAB */}
      {/* ================================== */}

      {activeTab === "members" && (
        <MembersSection
          workspaceId={workspace.id}
          isAdmin={workspace.role === "admin"}
          onInviteClick={() => setIsInviteOpen(true)}
          onMembersChanged={loadMembers}
        />
      )}

      {/* ================================== */}
      {/* CREATE TASK MODAL */}
      {/* ================================== */}

      {isCreateOpen && (
        <TaskCreateModal
          members={members}
          membersLoading={membersLoading}
          membersError={membersError}
          onClose={() => setIsCreateOpen(false)}
          onSubmit={handleCreateTask}
        />
      )}

      {/* ================================== */}
      {/* UPDATE TASK MODAL */}
      {/* ================================== */}

      {taskToEdit && (
        <TaskCreateModal
          key={taskToEdit.id}
          task={taskToEdit}
          members={members}
          membersLoading={membersLoading}
          membersError={membersError}
          onClose={() => setTaskToEdit(null)}
          onSubmit={handleEditTask}
        />
      )}

      {/* ================================== */}
      {/* DELETE TASK MODAL */}
      {/* ================================== */}

      {taskToDelete && (
        <DeleteTaskModal
          key={taskToDelete.id}
          task={taskToDelete}
          onClose={() => setTaskToDelete(null)}
          onConfirm={handleDeleteTask}
        />
      )}

      {/* ================================== */}
      {/* INVITE MEMBER MODAL */}
      {/* ================================== */}

      {isInviteOpen && (
        <InviteMemberModal
          workspaceId={workspace.id}
          onClose={() => setIsInviteOpen(false)}
        />
      )}
    </div>
  );
}

// ==========================================
// ERROR MESSAGE
// ==========================================

function ErrorMessage({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="p-6 text-sm text-error" role="alert">
      {message}

      <button
        type="button"
        onClick={onRetry}
        className="ml-3 font-semibold text-primary underline"
      >
        Retry
      </button>
    </div>
  );
}

// ==========================================
// STATISTICS CARD
// ==========================================

function StatCard({
  title,
  value,
  icon,
  color,
}: {
  title: string;
  value: number | undefined;
  icon: "check" | "play" | "eye" | "done";
  color: string;
}) {
  return (
    <div className="flex min-h-28 items-center gap-4 rounded-2xl border border-border bg-surface p-5 shadow-sm">
      <div
        className={`flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl ${color}`}
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-8 w-8"
        >
          {icon === "check" && (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12 3 3 5-6" />
            </>
          )}

          {icon === "play" && <path d="M7 4.5v15L20 12 7 4.5Z" />}

          {icon === "eye" && (
            <>
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />

              <circle cx="12" cy="12" r="3" />
            </>
          )}

          {icon === "done" && (
            <>
              <circle cx="12" cy="12" r="9" />
              <path d="m8 12 3 3 5-6" />
            </>
          )}
        </svg>
      </div>

      <div>
        <p className="text-sm font-medium text-text-secondary">{title}</p>

        <p className="mt-1 text-3xl font-bold text-text-primary">
          {value === undefined ? "—" : value}
        </p>
      </div>
    </div>
  );
}

// ==========================================
// TASK TABLE
// ==========================================

function TaskTable({
  tasks,
  members,
  isLoading,
  onTaskUpdate,
  updatingTaskId,
  onEdit,
  onDelete,
  compact = false,
}: {
  tasks: Task[];
  members: WorkspaceMemberPreview[];
  isLoading: boolean;
  onTaskUpdate: (id: string, updates: TaskUpdateInput) => Promise<void>;
  updatingTaskId: string | null;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
  compact?: boolean;
}) {
  // ==========================================
  // DROPDOWN OPTIONS
  // ==========================================

  const statusOptions = [
    {
      value: "todo",
      label: "To Do",
    },
    {
      value: "in_progress",
      label: "In Progress",
    },
    {
      value: "in_review",
      label: "In Review",
    },
    {
      value: "done",
      label: "Done",
    },
  ];

  const priorityOptions = [
    {
      value: "low",
      label: "Low",
    },
    {
      value: "medium",
      label: "Medium",
    },
    {
      value: "high",
      label: "High",
    },
  ];

  // ==========================================
  // LOADING
  // ==========================================

  if (isLoading) {
    return (
      <div className="space-y-3 p-5">
        {[1, 2, 3, 4].map((item) => (
          <div
            key={item}
            className="h-12 animate-pulse rounded-lg bg-muted-surface"
          />
        ))}
      </div>
    );
  }

  // ==========================================
  // EMPTY STATE
  // ==========================================

  if (tasks.length === 0) {
    return (
      <div className="px-5 py-12 text-center">
        <p className="font-semibold text-text-primary">No tasks found</p>

        <p className="mt-1 text-sm text-text-secondary">
          Create a task or adjust your search filters.
        </p>
      </div>
    );
  }

  // ==========================================
  // TABLE
  // ==========================================

  return (
    <div className="w-full overflow-x-auto">
      <table
        className={`w-full text-left ${
          compact ? "min-w-[680px]" : "min-w-[950px]"
        }`}
      >
        {/* TABLE HEADER */}

        <thead>
          <tr className="bg-surface-alt text-xs font-semibold text-text-secondary">
            <th className="px-5 py-3">Task</th>

            <th className="px-5 py-3">Assignee</th>

            <th className="px-5 py-3">Status</th>

            {!compact && <th className="px-5 py-3">Priority</th>}

            <th className="px-5 py-3">Updated</th>

            {!compact && <th className="px-5 py-3 text-right">Actions</th>}
          </tr>
        </thead>

        {/* TABLE BODY */}

        <tbody>
          {tasks.map((task) => {
            const member = members.find((item) => item.id === task.assignee_id);

            const assigneeName = getUserName(
              task.assignee,
              task.assignee_id,
              members,
            );

            const avatarColor = task.assignee_id
              ? getAvatarColor(task.assignee_id, members)
              : AVATAR_COLORS[1];

            const avatarUrl =
              task.assignee?.avatar_url || member?.avatarUrl || null;

            const statusConfig = STATUS_CONFIG[task.status];

            const priorityConfig = PRIORITY_CONFIG[task.priority];

            return (
              <tr
                key={task.id}
                className="border-t border-divider transition hover:bg-background/70"
              >
                {/* ================================== */}
                {/* TASK TITLE */}
                {/* ================================== */}

                <td className="max-w-[300px] px-5 py-4">
                  <p
                    title={task.title}
                    className="truncate text-sm font-semibold text-text-primary"
                  >
                    {task.title}
                  </p>

                  {!compact && task.due_date && (
                    <p className="mt-1 text-xs text-text-muted">
                      Due {formatDate(task.due_date)}
                    </p>
                  )}
                </td>

                {/* ================================== */}
                {/* ASSIGNEE - READ ONLY IN TABLE */}
                {/* ================================== */}

                <td className="min-w-[190px] px-5 py-4">
                  <div className="flex items-center gap-2.5">
                    {/* Avatar and Colored Ring */}

                    <div
                      title={assigneeName}
                      className={`flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full text-[10px] font-semibold text-text-inverse ring-2 ring-offset-2 ring-offset-surface ${avatarColor.background} ${avatarColor.ring}`}
                    >
                      {avatarUrl ? (
                        <img
                          src={avatarUrl}
                          alt={assigneeName}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        getInitials(assigneeName)
                      )}
                    </div>

                    {/* Assignee Name */}

                    <span
                      title={assigneeName}
                      className="truncate text-xs font-medium text-text-secondary"
                    >
                      {assigneeName}
                    </span>
                  </div>
                </td>

                {/* ================================== */}
                {/* STATUS */}
                {/* ================================== */}

                <td className="min-w-[160px] px-5 py-4">
                  {compact ? (
                    /* Recent Tasks - Read Only */

                    <span
                      className={`inline-flex whitespace-nowrap rounded-full px-3 py-1.5 text-xs font-semibold ${statusConfig.badge}`}
                    >
                      {statusConfig.label}
                    </span>
                  ) : (
                    /* All Tasks - Editable */

                    <div className="w-36">
                      <CustomDropdown
                        value={task.status}
                        onChange={(value) => {
                          void onTaskUpdate(task.id, {
                            status: value as TaskStatus,
                          });
                        }}
                        disabled={!!updatingTaskId}
                        ariaLabel={`Change status of ${task.title}`}
                        className={`!h-9 !border-transparent !shadow-none ${statusConfig.dropdown}`}
                        options={statusOptions}
                      />
                    </div>
                  )}
                </td>

                {/* ================================== */}
                {/* PRIORITY */}
                {/* ================================== */}

                {!compact && (
                  <td className="min-w-[140px] px-5 py-4">
                    <div className="w-28">
                      <CustomDropdown
                        value={task.priority}
                        onChange={(value) => {
                          void onTaskUpdate(task.id, {
                            priority: value as TaskPriority,
                          });
                        }}
                        disabled={!!updatingTaskId}
                        ariaLabel={`Change priority of ${task.title}`}
                        className={`!h-9 !border-transparent !shadow-none ${priorityConfig.dropdown}`}
                        options={priorityOptions}
                      />
                    </div>
                  </td>
                )}

                {/* ================================== */}
                {/* UPDATED */}
                {/* ================================== */}

                <td className="whitespace-nowrap px-5 py-4 text-xs text-text-secondary">
                  {formatRelativeDate(task.updated_at)}
                </td>

                {/* ================================== */}
                {/* ACTIONS */}
                {/* ================================== */}

                {!compact && (
                  <td className="px-5 py-4">
                    <div className="flex items-center justify-end gap-2">
                      {/* Update Task */}

                      <button
                        type="button"
                        disabled={!!updatingTaskId}
                        onClick={() => onEdit(task)}
                        title="Update task"
                        aria-label={`Update ${task.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-soft-mint text-primary transition hover:bg-surface-alt disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                        >
                          <path d="m16 3 5 5-12 12-6 1 1-6L16 3ZM14 5l5 5" />
                        </svg>
                      </button>

                      {/* Delete Task */}

                      <button
                        type="button"
                        disabled={!!updatingTaskId}
                        onClick={() => onDelete(task)}
                        title="Delete task"
                        aria-label={`Delete ${task.title}`}
                        className="flex h-9 w-9 items-center justify-center rounded-lg bg-error-bg text-error transition hover:bg-error/15 disabled:opacity-50"
                      >
                        <svg
                          viewBox="0 0 24 24"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="1.8"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          className="h-4 w-4"
                        >
                          <path d="M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7" />
                        </svg>
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default WorkspaceDetailsPage;
