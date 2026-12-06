// Avatar colors already exist in src/index.css (no new colors introduced).
const AVATAR_BACKGROUNDS = [
  "bg-avatar-purple",
  "bg-avatar-teal",
  "bg-avatar-blue",
  "bg-avatar-pink",
  "bg-avatar-amber",
  "bg-avatar-navy",
];

const SIZE_CLASSES = {
  sm: "h-8 w-8 text-[10px]",
  md: "h-10 w-10 text-xs",
};

function getInitials(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .map((part) => part[0])
      .slice(0, 2)
      .join("")
      .toUpperCase() || "?"
  );
}

// Same logic as the task table: sorted by id, independent of API order.
function getBackground(userId: string, allUserIds: string[]) {
  const sortedIds = [...allUserIds].sort((a, b) => a.localeCompare(b));
  const index = sortedIds.indexOf(userId);

  return AVATAR_BACKGROUNDS[
    (index === -1 ? 0 : index) % AVATAR_BACKGROUNDS.length
  ];
}

interface MemberAvatarProps {
  userId: string;
  name: string;
  avatarUrl: string | null;
  allUserIds: string[];
  size?: keyof typeof SIZE_CLASSES;
  className?: string;
}

function MemberAvatar({
  userId,
  name,
  avatarUrl,
  allUserIds,
  size = "md",
  className = "",
}: MemberAvatarProps) {
  return (
    <div
      title={name}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-semibold text-text-inverse ${SIZE_CLASSES[size]} ${getBackground(userId, allUserIds)} ${className}`}
    >
      {avatarUrl ? (
        <img src={avatarUrl} alt={name} className="h-full w-full object-cover" />
      ) : (
        getInitials(name)
      )}
    </div>
  );
}

export default MemberAvatar;