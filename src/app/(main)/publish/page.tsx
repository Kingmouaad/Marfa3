import type { Metadata } from "next";
import { BookForm } from "@/components/book-form";
import { requireAuthor } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Publish a book" };

export default async function PublishPage() {
  const user = await requireAuthor();
  return (
    <div className="medium">
      <header>
        <p className="eyebrow">For authors</p>
        <h1>Publish a book</h1>
      </header>
      <BookForm writer={user.name} />
    </div>
  );
}
