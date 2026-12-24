import Link from "next/link";
import { deleteReview, toggleReviewLike } from "@/app/actions";
import type { ReviewData } from "@/lib/books";

const date = new Intl.DateTimeFormat("en", { dateStyle: "medium" });

export function ReviewList({
  reviews,
  empty,
  showBook = true,
}: {
  reviews: ReviewData[];
  empty: string;
  showBook?: boolean;
}) {
  if (!reviews.length) return <p className="empty">{empty}</p>;
  return (
    <ul className="reviews">
      {reviews.map((review) => (
        <li key={review.id} className="card">
          <p className="review-head">
            <strong>{review.user?.name}</strong>
            {showBook && review.book ? (
              <>
                {" on "}
                <Link href={`/books/${review.book.id}`}>{review.book.name}</Link>
              </>
            ) : null}
            <span className="muted small">
              {date.format(new Date(review.createdAt))}
            </span>
          </p>
          <p className="prose">{review.body}</p>
          <div className="row">
            <form action={toggleReviewLike.bind(null, review.id)}>
              <button className="quiet" aria-pressed={review.likedByViewer}>
                Like{review.likes ? ` · ${review.likes}` : ""}
              </button>
            </form>
            {review.mine ? (
              <form action={deleteReview.bind(null, review.id)}>
                <button className="link">Delete</button>
              </form>
            ) : null}
          </div>
        </li>
      ))}
    </ul>
  );
}
