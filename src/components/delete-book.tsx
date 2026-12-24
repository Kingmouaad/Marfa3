"use client";

import { useRef } from "react";
import { deleteBook } from "@/app/actions";

export function DeleteBook({ id, name }: { id: string; name: string }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <section className="danger-zone">
      <div>
        <h2>Delete this book</h2>
        <p className="muted small">It also disappears from every reader’s shelf, with its reviews.</p>
      </div>
      <button type="button" className="text danger" onClick={() => dialog.current?.showModal()}>
        Delete book
      </button>
      <dialog
        ref={dialog}
        className="review-dialog"
        aria-label="Delete this book?"
        onClick={(e) => e.target === e.currentTarget && dialog.current?.close()}
      >
        <form action={deleteBook.bind(null, id)}>
          <h2 dir="auto">Delete “{name}”?</h2>
          <p>
            The book, its files, and every reader’s rating and review of it will be
            gone. This cannot be undone.
          </p>
          <footer>
            <button type="button" className="secondary" autoFocus onClick={() => dialog.current?.close()}>
              Keep it
            </button>
            <button className="danger">Delete for good</button>
          </footer>
        </form>
      </dialog>
    </section>
  );
}
