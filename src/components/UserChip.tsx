import type { User } from "@/lib/types";

export function UserChip({ user, size = "sm" }: { user: User | null; size?: "sm" | "md" }) {
  if (!user) {
    return (
      <span className="inline-flex items-center gap-1.5 text-xs text-gray-400 dark:text-gray-500">
        <span className="flex h-5 w-5 items-center justify-center rounded-full border border-dashed border-gray-300 text-[10px] dark:border-gray-600">
          ?
        </span>
        Unassigned
      </span>
    );
  }
  const initials = user.name
    .split(" ")
    .map((w) => w[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();
  const dim = size === "md" ? "h-7 w-7 text-xs" : "h-5 w-5 text-[10px]";
  return (
    <span className="inline-flex items-center gap-1.5" title={user.role}>
      <span
        className={`flex shrink-0 items-center justify-center rounded-full font-semibold text-white ${dim}`}
        style={{ backgroundColor: user.avatarColor }}
      >
        {initials}
      </span>
      <span className="text-xs text-gray-600 dark:text-gray-300">{user.name}</span>
    </span>
  );
}
