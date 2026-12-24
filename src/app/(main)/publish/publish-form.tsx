"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES } from "@/lib/book-schema";

export function PublishForm({ writer }: { writer: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);
    try {
      const response = await fetch("/api/books", {
        method: "POST",
        body: new FormData(event.currentTarget),
      });
      const result = await response.json();
      if (response.ok) return router.push(`/books/${result.id}`);
      setError(result.error);
    } catch {
      setError("The upload did not finish. Check your connection and try again.");
    }
    setPending(false);
  }

  return (
    <form className="card stack publish" onSubmit={handleSubmit}>
      <label>
        Book name
        <input name="name" required maxLength={200} />
      </label>
      <label>
        Written by
        <input name="writer" defaultValue={writer} required maxLength={200} />
      </label>
      <label>
        Category
        <select name="category" required defaultValue="">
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
      <label>
        Description
        <textarea name="description" rows={6} required maxLength={5000} />
      </label>
      <label>
        Book files
        <input name="files" type="file" multiple required accept=".pdf,.epub,.txt" />
        <span className="muted small">
          One PDF, EPUB and text file at most, 20 MB each. PDF and text can also be
          read in the app.
        </span>
      </label>
      <label>
        Cover (optional)
        <input name="cover" type="file" accept="image/png,image/jpeg,image/webp" />
        <span className="muted small">PNG, JPEG or WebP, up to 2 MB.</span>
      </label>
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button disabled={pending}>{pending ? "Publishing…" : "Publish book"}</button>
    </form>
  );
}
