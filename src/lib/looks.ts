// Colours from the design. The same name always gets the same one.
const COVERS = [
  ["#2c2c2c", "#e9e2d0"], ["#223a46", "#dfe9e6"], ["#b8863b", "#241b0e"], ["#4b5b45", "#e9ecdb"],
  ["#2f4a7a", "#e6ebf5"], ["#33405c", "#e2e5ef"], ["#e3d9c4", "#4a3f2c"], ["#7d3a2e", "#f2e2d8"],
  ["#5f6b4d", "#f0efdd"], ["#5c3a4d", "#efe1e8"], ["#8a5a2b", "#f4e6d4"], ["#2d5361", "#dfeceb"],
  ["#55606a", "#e6eaee"], ["#354e6b", "#e2ebf2"], ["#c26b3f", "#2c1b10"], ["#9a7b34", "#1c1506"],
] as const;
const AVATARS = ["#3f7d6e", "#8a5a2b", "#a24a2a", "#5c3a4d", "#2d5361", "#5f6b4d"] as const;

export function hash(text: string) {
  let h = 2166136261;
  for (const c of text) h = Math.imul(h ^ c.codePointAt(0)!, 16777619);
  h ^= h >>> 15;
  return h >>> 0;
}

export function coverColors(name: string) {
  const [background, color] = COVERS[hash(name) % COVERS.length]!;
  return { background, color };
}

export const avatarColor = (name: string) => AVATARS[hash(name) % AVATARS.length]!;

export const initials = (name: string) =>
  name
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => [...word][0] ?? "")
    .join("")
    .toUpperCase();
