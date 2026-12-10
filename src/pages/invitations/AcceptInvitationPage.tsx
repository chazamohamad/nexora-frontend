import { useEffect, useState } from "react";
import { Link, useNavigate, useSearchParams } from "react-router";

import type { AcceptInvitationResult } from "../../models/invitation.model";
import { setActiveWorkspaceId } from "../../redux/store/activeWorkspaceSlice";
import { useAppDispatch } from "../../redux/store/hooks";
import { acceptInvitation } from "../../services/invitation.service";
import { parseApiError } from "../../services/member.service";
import type { ParsedApiError } from "../../services/member.service";
import { isAuthenticated } from "../../utils/session-storage";

// 32 random bytes encoded as base64url = exactly 43 characters
const TOKEN_PATTERN = /^[A-Za-z0-9_-]{43}$/;

function getFriendlyMessage(error: ParsedApiError) {
  switch (error.status) {
    case 403:
      return "This invitation was issued to a different email address. Please sign in with the invited account to accept it.";

    case 404:
      return "This invitation link is invalid.";

    default:
      // 410 (expired, revoked or already used), 409 (already a member)
      // and other errors already have a clear message from the backend.
      return error.message;
  }
}

function AcceptInvitationPage() {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();

  const token = searchParams.get("token")?.trim() ?? "";
  const isTokenValid = TOKEN_PATTERN.test(token);
  const isLoggedIn = isAuthenticated();

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<ParsedApiError | null>(null);
  const [result, setResult] = useState<AcceptInvitationResult | null>(null);

  // After a successful acceptance, open the workspace automatically
  useEffect(() => {
    if (!result) return;

    const timer = window.setTimeout(() => {
      navigate(`/workspaces/${result.workspace_id}`, { replace: true });
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [result, navigate]);

  const handleAccept = async () => {
    if (isSubmitting || !isTokenValid) return;

    setIsSubmitting(true);
    setError(null);

    try {
      const accepted = await acceptInvitation({ token });

      dispatch(setActiveWorkspaceId(accepted.workspace_id));
      setResult(accepted);
    } catch (err: unknown) {
      setError(parseApiError(err));
    } finally {
      setIsSubmitting(false);
    }
  };

  const isAlreadyMember = error?.status === 409;
  const showErrorIcon = !isTokenValid || Boolean(error);

  const primaryLink =
    "inline-flex h-11 items-center justify-center rounded-xl bg-button-primary px-5 text-sm font-semibold text-text-inverse transition hover:bg-button-hover";

  const secondaryLink =
    "inline-flex h-11 items-center justify-center rounded-xl border border-border px-5 text-sm font-semibold text-text-secondary transition hover:bg-soft-mint";

  return (
    <main className="flex min-h-screen items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-8 text-center shadow-sm">
        {/* ICON */}

        <div
          className={`mx-auto flex h-16 w-16 items-center justify-center rounded-2xl ${
            result
              ? "bg-success-bg text-success"
              : showErrorIcon
                ? "bg-error-bg text-error"
                : "bg-soft-mint text-primary"
          }`}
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
            {result ? (
              <path d="m5 13 4 4L19 7" />
            ) : showErrorIcon ? (
              <>
                <circle cx="12" cy="12" r="9" />
                <path d="M12 8v5M12 16.5v.01" />
              </>
            ) : (
              <>
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M19 8v6M16 11h6" />
              </>
            )}
          </svg>
        </div>

        {!isTokenValid ? (
          /* INVALID LINK */

          <>
            <h1 className="mt-5 text-xl font-bold text-text-primary">
              Invalid invitation link
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              This link is incomplete or damaged. Please ask the workspace admin
              to send you a new invitation.
            </p>

            <div className="mt-6">
              <Link to="/workspaces" className={secondaryLink}>
                Go to workspaces
              </Link>
            </div>
          </>
        ) : result ? (
          /* SUCCESS */

          <>
            <h1 className="mt-5 text-xl font-bold text-text-primary">
              Invitation accepted
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              You joined the workspace as{" "}
              <span className="font-semibold capitalize text-text-primary">
                {result.role}
              </span>
              . Taking you there now...
            </p>

            <div className="mt-6">
              <Link
                to={`/workspaces/${result.workspace_id}`}
                replace
                className={primaryLink}
              >
                Open workspace
              </Link>
            </div>
          </>
        ) : !isLoggedIn ? (
          /* NOT SIGNED IN */

          <>
            <h1 className="mt-5 text-xl font-bold text-text-primary">
              Sign in to accept your invitation
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              Please sign in with the account that was invited. After signing
              in, open this invitation link again to join the workspace.
            </p>

            <div className="mt-6">
              <Link to="/login" className={primaryLink}>
                Sign in
              </Link>
            </div>
          </>
        ) : (
          /* READY / ERROR */

          <>
            <h1 className="mt-5 text-xl font-bold text-text-primary">
              You have been invited
            </h1>

            <p className="mt-2 text-sm text-text-secondary">
              Accept this invitation to join the workspace and start
              collaborating with the team.
            </p>

            {error && (
              <p
                role="alert"
                className="mt-5 rounded-xl bg-error-bg p-3 text-left text-sm text-error"
              >
                {getFriendlyMessage(error)}
              </p>
            )}

            <div className="mt-6 flex flex-col gap-3 sm:flex-row sm:justify-center">
              {isAlreadyMember ? (
                <Link to="/workspaces" className={primaryLink}>
                  Go to workspaces
                </Link>
              ) : (
                <>
                  <Link to="/workspaces" className={secondaryLink}>
                    Not now
                  </Link>

                  <button
                    type="button"
                    onClick={() => void handleAccept()}
                    disabled={isSubmitting}
                    className="h-11 rounded-xl bg-button-primary px-5 text-sm font-semibold text-text-inverse transition hover:bg-button-hover disabled:opacity-60"
                  >
                    {isSubmitting ? "Accepting..." : "Accept invitation"}
                  </button>
                </>
              )}
            </div>
          </>
        )}
      </div>
    </main>
  );
}

export default AcceptInvitationPage;