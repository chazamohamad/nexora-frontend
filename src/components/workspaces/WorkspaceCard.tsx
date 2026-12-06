import type { Workspace, WorkspaceStats } from "../../models/workspace.model";
import { totalTasks } from "../../services/workspace.service";
import MemberAvatars from "./MemberAvatars";

type Props = {
  workspace: Workspace;
  stats: WorkspaceStats | undefined; // undefined = still loading
  isActive: boolean;
  onOpen: () => void;
  onEdit: () => void;
  onDelete: () => void;
};

const iconProps = {
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.8,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  className: "h-4 w-4 shrink-0",
};

function WorkspaceCard({
  workspace,
  stats,
  isActive,
  onOpen,
  onEdit,
  onDelete,
}: Props) {
  const isAdmin = workspace.role === "admin";

  const members = stats?.memberCount;
  const tasks = stats ? totalTasks(stats.taskCounts) : undefined;

  const display = (value: number | null | undefined) =>
    value === undefined ? "…" : value === null ? "–" : value;

  const createdAt = new Date(workspace.created_at).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

  return (
    <article
      onClick={onOpen}
      className={`flex cursor-pointer flex-col rounded-2xl border bg-surface p-5 shadow-sm transition hover:shadow-md ${
        isActive ? "border-primary-action ring-2 ring-primary/10" : "border-border"
      }`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-soft-mint text-lg font-bold text-primary">
          {workspace.name.charAt(0).toUpperCase()}
        </div>

        <div className="flex items-center gap-1.5">
          {isActive && (
            <span className="rounded-full bg-success-bg px-2.5 py-1 text-[11px] font-semibold text-success">
              Active
            </span>
          )}
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold capitalize ${
              isAdmin ? "bg-in-review-bg text-in-review" : "bg-todo-bg text-todo"
            }`}
          >
            {workspace.role}
          </span>
        </div>
      </div>

      <h3 className="mt-4 truncate text-xl font-bold text-text-primary">{workspace.name}</h3>

      <p className="mt-1 line-clamp-2 min-h-10 text-[13px] text-text-secondary">
        {workspace.description || "No description."}
      </p>

      {/* Stats row */}
      <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-text-secondary">
        <span className="flex items-center gap-1.5">
          <svg {...iconProps}>
            <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
            <circle cx="9" cy="7" r="4" />
            <path d="M22 21v-2a4 4 0 0 0-3-3.9M16 3.1a4 4 0 0 1 0 7.8" />
          </svg>
          {display(members)} {members === 1 ? "member" : "members"}
        </span>

        <span className="flex items-center gap-1.5">
          <svg {...iconProps}>
            <rect x="3" y="3" width="18" height="18" rx="4" />
            <path d="m7 12 3 3 7-7" />
          </svg>
          {display(tasks)} {tasks === 1 ? "task" : "tasks"}
        </span>

        <span className="flex items-center gap-1.5">
          <svg {...iconProps}>
            <circle cx="12" cy="12" r="9" />
            <path d="M12 7v5l3 2" />
          </svg>
          {createdAt}
        </span>
      </div>

      {/* Footer: avatars + arrow */}
      <div className="mt-4 flex items-center justify-between border-t border-divider pt-4">
        {stats ? (
          <MemberAvatars members={stats.members} total={stats.memberCount} />
        ) : (
          <div className="h-8 w-24 animate-pulse rounded-full bg-muted-surface" />
        )}

        <div className="flex items-center gap-1">
          {/* Backend rejects non-admins (403) – hide the actions for contributors */}
          {isAdmin && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onEdit();
                }}
                aria-label={`Edit ${workspace.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary transition hover:bg-soft-mint hover:text-primary"
              >
                <svg {...iconProps} className="h-[18px] w-[18px]">
                  <path d="M12 20h9" />
                  <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                </svg>
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete();
                }}
                aria-label={`Delete ${workspace.name}`}
                className="flex h-9 w-9 items-center justify-center rounded-lg text-text-secondary transition hover:bg-error-bg hover:text-error"
              >
                <svg {...iconProps} className="h-[18px] w-[18px]">
                  <path d="M3 6h18" />
                  <path d="M8 6V4h8v2" />
                  <path d="m6 6 1 14h10l1-14" />
                </svg>
              </button>
            </>
          )}

          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onOpen();
            }}
            aria-label={`Open ${workspace.name}`}
            className="flex h-9 w-9 items-center justify-center rounded-lg bg-soft-mint text-primary transition hover:bg-surface-alt"
          >
            <svg {...iconProps} className="h-5 w-5">
              <path d="M5 12h14M13 6l6 6-6 6" />
            </svg>
          </button>
        </div>
      </div>
    </article>
  );
}

export default WorkspaceCard;