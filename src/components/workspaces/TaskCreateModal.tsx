import { useState, type FormEvent } from "react";

import type { CreateTaskInput, TaskPriority } from "../../models/task.model";

import type { WorkspaceAssignee } from "../../services/workspace.service";

import CustomDropdown from "../common/CustomDropdown";
import CustomDatePicker from "../common/CustomDatePicker";

interface Props {
  members: WorkspaceAssignee[];
  membersLoading: boolean;
  membersError: string;
  onClose: () => void;
  onSubmit: (input: CreateTaskInput) => Promise<void>;
}

function TaskCreateModal({
  members,
  membersLoading,
  membersError,
  onClose,
  onSubmit,
}: Props) {
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [priority, setPriority] = useState<TaskPriority>("medium");
  const [assigneeId, setAssigneeId] = useState("");
  const [dueDate, setDueDate] = useState("");

  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  // ==========================================
  // SUBMIT FORM
  // ==========================================

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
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
        status: "todo",
        priority,
        assignee_id: assigneeId || null,
        due_date: dueDate || null,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to create task.");
    } finally {
      setSaving(false);
    }
  };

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
        className="w-full max-w-lg rounded-2xl border border-border bg-surface p-6 shadow-2xl"
      >
        {/* Header */}

        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-bold text-text-primary">Create Task</h2>

            <p className="mt-1 text-xs text-text-secondary">
              Add a new task to your workspace.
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

          {/* Assignee */}

          <div>
            <label className="mb-1.5 block text-[13px] font-semibold text-text-primary">
              Assignee
            </label>

            <CustomDropdown
              value={assigneeId}
              onChange={setAssigneeId}
              placeholder="Select a member"
              disabled={saving || membersLoading || !!membersError}
              ariaLabel="Select task assignee"
              options={[
                {
                  value: "",
                  label: "Unassigned",
                },
                ...members.map((member) => ({
                  value: member.id,
                  label: member.name,
                })),
              ]}
            />

            {membersLoading && (
              <p className="mt-1.5 text-xs text-text-muted">
                Loading workspace members...
              </p>
            )}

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
                  { value: "low", label: "Low" },
                  { value: "medium", label: "Medium" },
                  { value: "high", label: "High" },
                ]}
              />
            </div>

            {/* Due Date - Custom Calendar */}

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

          {/* Initial Status */}

          <div className="flex items-center justify-between rounded-xl bg-soft-mint/60 px-3 py-3">
            <span className="text-xs font-medium text-text-secondary">
              Initial task status
            </span>

            <span className="rounded-full bg-todo-bg px-3 py-1 text-[11px] font-semibold text-todo">
              To Do
            </span>
          </div>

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
            {saving ? "Creating..." : "Create Task"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default TaskCreateModal;
