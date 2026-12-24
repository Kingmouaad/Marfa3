"use client";

import { useRef } from "react";
import { saveReview } from "@/app/actions";
import { BookCover } from "@/components/book-cover";

export function ReviewDialog({
  book,
  review,
}: {
  book: { id: string; name: string; writer: string; cover: boolean };
  review: { stars: number | null; body: string; spoiler: boolean } | null;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" className="text" onClick={() => dialog.current?.showModal()}>
        {review?.body ? "Edit your review" : "Write a review"}
      </button>
      <dialog
        ref={dialog}
        className="review-dialog"
        aria-label={`Review ${book.name}`}
        onClick={(e) => e.target === e.currentTarget && close()}
      >
        <header>
          <BookCover book={book} />
          <div>
            <p className="eyebrow">Reviewing</p>
            <h2 dir="auto">{book.name}</h2>
            <p className="muted small" dir="auto">{book.writer}</p>
          </div>
          <button type="button" className="close" aria-label="Close" onClick={close}>
            ×
          </button>
        </header>
        <form
          key={JSON.stringify(review)}
          action={saveReview.bind(null, book.id)}
          onSubmit={close}
        >
          <fieldset className="pick-stars">
            <legend>Your rating</legend>
            {[1, 2, 3, 4, 5].map((n) => (
              <label key={n}>
                <input
                  type="radio"
                  name="stars"
                  value={n}
                  required
                  defaultChecked={review?.stars === n}
                />
                <span aria-hidden="true">★</span>
                <span className="sr-only">{n} of 5</span>
              </label>
            ))}
          </fieldset>
          <label>
            Your review
            <textarea
              name="body"
              rows={6}
              required
              maxLength={2000}
              dir="auto"
              placeholder="What did you think? What stayed with you?"
              defaultValue={review?.body}
            />
          </label>
          <footer>
            <label className="switch">
              <input type="checkbox" name="spoiler" defaultChecked={review?.spoiler} />
              Contains spoilers
            </label>
            <button type="button" className="secondary" onClick={close}>
              Cancel
            </button>
            <button>{review?.body ? "Update review" : "Post review"}</button>
          </footer>
        </form>
      </dialog>
    </>
  );
}
