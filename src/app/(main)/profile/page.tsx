import type { Metadata } from "next";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { BookGrid } from "@/components/books";
import { Empty } from "@/components/empty";
import { ReviewList } from "@/components/review-list";
import { Tabs } from "@/components/tabs";
import { requireUser } from "@/lib/auth/guards";
import { SHELF_STATES, shelfStateSchema } from "@/lib/book-schema";
import { getReviews, getShelf, getYear } from "@/lib/books";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({ searchParams }: PageProps<"/profile">) {
  const user = await requireUser();
  const state = shelfStateSchema.safeParse((await searchParams).shelf).data ?? "read";
  const year = new Date().getFullYear();
  const [shelf, reviews, finished] = await Promise.all([
    getShelf(user.id),
    getReviews(user.id, { userId: user.id }, 3),
    getYear(user.id, year),
  ]);
  const on = (s: string) => shelf.filter((b) => b.shelf === s);
  const counts = {
    want: on("want").length,
    reading: on("reading").length,
    half: on("half").length,
    read: on("read").length,
  };
  const stats = [
    [finished.categories.length, `Finished in ${year}`],
    [counts.reading + counts.half, "In progress"],
    [counts.want, "Waiting to be read"],
    [shelf.length, "On your shelves"],
  ] as const;

  return (
    <div className="medium">
      <header className="profile-head">
        <Avatar name={user.name} />
        <div>
          <h1>{user.name}</h1>
          <p className="muted">
            {user.isAuthor ? "Author" : "Reader"} · Joined{" "}
            {new Date(user.createdAt).getFullYear()} · {user.email}
          </p>
        </div>
        <Link className="button secondary" href="/year">Year in review</Link>
      </header>
      <dl className="stats">
        {stats.map(([value, label]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <Tabs name="shelf" tabs={SHELF_STATES} current={state} counts={counts} />
      {counts[state] ? (
        <BookGrid books={on(state)} />
      ) : (
        <Empty title="Nothing on this shelf" href="/search" action="Find books to add">
          Books you mark as “{SHELF_STATES[state]}” collect here.
        </Empty>
      )}
      <section>
        <div className="section-head">
          <h2>Recent reviews</h2>
          <Link href="/comments">All my reviews →</Link>
        </div>
        {reviews.length ? (
          <ReviewList reviews={reviews} />
        ) : (
          <p className="muted">No reviews yet.</p>
        )}
      </section>
    </div>
  );
}
