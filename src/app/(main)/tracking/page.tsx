import type { Metadata } from "next";
import { BookCard } from "@/components/books";
import { Empty } from "@/components/empty";
import { ShelfMenu } from "@/components/shelf-menu";
import { requireUser } from "@/lib/auth/guards";
import { SHELF_STATES } from "@/lib/book-schema";
import { getShelf } from "@/lib/books";

export const metadata: Metadata = { title: "My shelves" };

const ORDER = ["reading", "half", "want", "read"] as const;

export default async function TrackingPage() {
  const user = await requireUser();
  const books = await getShelf(user.id);

  return (
    <>
      <h1>My shelves</h1>
      {books.length ? null : (
        <Empty title="Your shelves are empty" href="/search" action="Find books to add">
          Save what you are curious about, and move it along as you read.
        </Empty>
      )}
      {ORDER.map((state) => {
        const shelf = books.filter((b) => b.shelf === state);
        if (!shelf.length) return null;
        return (
          <section key={state}>
            <h2>
              {SHELF_STATES[state]} <span className="count">{shelf.length}</span>
            </h2>
            <ul className="plank">
              {shelf.map((book) => (
                <li key={book.id}>
                  <BookCard book={book} />
                  <ShelfMenu book={book} state={book.shelf} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </>
  );
}
