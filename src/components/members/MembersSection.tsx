import { useEffect, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";

import MemberAvatar from "./MemberAvatar";
import { getAuthData } from "../../utils/session-storage";

import { useWorkspaceMembers } from "../../hooks/useWorkspaceMembers";
import type { WorkspaceMember, WorkspaceRole } from "../../models/member.model";
import {
  parseApiError,
  removeMember,
  updateMemberRole,
} from "../../services/member.service";

// ==========================================
// TYPES
// ==========================================

interface MembersSectionProps {
  workspaceId: string;
  isAdmin: boolean;
  
  onInviteClick: () => void;
  onMembersChanged: () => void;
}

type Banner = { type: "success" | "error"; text: string } | null;

// ==========================================
// HELPERS
// ==========================================

function getMemberName(member: WorkspaceMember) {
  return (
    member.profile?.full_name ||
    member.profile?.username ||
    "Workspace member"
  );
}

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

// ==========================================
// ROW ACTIONS MENU
// ==========================================

interface MenuPosition {
  right: number;
  top?: number;
  bottom?: number;
}

function MemberActionsMenu({
  member,
  isLastAdmin,
  isBusy,
  onChangeRole,
  onRemove,
}: {
  member: WorkspaceMember;
  isLastAdmin: boolean;
  isBusy: boolean;
  onChangeRole: (role: WorkspaceRole) => void;
  onRemove: () => void;
}) {
  const [position, setPosition] = useState<MenuPosition | null>(null);

  const isOpen = position !== null;
  const nextRole: WorkspaceRole =
    member.role === "admin" ? "contributor" : "admin";

  // The last admin can't be demoted or removed
  const isBlocked = member.role === "admin" && isLastAdmin;

  useEffect(() => {
    if (!isOpen) return;

    const close = () => setPosition(null);

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") close();
    };

    window.addEventListener("scroll", close, true);
    window.addEventListener("resize", close);
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      window.removeEventListener("scroll", close, true);
      window.removeEventListener("resize", close);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [isOpen]);

  const toggleMenu = (event: ReactMouseEvent<HTMLButtonElement>) => {
    if (isOpen) {
      setPosition(null);
      return;
    }

    // Fixed positioning so the menu is never clipped by the table container
    const rect = event.currentTarget.getBoundingClientRect();
    const right = window.innerWidth - rect.right;
    const opensUpwards = rect.bottom + 150 > window.innerHeight;

    setPosition(
      opensUpwards
        ? { right, bottom: window.innerHeight - rect.top + 4 }
        : { right, top: rect.bottom + 4 },
    );
  };

  const itemClass =
    "flex w-full items-center px-4 py-2.5 text-left text-sm transition disabled:cursor-not-allowed disabled:opacity-50";

  return (
    <>
      <button
        type="button"
        onClick={toggleMenu}
        disabled={isBusy}
        aria-label={`Actions for ${getMemberName(member)}`}
        aria-haspopup="menu"
        aria-expanded={isOpen}
        className="rounded-lg p-2 text-text-muted transition hover:bg-soft-mint hover:text-primary disabled:opacity-40"
      >
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-5 w-5">
          <circle cx="5" cy="12" r="1.6" />
          <circle cx="12" cy="12" r="1.6" />
          <circle cx="19" cy="12" r="1.6" />
        </svg>
      </button>

      {isOpen && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setPosition(null)}
          />

          <div
            role="menu"
            style={position}
            className="fixed z-50 w-52 overflow-hidden rounded-xl border border-border bg-surface shadow-lg"
          >
            <button
              type="button"
              role="menuitem"
              disabled={isBlocked}
              title={
                isBlocked
                  ? "A workspace must keep at least one admin"
                  : undefined
              }
              onClick={() => {
                setPosition(null);
                onChangeRole(nextRole);
              }}
              className={`${itemClass} text-text-primary hover:bg-soft-mint`}
            >
              {nextRole === "admin" ? "Make admin" : "Make contributor"}
            </button>

            <button
              type="button"
              role="menuitem"
              disabled={isBlocked}
              title={
                isBlocked
                  ? "A workspace must keep at least one admin"
                  : undefined
              }
              onClick={() => {
                setPosition(null);
                onRemove();
              }}
              className={`${itemClass} border-t border-divider text-error hover:bg-error-bg`}
            >
              Remove from workspace
            </button>
          </div>
        </>
      )}
    </>
  );
}

