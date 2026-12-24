import Link from "next/link";
import { deleteReview, toggleReviewLike } from "@/app/actions";
import { Avatar } from "@/components/avatar";
import { BookCover } from "@/components/book-cover";
import { Stars } from "@/components/stars";
import type { ReviewData } from "@/lib/books";

const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

function ReviewText({ review }: { review: ReviewData }) {
  const text = <p className="review-text" dir="auto">{review.body}</p>;
  if (!review.spoiler) return text;
  return (
    <details className="spoiler">
      <summary>This review contains spoilers. Show it</summary>
      {text}
    </details>
  );
}

export function ReviewList({
  reviews,
  showBook = true,
}: {
  reviews: ReviewData[];
  showBook?: boolean;
}) {
  return (
    <ul className={showBook ? "reviews cards" : "reviews"}>
      {reviews.map((review) => (
        <li key={review.id}>
          {showBook ? (
            <Link href={`/books/${review.book.id}`} tabIndex={-1} aria-hidden="true">
              <BookCover book={review.book} />
            </Link>
          ) : null}
          <article>
            <header>
              <Avatar name={review.user!.name} />
              <div>
                <strong>{review.user!.name}</strong>
                <span className="muted small">{date.format(new Date(review.createdAt))}</span>
              </div>
              {review.stars ? <Stars value={review.stars} /> : null}
            </header>
            {showBook ? (
              <Link className="review-book" href={`/books/${review.book.id}`} dir="auto">
                {review.book.name}
              </Link>
            ) : null}
            <ReviewText review={review} />
            <footer>
              <form action={toggleReviewLike.bind(null, review.id)}>
                <button className="like" aria-pressed={review.likedByViewer}>
                  Like{review.likes ? ` · ${review.likes}` : ""}
                </button>
              </form>
              {review.mine ? (
                <form action={deleteReview.bind(null, review.id)}>
                  <button className="text danger">Delete</button>
                </form>
              ) : null}
            </footer>
          </article>
        </li>
      ))}
    </ul>
  );
}

/** Short review cards in one line that scrolls sideways. */
export function ReviewRow({ reviews }: { reviews: ReviewData[] }) {
  return (
    <ul className="scroll-row review-row" tabIndex={0} aria-label="New reviews">
      {reviews.map((review) => (
        <li key={review.id}>
          <Link href={`/books/${review.book.id}`}>
            <BookCover book={review.book} />
            <span>
              <span className="review-row-head">
                <Avatar name={review.user!.name} />
                <strong>{review.user!.name}</strong>
                {review.stars ? <Stars value={review.stars} /> : null}
              </span>
              <span className="review-book" dir="auto">{review.book.name}</span>
              <span className="excerpt" dir="auto">
                {review.spoiler ? "This review contains spoilers." : review.body}
              </span>
            </span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
