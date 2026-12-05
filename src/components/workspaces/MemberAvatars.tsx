import type { WorkspaceMemberPreview } from "../../models/workspace.model";

const AVATAR_COLORS = [
  "#6743d2",
  "#168f8a",
  "#258cc5",
  "#c16fb7",
  "#d69a35",
  "#0b515c",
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
            backgroundColor: AVATAR_COLORS[index % AVATAR_COLORS.length],
            marginLeft: index === 0 ? 0 : -8,
            zIndex: shown.length - index,
          }}
          className="relative flex h-8 w-8 min-w-8 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-white text-[11px] font-semibold leading-none text-white"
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
          className="relative flex h-8 w-8 min-w-8 shrink-0 items-center justify-center rounded-full border-2 border-white bg-[#e9f0ee] text-[11px] font-semibold leading-none text-[#657780]"
        >
          +{extra}
        </div>
      )}
    </div>
  );
}

export default MemberAvatars;