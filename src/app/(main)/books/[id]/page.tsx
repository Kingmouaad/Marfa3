import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { saveReview, toggleBookLike } from "@/app/actions";
import { BookCover } from "@/components/book-cover";
import { ReviewList } from "@/components/review-list";
import { ShelfControl } from "@/components/shelf-control";
import { getUser } from "@/lib/auth/guards";
import { READABLE } from "@/lib/book-files";
import { CATEGORIES } from "@/lib/book-schema";
import { getBook, getReviews, getShelfState, likesBook } from "@/lib/books";

type Props = PageProps<"/books/[id]">;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getBook((await params).id))?.name };
}

const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

export default async function BookPage({ params }: Props) {
  const { id } = await params;
  const user = await getUser();
  const [book, reviews, state, liked] = await Promise.all([
    getBook(id),
    getReviews(user?.id, { bookId: id }),
    user ? getShelfState(user.id, id) : undefined,
    user ? likesBook(user.id, id) : false,
  ]);
  if (!book) notFound();
  const mine = reviews.find((r) => r.mine);

  return (
    <>
      <article className="detail">
        <BookCover book={book} />
        <div className="stack">
          <h1>{book.name}</h1>
          <p>
            {book.writer} ·{" "}
            <Link href={`/search?category=${book.category}`}>
              {CATEGORIES[book.category]}
            </Link>
          </p>
          <p className="prose">{book.description}</p>
          <p className="muted">
            On {book.shelves} {book.shelves === 1 ? "shelf" : "shelves"}
          </p>
          <ShelfControl bookId={book.id} bookName={book.name} state={state} />
          <div className="row">
            {book.files.some((f) => READABLE.includes(f.format)) ? (
              <Link className="button" href={`/books/${book.id}/read`}>
                Read now
              </Link>
            ) : null}
            {book.files.map((file) => (
              <a
                key={file.id}
                className="button secondary"
                href={user ? `/api/files/${file.id}` : "/auth/login"}
              >
                Download {file.format.toUpperCase()} ({fileSize(file.size)})
              </a>
            ))}
            <form action={toggleBookLike.bind(null, book.id)}>
              <button className="quiet" aria-pressed={liked}>
                Like{book.likes ? ` · ${book.likes}` : ""}
              </button>
            </form>
          </div>
        </div>
      </article>

      <section>
        <h2>Reviews</h2>
        {user ? (
          <form action={saveReview.bind(null, book.id)} className="card stack review-form">
            <label>
              {mine ? "Your review" : "Write a review"}
              <textarea
                key={mine?.body}
                name="body"
                rows={4}
                required
                maxLength={2000}
                defaultValue={mine?.body}
              />
            </label>
            <p className="muted small">It also appears in the feed.</p>
            <button>{mine ? "Update review" : "Post review"}</button>
          </form>
        ) : (
          <p>
            <Link href="/auth/login">Sign in</Link> to write a review.
          </p>
        )}
        <ReviewList reviews={reviews} showBook={false} empty="No reviews yet." />
      </section>
    </>
  );
}
