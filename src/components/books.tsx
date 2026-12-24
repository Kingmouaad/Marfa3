import Link from "next/link";
import { BookCover } from "@/components/book-cover";
import { Stars } from "@/components/stars";
import { CATEGORIES, SHELF_STATES } from "@/lib/book-schema";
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

/** `manage` adds an edit link under each book, for the author who published them. */
export function BookGrid({ books, ranked, manage }: { books: BookCardData[]; ranked?: boolean; manage?: boolean }) {
  return (
    <ol className={ranked ? "grid ranked" : "grid"}>
      {books.map((book) => (
        <li key={book.id}>
          <BookCard book={book} />
          {manage ? (
            <Link className="manage" href={`/books/${book.id}/edit`} aria-label={`Edit ${book.name}`}>
              Edit
            </Link>
          ) : null}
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

/** Books standing on the quay, covers out. */
export function Quay({ books }: { books: BookCardData[] }) {
  return (
    <div className="quay">
      <ul>
        {books.map((book, i) => (
          <li
            key={book.id}
            style={{ width: 92 + (hash(book.name) % 4) * 10, animationDelay: `${i * 35}ms` }}
          >
            <Link
              href={`/books/${book.id}`}
              title={`${book.name}, ${book.writer}`}
              aria-label={`${book.name}, ${book.writer}`}
            >
              <BookCover book={book} />
            </Link>
          </li>
        ))}
      </ul>
      <div className="water" aria-hidden="true" />
    </div>
  );
}

/** One box per category that has books. Its colour and covers slide up on hover. */
export function CategoryCards({ counts, books }: { counts: Record<string, number>; books: BookCardData[] }) {
  return (
    <ul className="categories">
      {Object.entries(CATEGORIES).filter(([value]) => counts[value]).map(([value, label]) => {
        const { background, color } = coverColors(label);
        const shown = books
          .filter((b) => b.category === value)
          .sort((a, b) => Number(b.cover) - Number(a.cover))
          .slice(0, 3);
        return (
          <li key={value}>
            <Link
              href={`/search?category=${value}`}
              style={{ "--fill": background, "--on-fill": color } as React.CSSProperties}
            >
              <strong>{label}</strong>
              <small>{counts[value]} {counts[value] === 1 ? "book" : "books"}</small>
              <span aria-hidden="true">
                {shown.map((book) => <BookCover key={book.id} book={book} />)}
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
