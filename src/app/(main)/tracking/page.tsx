import type { Metadata } from "next";
import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import { ShelfControl } from "@/components/shelf-control";
import { requireUser } from "@/lib/auth/guards";
import { SHELF_STATES } from "@/lib/book-schema";
import { getShelf } from "@/lib/books";

export const metadata: Metadata = { title: "My shelves" };

export default async function TrackingPage() {
  const user = await requireUser();
  const entries = await getShelf(user.id);

  return (
    <>
      <h1>My shelves</h1>
      {entries.length ? null : (
        <p className="empty">
          Your shelves are empty. <Link href="/search">Find a book to add</Link>
        </p>
      )}
      {Object.entries(SHELF_STATES).map(([state, label]) => {
        const shelf = entries.filter((e) => e.state === state);
        if (!shelf.length) return null;
        return (
          <section key={state}>
            <h2>
              {label} <span className="muted">{shelf.length}</span>
            </h2>
            <ul className="shelf">
              {shelf.map(({ book, state }) =>
                book ? (
                  <li key={book.id}>
                    <BookCover book={book} />
                    <div>
                      <Link href={`/books/${book.id}`}>
                        <strong>{book.name}</strong>
                      </Link>
                      <p className="muted">{book.writer}</p>
                      <ShelfControl bookId={book.id} bookName={book.name} state={state} />
                    </div>
                  </li>
                ) : null,
              )}
            </ul>
          </section>
        );
      })}
    </>
  );
}
