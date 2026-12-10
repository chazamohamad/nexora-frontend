import { useEffect, useState } from "react";
import type { FormEvent } from "react";

import type { CreateInvitationResult } from "../../models/invitation.model";
import type { WorkspaceRole } from "../../models/member.model";
import { createInvitation } from "../../services/invitation.service";
import { parseApiError } from "../../services/member.service";

interface InviteMemberModalProps {
  workspaceId: string;
  onClose: () => void;
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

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

function InviteMemberModal({ workspaceId, onClose }: InviteMemberModalProps) {
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<WorkspaceRole>("contributor");
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [result, setResult] = useState<CreateInvitationResult | null>(null);
  const [copied, setCopied] = useState(false);

    // Escape and clicking outside must not close the modal while submitting,
  // or after the link is created (it is shown only once).
  // In that case the user closes it explicitly with "Done".
  const canDismiss = !isSubmitting && !result;

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && canDismiss) onClose();
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [onClose, canDismiss]);

  const inviteLink = result
    ? `${window.location.origin}/invitations/accept?token=${result.token}`
    : "";

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    const trimmedEmail = email.trim();

    if (!EMAIL_PATTERN.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsSubmitting(true);
    setError("");

    try {
      const created = await createInvitation(workspaceId, {
        email: trimmedEmail,
        role,
      });

      setResult(created);
        } catch (err: unknown) {
      setError(parseApiError(err).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError("Could not copy automatically. Please copy the link manually.");
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/40 p-4"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="invite-member-title"
        className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        {/* HEADER */}

        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="invite-member-title"
              className="text-xl font-bold text-text-primary"
            >
              {result ? "Invitation created" : "Invite member"}
            </h2>

            <p className="mt-1 text-sm text-text-secondary">
              {result
                ? `Share this link with ${result.invitation.email}.`
                : "Invite someone who already has a Nexora account."}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="rounded-lg p-1.5 text-text-muted transition hover:bg-soft-mint hover:text-primary"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              className="h-5 w-5"
            >
              <path d="M6 6l12 12M18 6 6 18" />
            </svg>
          </button>
        </div>

        {/* SUCCESS: INVITE LINK (shown once) */}

        {result ? (
          <div className="mt-5 space-y-4">
            <div className="flex gap-2">
              <input
                readOnly
                value={inviteLink}
                aria-label="Invitation link"
                onFocus={(event) => event.currentTarget.select()}
                className="h-11 min-w-0 flex-1 rounded-xl border border-border bg-background px-3 text-xs text-text-primary outline-none"
              />

              <button
                type="button"
                onClick={handleCopy}
                className="h-11 shrink-0 rounded-xl bg-button-primary px-4 text-sm font-semibold text-text-inverse transition hover:bg-button-hover"
              >
                {copied ? "Copied" : "Copy"}
              </button>
            </div>

            <div className="rounded-xl bg-warning-bg p-3 text-xs text-warning">
              This link is shown only once and cannot be retrieved later. It
              expires on {formatDate(result.invitation.expires_at)}.
            </div>

            {error && (
              <p role="alert" className="text-sm text-error">
                {error}
              </p>
            )}

            <div className="flex justify-end">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-border px-5 text-sm font-semibold text-text-secondary transition hover:bg-soft-mint"
              >
                Done
              </button>
            </div>
          </div>
        ) : (
          /* FORM */

          <form onSubmit={handleSubmit} className="mt-5 space-y-4">
            <div>
              <label
                htmlFor="invite-email"
                className="mb-1.5 block text-sm font-semibold text-text-primary"
              >
                Email address
              </label>

              <input
                id="invite-email"
                type="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                placeholder="name@example.com"
                autoFocus
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-text-primary outline-none transition placeholder:text-text-muted hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10"
              />
            </div>

            <div>
              <label
                htmlFor="invite-role"
                className="mb-1.5 block text-sm font-semibold text-text-primary"
              >
                Role
              </label>

              <select
                id="invite-role"
                value={role}
                onChange={(event) => setRole(event.target.value as WorkspaceRole)}
                className="h-11 w-full rounded-xl border border-border bg-surface px-3 text-sm text-text-primary outline-none transition hover:border-primary-action focus:border-primary-action focus:ring-2 focus:ring-primary/10"
              >
                <option value="contributor">Contributor</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            {error && (
              <p role="alert" className="rounded-xl bg-error-bg p-3 text-sm text-error">
                {error}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-11 rounded-xl border border-border px-5 text-sm font-semibold text-text-secondary transition hover:bg-soft-mint"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="h-11 rounded-xl bg-button-primary px-5 text-sm font-semibold text-text-inverse transition hover:bg-button-hover disabled:opacity-60"
              >
                {isSubmitting ? "Sending..." : "Create invitation"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default InviteMemberModal;