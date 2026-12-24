import Link from "next/link";

export function Tabs<K extends string>({
  name,
  tabs,
  current,
  counts,
}: {
  name: string;
  tabs: Record<K, string>;
  current: K;
  counts?: Partial<Record<K, number>>;
}) {
  return (
    <nav className="tabs" aria-label="Sections">
      {(Object.keys(tabs) as K[]).map((tab) => (
        <Link
          key={tab}
          href={`?${name}=${tab}`}
          scroll={false}
          aria-current={tab === current ? "page" : undefined}
        >
          {tabs[tab]}
          {counts ? <span> {counts[tab] ?? 0}</span> : null}
        </Link>
      ))}
    </nav>
  );
}
