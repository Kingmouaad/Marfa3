import { avatarColor, initials } from "@/lib/looks";

export function Avatar({ name }: { name: string }) {
  return (
    <span className="avatar" style={{ background: avatarColor(name) }} aria-hidden="true">
      {initials(name)}
    </span>
  );
}
