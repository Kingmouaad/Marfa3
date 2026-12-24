import type { Metadata } from "next";
import { BookGrid } from "@/components/book-grid";
import { popularBooks } from "@/lib/books";

export const metadata: Metadata = { title: "Trending" };

export default async function TrendingPage() {
  return (
    <>
      <h1>Trending</h1>
      <p className="muted">Added to the most shelves in the last 30 days.</p>
      <BookGrid
        books={await popularBooks(24, 30)}
        empty="Nothing has been shelved in the last 30 days."
      />
    </>
  );
}
