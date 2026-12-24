"use client";

import { type FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { BookCover } from "@/components/book-cover";
import { CATEGORIES, LANGUAGES } from "@/lib/book-schema";

export function PublishForm({ writer }: { writer: string }) {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [preview, setPreview] = useState({ name: "", writer });
  const [image, setImage] = useState<string>();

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
    <form className="publish" onSubmit={handleSubmit}>
      <aside>
        <BookCover
          image={image}
          book={{
            id: "",
            name: preview.name || "Your book",
            writer: preview.writer,
            cover: false,
          }}
        />
        <p className="muted small">
          {image ? "Your cover." : "We typeset a cover for you. Add your own below if you have one."}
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
      <div className="pair">
        <label>
          Language
          <select name="language" defaultValue="English">
            {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <label>
          Year (optional)
          <input name="year" type="number" min={1} max={2100} inputMode="numeric" />
        </label>
      </div>
      <label>
        Description
        <textarea name="description" rows={6} required maxLength={5000} dir="auto" />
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
      {error ? (
        <p className="error" role="alert">
          {error}
        </p>
      ) : null}
      <button disabled={pending}>{pending ? "Publishing…" : "Publish book"}</button>
      </div>
    </form>
  );
}
