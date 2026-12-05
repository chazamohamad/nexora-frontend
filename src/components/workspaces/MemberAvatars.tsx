import type { WorkspaceMemberPreview } from "../../models/workspace.model";

const AVATAR_COLOR_CLASSES = [
  "bg-avatar-purple",
  "bg-avatar-teal",
  "bg-avatar-blue",
  "bg-avatar-pink",
  "bg-avatar-amber",
  "bg-avatar-navy",
];

function initials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

function MemberAvatars({
  members,
  total,
  max = 4,
}: {
  members: WorkspaceMemberPreview[];
  total: number | null;
  max?: number;
}) {
  const shown = members.slice(0, max);
  const extra = (total ?? members.length) - shown.length;

  return (
    <div className="flex items-center">
      {shown.map((member, index) => (
        <div
          key={member.id}
          title={member.name}
          style={{
            marginLeft: index === 0 ? 0 : -8,
            zIndex: shown.length - index,
          }}
          className={`relative flex h-8 w-8 min-w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-surface text-[11px] font-semibold leading-none text-text-inverse ${
            AVATAR_COLOR_CLASSES[index % AVATAR_COLOR_CLASSES.length]
          }`}
        >
          {member.avatarUrl ? (
            <img
              src={member.avatarUrl}
              alt={member.name}
              className="h-full w-full object-cover"
            />
          ) : (
            initials(member.name)
          )}
        </div>
      ))}

      {extra > 0 && (
        <div
          style={{ marginLeft: -8 }}
          className="relative flex h-8 w-8 min-w-8 shrink-0 items-center justify-center rounded-full border-2 border-surface bg-muted-surface text-[11px] font-semibold leading-none text-text-secondary"
        >
          +{extra}
        </div>
      )}
    </div>
  );
}

export default MemberAvatars;
