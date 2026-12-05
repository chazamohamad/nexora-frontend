import { useState, type FormEvent } from "react";

import type { Workspace } from "../../models/workspace.model";
import { getErrorMessage } from "../../utils/api-error";

type Props = {
  workspace: Workspace | null;
  onClose: () => void;
  onSubmit: (values: { name: string; description: string }) => Promise<void>;
};

function WorkspaceFormModal({ workspace, onClose, onSubmit }: Props) {
  const isEdit = workspace !== null;

  const [name, setName] = useState(workspace?.name ?? "");
  const [description, setDescription] = useState(workspace?.description ?? "");
  const [error, setError] = useState("");
  const [isSaving, setIsSaving] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    const trimmedName = name.trim();
    if (!trimmedName) return setError("Workspace name is required.");
    if (trimmedName.length > 200)
      return setError("Workspace name cannot exceed 200 characters.");
    if (description.length > 5000)
      return setError("Description cannot exceed 5000 characters.");

    setIsSaving(true);
    try {
      await onSubmit({ name: trimmedName, description: description.trim() });
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      setIsSaving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-primary-dark/60 p-4"
      onClick={isSaving ? undefined : onClose}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-surface p-6 shadow-xl"
      >
        <h2 className="text-lg font-bold text-text-primary">
          {isEdit ? "Edit Workspace" : "Create Workspace"}
        </h2>

        <div className="mt-5 space-y-4">
          <div>
            <label
              htmlFor="ws-name"
              className="mb-1.5 block text-[13px] font-medium text-text-primary"
            >
              Name
            </label>
            <input
              id="ws-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              disabled={isSaving}
              autoFocus
              placeholder="e.g. Development Team"
              className="h-10 w-full rounded-xl border border-border bg-surface px-3 text-[13px] outline-none focus:border-primary-action focus:ring-2 focus:ring-primary/10"
            />
          </div>

          <div>
            <label
              htmlFor="ws-desc"
              className="mb-1.5 block text-[13px] font-medium text-text-primary"
            >
              Description <span className="text-text-muted">(optional)</span>
            </label>
            <textarea
              id="ws-desc"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              disabled={isSaving}
              rows={3}
              placeholder="What is this workspace for?"
              className="w-full resize-none rounded-xl border border-border bg-surface px-3 py-2 text-[13px] outline-none focus:border-primary-action focus:ring-2 focus:ring-primary/10"
            />
          </div>

          {error && (
            <div
              role="alert"
              className="rounded-lg border border-error/20 bg-error-bg px-3 py-2.5 text-xs text-error"
            >
              {error}
            </div>
          )}
        </div>

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="h-10 rounded-xl bg-button-secondary px-4 text-[13px] font-medium text-primary hover:opacity-80 disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={isSaving}
            className="h-10 rounded-xl bg-button-primary px-5 text-[13px] font-semibold text-text-inverse hover:bg-button-hover disabled:opacity-60"
          >
            {isSaving ? "Saving..." : isEdit ? "Save changes" : "Create"}
          </button>
        </div>
      </form>
    </div>
  );
}

export default WorkspaceFormModal;
