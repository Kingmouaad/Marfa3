"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BookCover } from "@/components/book-cover";
import { fileSize, type BookFormat } from "@/lib/book-files";
import { CATEGORIES, LANGUAGES, type Category } from "@/lib/book-schema";

type Published = {
  id: string;
  name: string;
  description: string;
  category: Category;
  language: string;
  year: number | null;
  cover: boolean;
  files: { format: BookFormat; size: number }[];
};

/** Publishes a new book, or changes `book` when there is one. */
export function BookForm({ writer, book }: { writer: string; book?: Published }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState({ name: book?.name ?? "", writer });
  const [image, setImage] = useState<string>();
  const [dropCover, setDropCover] = useState(false);
  const cover = !!book?.cover && !dropCover;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch(book ? `/api/books/${book.id}` : "/api/books", {
        method: book ? "PATCH" : "POST",
        body: new FormData(event.currentTarget),
      });
      const result = await response.json();
      if (response.ok) {
        // Browsers keep covers for a day: replace this one's copy.
        if (book) await fetch(`/api/covers/${book.id}`, { cache: "reload" }).catch(() => {});
        router.push(`/books/${result.id}`);
        return router.refresh();
      }
      setError(result.error);
    } catch {
      setError("The upload did not finish. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form className="publish" onSubmit={handleSubmit}>
      <aside>
        <BookCover
          image={image}
          book={{
            id: book?.id ?? "",
            name: preview.name || "Your book",
            writer: preview.writer,
            cover,
          }}
        />
        <p className="muted small">
          {image || cover ? "Your cover." : "We typeset a cover for you. Add your own below if you have one."}
        </p>
      </aside>
      <div className="card">
      <label>
        Book name
        <input
          name="name"
          required
          maxLength={200}
          dir="auto"
          value={preview.name}
          onChange={(e) => setPreview({ ...preview, name: e.target.value })}
        />
      </label>
      <label>
        Written by
        <input
          name="writer"
          required
          maxLength={200}
          dir="auto"
          value={preview.writer}
          onChange={(e) => setPreview({ ...preview, writer: e.target.value })}
        />
      </label>
      <label>
        Category
        <select name="category" required defaultValue={book?.category ?? ""}>
          <option value="" disabled>
            Choose one
          </option>
          {Object.entries(CATEGORIES).map(([value, label]) => (
            <option key={value} value={value}>
              {label}
            </option>
          ))}
        </select>
      </label>
      <div className="pair">
        <label>
          Language
          <select name="language" defaultValue={book?.language ?? "English"}>
            {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label>
          Year (optional)
          <input name="year" type="number" defaultValue={book?.year ?? ""} min={1} max={2100} inputMode="numeric" />
        </label>
      </div>
      <label>
        Description
        <textarea name="description" rows={6} required maxLength={5000} dir="auto" defaultValue={book?.description} />
      </label>
      {book?.files.length ? (
        <fieldset className="current-files">
          <legend>Current files</legend>
          {book.files.map((file) => (
            <label key={file.format}>
              <input type="checkbox" name="remove" value={file.format} />
              Remove {file.format.toUpperCase()} <span className="muted">{fileSize(file.size)}</span>
            </label>
          ))}
        </fieldset>
      ) : null}
      <label>
        {book ? "Add or replace files (optional)" : "Book files"}
        <input name="files" type="file" multiple required={!book} accept=".pdf,.epub,.txt" />
        <span className="muted small">
          One PDF, EPUB and text file at most, 20 MB each. PDF and text can also be
          read in the app.{book ? " A new file replaces the one of the same type." : ""}
        </span>
      </label>
      <label>
        {cover ? "New cover (optional)" : "Cover (optional)"}
        <input
          name="cover"
          type="file"
          accept="image/png,image/jpeg,image/webp"
          onChange={(e) => {
            if (image) URL.revokeObjectURL(image);
            const file = e.target.files?.[0];
            setImage(file && URL.createObjectURL(file));
          }}
        />
        <span className="muted small">PNG, JPEG or WebP, up to 2 MB.</span>
      </label>
      {book?.cover ? (
        <fieldset className="current-files">
          <label>
            <input
              type="checkbox"
              name="removeCover"
              checked={dropCover}
              onChange={(e) => setDropCover(e.target.checked)}
            />
            Remove the current cover
          </label>
        </fieldset>
      ) : null}
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button disabled={pending}>{book ? (pending ? "Saving…" : "Save changes") : pending ? "Publishing…" : "Publish book"}</button>
      </div>
    </form>
  );
}
