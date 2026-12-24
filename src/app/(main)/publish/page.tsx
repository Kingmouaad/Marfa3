import type { Metadata } from "next";
import { requireAuthor } from "@/lib/auth/guards";
import { PublishForm } from "./publish-form";

export const metadata: Metadata = { title: "Publish a book" };

export default async function PublishPage() {
  const user = await requireAuthor();
  return (
    <div className="medium">
      <header>
        <p className="eyebrow">For authors</p>
        <h1>Publish a book</h1>
      </header>
      <PublishForm writer={user.name} />
    </div>
  );
}
