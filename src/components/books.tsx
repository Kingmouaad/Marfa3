import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import { Stars } from "@/components/stars";
import { SHELF_STATES } from "@/lib/book-schema";
import type { BookCardData } from "@/lib/books";
import { coverColors, hash } from "@/lib/looks";

const MARKS = { want: "+", reading: "◐", half: "½", read: "✓" };

export function BookCard({ book }: { book: BookCardData }) {
  return (
    <Link className="book" href={`/books/${book.id}`}>
      <span className="book-front">
        <BookCover book={book} />
        {book.shelf ? (
          <span className={`mark ${book.shelf}`} title={SHELF_STATES[book.shelf]}>
            <span aria-hidden="true">{MARKS[book.shelf]}</span>
            <span className="sr-only">{SHELF_STATES[book.shelf]}</span>
          </span>
        ) : null}
      </span>
      <span className="book-name" dir="auto">{book.name}</span>
      <span className="book-writer" dir="auto">{book.writer}</span>
      {book.ratings ? (
        <span className="book-rating">
          <Stars value={book.rating} /> {book.rating.toFixed(1)}
        </span>
      ) : null}
    </Link>
  );
}

export function BookGrid({ books, ranked }: { books: BookCardData[]; ranked?: boolean }) {
  return (
    <ol className={ranked ? "grid ranked" : "grid"}>
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} />
        </li>
      ))}
    </ol>
  );
}

/** One line of books that scrolls sideways. */
export function BookRow({ books, label }: { books: BookCardData[]; label: string }) {
  return (
    <ul className="scroll-row" tabIndex={0} aria-label={label}>
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} />
        </li>
      ))}
    </ul>
  );
}

/** Books standing on the quay, spines out. */
export function Quay({ books }: { books: BookCardData[] }) {
  return (
    <div className="quay">
      <ul>
        {books.map((book, i) => {
          const h = hash(book.name);
          return (
            <li key={book.id} style={{ animationDelay: `${i * 35}ms` }}>
              <Link
                href={`/books/${book.id}`}
                title={`${book.name}, ${book.writer}`}
                style={{
                  ...coverColors(book.name),
                  height: 150 + (h % 7) * 11,
                  width: 34 + ((h >>> 4) % 4) * 6,
                }}
              >
                <span dir="auto">{book.name}</span>
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="water" aria-hidden="true" />
    </div>
  );
}