// ==========================================
// MEMBERS SECTION
// ==========================================

function MembersSection({
  workspaceId,
  isAdmin,
  onInviteClick,
  onMembersChanged,
}: MembersSectionProps) {
  const { members, isLoading, error, reload } =
    useWorkspaceMembers(workspaceId);
      // The actions menu is hidden on the current user's own row
  const currentUserId = getAuthData()?.user.id;

  const [banner, setBanner] = useState<Banner>(null);
  const [updatingUserId, setUpdatingUserId] = useState<string | null>(null);

  const [memberToRemove, setMemberToRemove] = useState<WorkspaceMember | null>(
    null,
  );
  const [removeError, setRemoveError] = useState("");
  const [isRemoving, setIsRemoving] = useState(false);

  // Hide the banner automatically
  useEffect(() => {
    if (!banner) return;

    const timer = window.setTimeout(() => setBanner(null), 5000);

    return () => window.clearTimeout(timer);
  }, [banner]);

  const adminCount = members.filter((member) => member.role === "admin").length;
  const allUserIds = members.map((member) => member.user_id);

  // ==========================================
  // CHANGE ROLE
  // ==========================================

  const handleChangeRole = async (
    member: WorkspaceMember,
    role: WorkspaceRole,
  ) => {
    if (updatingUserId) return;

    setUpdatingUserId(member.user_id);
    setBanner(null);

    try {
      await updateMemberRole(workspaceId, member.user_id, { role });
      await reload(true);

      setBanner({
        type: "success",
        text: `${getMemberName(member)} is now ${
          role === "admin" ? "an admin" : "a contributor"
        }.`,
      });
    } catch (error: unknown) {
      setBanner({ type: "error", text: parseApiError(error).message });
    } finally {
      setUpdatingUserId(null);
    }
  };

  // ==========================================
  // REMOVE MEMBER
  // ==========================================

  const handleConfirmRemove = async () => {
    if (!memberToRemove || isRemoving) return;

    const name = getMemberName(memberToRemove);

    setIsRemoving(true);
    setRemoveError("");

    try {
           const removed = await removeMember(workspaceId, memberToRemove.user_id);
      const unassigned = removed.unassigned_tasks_count ?? 0;

      setMemberToRemove(null);
      setBanner({
        type: "success",
        text:
          unassigned > 0
            ? `${name} was removed from the workspace. ${unassigned} task${
                unassigned === 1 ? "" : "s"
              } previously assigned to them ${
                unassigned === 1 ? "is" : "are"
              } now unassigned.`
            : `${name} was removed from the workspace.`,
      });

      await reload(true);
      onMembersChanged();
    } catch (error: unknown) {
      const parsed = parseApiError(error);

      if (parsed.code === "MEMBER_HAS_ASSIGNED_TASKS") {
        const count = parsed.assignedTasksCount;

        setRemoveError(
          `${name} still has ${
            count !== undefined
              ? `${count} assigned task${count === 1 ? "" : "s"}`
              : "assigned tasks"
          }. All assigned tasks must be deleted before this member can be removed.`,
        );
      } else {
        setRemoveError(parsed.message);
      }
    } finally {
      setIsRemoving(false);
    }
  };

  const closeRemoveModal = () => {
    if (isRemoving) return;

    setMemberToRemove(null);
    setRemoveError("");
  };

  // ==========================================
  // UI
  // ==========================================

  return (
    <section className="space-y-4">
      {/* SUCCESS / ERROR BANNER */}

      {banner && (
        <div
          role="status"
          className={`rounded-xl px-4 py-3 text-sm font-medium ${
            banner.type === "success"
              ? "bg-success-bg text-success"
              : "bg-error-bg text-error"
          }`}
        >
          {banner.text}
        </div>
      )}

      <div className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm">
        {/* CARD HEADER */}

        <div className="flex items-center justify-between gap-3 border-b border-divider px-5 py-4">
          <h2 className="text-base font-bold text-text-primary">
            {isLoading
              ? "Members"
              : `${members.length} member${members.length === 1 ? "" : "s"}`}
          </h2>

          {isAdmin && (
            <button
              type="button"
              onClick={onInviteClick}
              className="flex h-9 items-center gap-2 rounded-lg bg-button-primary px-4 text-xs font-semibold text-text-inverse transition hover:bg-button-hover"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                className="h-4 w-4"
              >
                <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
                <circle cx="9" cy="7" r="4" />
                <path d="M19 8v6M16 11h6" />
              </svg>
              Invite
            </button>
          )}
        </div>

        {/* LOADING */}

        {isLoading ? (
          <div className="space-y-3 p-5">
            {[1, 2, 3].map((item) => (
              <div
                key={item}
                className="h-14 animate-pulse rounded-lg bg-muted-surface"
              />
            ))}
          </div>
        ) : error ? (
          /* ERROR */

          <div className="p-6 text-sm text-error" role="alert">
            {error}

            <button
              type="button"
              onClick={() => void reload()}
              className="ml-3 font-semibold text-primary underline"
            >
              Retry
            </button>
          </div>
        ) : members.length === 0 ? (
          /* EMPTY */

          <div className="px-5 py-12 text-center">
            <p className="font-semibold text-text-primary">No members found</p>

            <p className="mt-1 text-sm text-text-secondary">
              Invite people to start collaborating in this workspace.
            </p>
          </div>
        ) : (
          /* TABLE */

          <div className="w-full overflow-x-auto">
                        <table className="w-full min-w-160 text-left">
              <thead>
                <tr className="bg-surface-alt text-xs font-semibold text-text-secondary">
                  <th className="px-5 py-3">Member</th>
                  <th className="px-5 py-3">Role</th>
                  <th className="px-5 py-3">Joined</th>
                  <th className="px-5 py-3">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>

              <tbody>
                {members.map((member) => {
                  const name = getMemberName(member);
                  const username = member.profile?.username;
                  const showActions =
                    isAdmin && member.user_id !== currentUserId;

                  return (
                    <tr
                      key={member.user_id}
                      className="border-t border-divider transition hover:bg-background/70"
                    >
                      {/* MEMBER */}

                      <td className="px-5 py-4">
                        <div className="flex items-center gap-3">
                          <MemberAvatar
                            userId={member.user_id}
                            name={name}
                            avatarUrl={member.profile?.avatar_url ?? null}
                            allUserIds={allUserIds}
                          />

                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-text-primary">
                              {name}
                            </p>

                            {username && (
                              <p className="truncate text-xs text-text-muted">
                                @{username}
                              </p>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* ROLE */}

                      <td className="px-5 py-4">
                        <span
                          className={`rounded-full px-3 py-1 text-[11px] font-semibold capitalize ${
                            member.role === "admin"
                              ? "bg-soft-mint text-primary-action"
                              : "bg-muted-surface text-text-secondary"
                          }`}
                        >
                          {member.role}
                        </span>
                      </td>

                      {/* JOINED */}

                      <td className="whitespace-nowrap px-5 py-4 text-xs text-text-secondary">
                        {formatDate(member.joined_at)}
                      </td>

                      {/* ACTIONS */}

                      <td className="w-16 px-5 py-4 text-right">
                        {showActions && (
                          <MemberActionsMenu
                            member={member}
                            isLastAdmin={adminCount <= 1}
                            isBusy={updatingUserId === member.user_id}
                            onChangeRole={(role) =>
                              void handleChangeRole(member, role)
                            }
                            onRemove={() => {
                              setRemoveError("");
                              setMemberToRemove(member);
                            }}
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* REMOVE CONFIRMATION */}

      {memberToRemove && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-text-primary/40 p-4"
          onClick={closeRemoveModal}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="remove-member-title"
            className="w-full max-w-md rounded-2xl border border-border bg-surface p-6 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2
              id="remove-member-title"
              className="text-xl font-bold text-text-primary"
            >
              Remove member
            </h2>

            <p className="mt-2 text-sm text-text-secondary">
              Are you sure you want to remove{" "}
              <span className="font-semibold text-text-primary">
                {getMemberName(memberToRemove)}
              </span>{" "}
                           from this workspace? Any tasks assigned to this member will
              become unassigned.
            </p>

            {removeError && (
              <p
                role="alert"
                className="mt-4 rounded-xl bg-error-bg p-3 text-sm text-error"
              >
                {removeError}
              </p>
            )}

            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={closeRemoveModal}
                disabled={isRemoving}
                className="h-11 rounded-xl border border-border px-5 text-sm font-semibold text-text-secondary transition hover:bg-soft-mint disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmRemove()}
                disabled={isRemoving}
                className="h-11 rounded-xl bg-button-danger px-5 text-sm font-semibold text-text-inverse transition hover:opacity-90 disabled:opacity-60"
              >
                {isRemoving ? "Removing..." : "Remove"}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

export default MembersSection;