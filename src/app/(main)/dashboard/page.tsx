import type { Metadata } from "next";
import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import { BookGrid } from "@/components/book-grid";
import { requireUser } from "@/lib/auth/guards";
import { SHELF_STATES } from "@/lib/book-schema";
import { getShelf, publishedBy } from "@/lib/books";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [shelf, published] = await Promise.all([
    getShelf(user.id),
    user.isAuthor ? publishedBy(user.id) : [],
  ]);
  const current = shelf.filter((e) => e.state !== "want" && e.book);

  return (
    <>
      <h1>Hello, {user.name}</h1>
      <dl className="counts">
        {Object.entries(SHELF_STATES).map(([state, label]) => (
          <div key={state}>
            <dt>{label}</dt>
            <dd>{shelf.filter((e) => e.state === state).length}</dd>
          </div>
        ))}
      </dl>

      <section>
        <div className="section-head">
          <h2>Continue reading</h2>
          <Link href="/tracking">All my shelves</Link>
        </div>
        {current.length ? (
          <ul className="grid">
            {current.slice(0, 6).map(({ book }) => (
              <li key={book!.id}>
                <Link className="book" href={`/books/${book!.id}`}>
                  <BookCover book={book!} />
                  <strong>{book!.name}</strong>
                  <span className="muted">{book!.writer}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="empty">
            Nothing started yet. <Link href="/trending">See what others are reading</Link>
          </p>
        )}
      </section>

      {user.isAuthor ? (
        <section>
          <div className="section-head">
            <h2>Books you published</h2>
            <Link href="/publish">Publish a book</Link>
          </div>
          <BookGrid books={published} empty="You have not published a book yet." />
        </section>
      ) : null}
    </>
  );
}
