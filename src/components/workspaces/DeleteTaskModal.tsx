import { useState } from "react";

import type { Task } from "../../models/task.model";
import { getErrorMessage } from "../../utils/api-error";

type Props = {
  task: Task;
  onClose: () => void;
  onConfirm: () => Promise<void>;
};

function DeleteTaskModal({ task, onClose, onConfirm }: Props) {
  const [error, setError] = useState("");
  const [isDeleting, setIsDeleting] = useState(false);

  const handleConfirm = async () => {
    setError("");
    setIsDeleting(true);

    try {
      await onConfirm();
    } catch (err: unknown) {
      setError(getErrorMessage(err));
      setIsDeleting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center bg-primary-dark/60 p-4 backdrop-blur-sm"
      onClick={isDeleting ? undefined : onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="delete-task-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
      >
        <h2
          id="delete-task-title"
          className="text-lg font-bold text-text-primary"
        >
          Delete task?
        </h2>

        <p className="mt-3 text-sm text-text-secondary">
          You are about to delete{" "}
          <strong className="text-text-primary">{task.title}</strong>. This
          cannot be undone.
        </p>

        {error && (
          <div
            role="alert"
            className="mt-4 rounded-lg border border-error/20 bg-error-bg px-3 py-2.5 text-xs text-error"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={isDeleting}
            className="h-10 rounded-xl bg-button-secondary px-4 text-[13px] font-medium text-primary hover:opacity-80 disabled:opacity-60"
          >
            Cancel
          </button>

          <button
            type="button"
            onClick={handleConfirm}
            disabled={isDeleting}
            className="h-10 rounded-xl bg-button-danger px-5 text-[13px] font-semibold text-text-inverse hover:opacity-90 disabled:opacity-60"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default DeleteTaskModal;
