import type { Metadata } from "next";
import { BookGrid } from "@/components/book-grid";
import { SearchForm } from "@/components/search-form";
import { CATEGORIES, categorySchema } from "@/lib/book-schema";
import { searchBooks } from "@/lib/books";

export const metadata: Metadata = { title: "Search" };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const q = typeof params.q === "string" ? params.q.trim().slice(0, 200) : "";
  const category = categorySchema.safeParse(params.category).data;
  const books = await searchBooks(q, category);

  return (
    <>
      <h1>{category ? CATEGORIES[category] : "Search"}</h1>
      <SearchForm q={q} category={category} />
      <BookGrid books={books} empty="No book matches. Try fewer words or another category." />
    </>
  );
}
