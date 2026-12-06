import { useState, type FormEvent } from "react";

import type {
  CreateTaskInput,
  TaskPriority,
  Task,
  TaskStatus,
} from "../../models/task.model";

import type { WorkspaceAssignee } from "../../services/workspace.service";

import CustomDropdown from "../common/CustomDropdown";
import CustomDatePicker from "../common/CustomDatePicker";

interface Props {
  task?: Task;
  members: WorkspaceAssignee[];
  membersLoading: boolean;
  membersError: string;
  onClose: () => void;
  onSubmit: (input: CreateTaskInput) => Promise<void>;
}

function TaskCreateModal({
  task,
  members,
  membersLoading,
  membersError,
  onClose,
  onSubmit,
}: Props) {
  const isEdit = !!task;

  const [title, setTitle] = useState(task?.title ?? "");

  const [description, setDescription] = useState(task?.description ?? "");

  const [priority, setPriority] = useState<TaskPriority>(
    task?.priority ?? "medium",
  );

  const [assigneeId, setAssigneeId] = useState(task?.assignee_id ?? "");

  const [status, setStatus] = useState<TaskStatus>(task?.status ?? "todo");

  const [dueDate, setDueDate] = useState(task?.due_date?.slice(0, 10) ?? "");

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // ==========================================
  // SUBMIT FORM
  // ==========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (saving || membersLoading) return;

    setError("");

    if (!title.trim()) {
      setError("Task title is required.");
      return;
    }

    if (title.trim().length > 200) {
      setError("Task title cannot exceed 200 characters.");
      return;
    }

    if (description.length > 5000) {
      setError("Description cannot exceed 5000 characters.");
      return;
    }

    setSaving(true);

    try {
      await onSubmit({
        title: title.trim(),
        description: description.trim() || null,
        status,
        priority,
        assignee_id: assigneeId || null,
        due_date: dueDate || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to save task.");
    } finally {
      setSaving(false);
    }
  };

  // ==========================================
  // ASSIGNEE OPTIONS
  // ==========================================

  const assigneeOptions = [
    {
      value: "",
      label: "Unassigned",
    },
    ...members.map((member) => ({
      value: member.id,
      label: member.name,
    })),
  ];

  // ==========================================
  // UI
  // ==========================================

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-primary-dark/60 p-4 backdrop-blur-sm"
      onClick={saving ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-modal="true"
        aria-labelledby="task-form-title"
        className="max-h-[calc(100dvh-2rem)] w-full max-w-lg overflow-y-auto rounded-2xl border border-border bg-surface p-6 shadow-2xl"
      >
        {/* Header */}

        <div className="flex items-center justify-between">
          <div>
            <h2
              id="task-form-title"
              className="text-xl font-bold text-text-primary"
            >
              {isEdit ? "Update Task" : "Create Task"}
            </h2>

            <p className="mt-1 text-xs text-text-secondary">
              {isEdit
                ? "Edit the details of this task."
                : "Add a new task to your workspace."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Close modal"
            className="flex h-9 w-9 items-center justify-center rounded-xl text-text-muted transition hover:bg-soft-mint hover:text-primary"
          >
            ×
          </button>
        </div>

        <div className="mt-6 space-y-4">
          {/* Task Title */}

          <div>
            <label
              htmlFor="task-title"
              className="mb-1.5 block text-[13px] font-semibold text-text-primary"
            >
              Task title <span className="text-error">*</span>
            </label>

            <input
              id="task-title"
              autoFocus
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Enter task title"
              disabled={saving}
              maxLength={200}
              className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-text-primary shadow-sm outline-none transition placeholder:text-text-muted hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
            />
          </div>

          {/* Description */}

          <div>
            <label
              htmlFor="task-description"
              className="mb-1.5 block text-[13px] font-semibold text-text-primary"
            >
              Description
            </label>

            <textarea
              id="task-description"
              value={description}
              onChange={(event) => setDescription(event.target.value)}
              placeholder="Describe the task..."
              rows={3}
              maxLength={5000}
              disabled={saving}
              className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2.5 text-sm text-text-primary shadow-sm outline-none transition placeholder:text-text-muted hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10 disabled:opacity-60"
            />
          </div>

          {/* Assignee - Editable in Create and Update */}

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-text-primary">
              Assignee
            </label>

            <CustomDropdown
              value={assigneeId}
              onChange={setAssigneeId}
              placeholder={
                membersLoading ? "Loading members..." : "Select a member"
              }
              disabled={saving || membersLoading || !!membersError}
              ariaLabel="Select task assignee"
              options={assigneeOptions}
            />

            {membersError && (
              <p role="alert" className="mt-1.5 text-xs text-error">
                {membersError}
              </p>
            )}

            {!membersLoading && !membersError && members.length === 0 && (
              <p className="mt-1.5 text-xs text-text-muted">
                No workspace members available.
              </p>
            )}
          </div>

          {/* Priority and Due Date */}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Priority */}

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-text-primary">
                Priority
              </label>

              <CustomDropdown
                value={priority}
                onChange={(value) => setPriority(value as TaskPriority)}
                ariaLabel="Select task priority"
                disabled={saving}
                options={[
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
                ]}
              />
            </div>

            {/* Due Date */}

            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-text-primary">
                Due date
              </label>

              <CustomDatePicker
                value={dueDate}
                onChange={setDueDate}
                placeholder="mm/dd/yyyy"
                disabled={saving}
              />
            </div>
          </div>

          {/* Status */}

          {isEdit ? (
            <div>
              <label className="mb-1.5 block text-[13px] font-semibold text-text-primary">
                Status
              </label>

              <CustomDropdown
                value={status}
                onChange={(value) => setStatus(value as TaskStatus)}
                disabled={saving}
                ariaLabel="Select task status"
                options={[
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
          ) : (
            <div className="flex items-center justify-between rounded-xl bg-soft-mint/60 px-3 py-3">
              <span className="text-xs font-medium text-text-secondary">
                Initial task status
              </span>

              <span className="rounded-full bg-todo-bg px-3 py-1 text-[11px] font-semibold text-todo">
                To Do
              </span>
            </div>
          )}

          {/* Error */}

          {error && (
            <div
              role="alert"
              className="rounded-xl border border-error/20 bg-error-bg px-3 py-2.5 text-sm text-error"
            >
              {error}
            </div>
          )}
        </div>

        {/* Footer */}

        <div className="mt-7 flex justify-end gap-3 border-t border-divider pt-5">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-10 rounded-xl border border-border bg-surface px-5 text-sm font-semibold text-text-secondary transition hover:bg-surface-alt disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={saving || membersLoading}
            className="flex h-10 items-center gap-2 rounded-xl bg-button-primary px-5 text-sm font-semibold text-text-inverse shadow-sm transition hover:bg-button-hover disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving
              ? isEdit
                ? "Saving..."
                : "Creating..."
              : isEdit
                ? "Save changes"
                : "Create Task"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default TaskCreateModal;
