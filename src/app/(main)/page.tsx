import Link from "next/link";
import { BookGrid } from "@/components/book-grid";
import { ReviewList } from "@/components/review-list";
import { SearchForm } from "@/components/search-form";
import { getUser } from "@/lib/auth/guards";
import { CATEGORIES } from "@/lib/book-schema";
import { getReviews, popularBooks } from "@/lib/books";

export default async function HomePage() {
  const user = await getUser();
  const [books, reviews] = await Promise.all([
    popularBooks(6),
    getReviews(user?.id, {}, 4),
  ]);

  return (
    <>
      <section className="hero">
        <h1>Find your next book, read it here, say what you thought.</h1>
        <SearchForm />
      </section>

      <section>
        <h2>On the most shelves</h2>
        <BookGrid books={books} empty="No book has been shelved yet." />
      </section>

      <section>
        <h2>Browse by category</h2>
        <ul className="categories">
          {Object.entries(CATEGORIES).map(([value, label]) => (
            <li key={value}>
              <Link className={value} href={`/search?category=${value}`}>
                {label}
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section>
        <div className="section-head">
          <h2>What readers are saying</h2>
          <Link href="/feed">See the feed</Link>
        </div>
        <ReviewList reviews={reviews} empty="No reviews yet." />
      </section>
    </>
  );
}
