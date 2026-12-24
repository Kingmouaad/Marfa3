import Form from "next/form";
import Link from "next/link";
import { BookGrid, BookRow, Quay } from "@/components/books";
import { ReviewRow } from "@/components/review-list";
import { getUser } from "@/lib/auth/guards";
import { CATEGORIES } from "@/lib/book-schema";
import { categoryCounts, findBooks, getReviews, getShelf } from "@/lib/books";

export default async function HomePage() {
  const user = await getUser();
  const viewerId = user?.id;
  const [trending, popular, newest, reviews, counts, shelf, picks] = await Promise.all([
    findBooks({ viewerId, sort: "popular", shelvedInDays: 7, limit: 12 }),
    findBooks({ viewerId, sort: "rating", minStars: 1, limit: 12 }),
    findBooks({ viewerId, limit: 18 }),
    getReviews(viewerId, {}, 8),
    categoryCounts(),
    user ? getShelf(user.id) : [],
    findBooks({ viewerId, shelf: "new", sort: "popular", limit: 5 }),
  ]);

  return (
    <>
      <section className="hero">
        <p className="eyebrow">A harbor for readers</p>
        <h1>
          Keep track of what you read. <br />
          <em>Discover</em> what to read next.
        </h1>
        <p className="lede">
          Shelve books, read them right here, and follow the reviews of people whose
          taste you trust.
        </p>
        <Form action="/search" className="search big" role="search">
          <input
            name="q"
            type="search"
            placeholder="Search by book or author"
            aria-label="Search by book or author"
          />
        </Form>
      </section>
      {newest.length ? <Quay books={newest} /> : null}

      {user ? null : (
        <aside className="invite">
          <p>
            <strong>Build your shelves.</strong> Sign up to track your reading, rate books
            and download them.
          </p>
          <Link className="button" href="/auth/register">Create account</Link>
        </aside>
      )}

      {trending.length ? (
        <section>
          <div className="section-head">
            <h2>Trending this week</h2>
            <Link href="/trending">See the ranking →</Link>
          </div>
          <BookRow books={trending} label="Trending this week" />
        </section>
      ) : null}

      {reviews.length ? (
        <section>
          <div className="section-head">
            <h2>New reviews</h2>
            <Link href="/feed">Open the feed →</Link>
          </div>
          <ReviewRow reviews={reviews} />
        </section>
      ) : null}

      <section>
        <h2>Browse by category</h2>
        <ul className="categories">
          {Object.entries(CATEGORIES).filter(([value]) => counts[value]).map(([value, label]) => (
            <li key={value}>
              <Link href={`/search?category=${value}`}>
                {label} <span>{counts[value]}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      {popular.length ? (
        <section>
          <h2>Highest rated</h2>
          <BookRow books={popular} label="Highest rated" />
        </section>
      ) : newest.length ? (
        <section>
          <div className="section-head">
            <h2>Just arrived</h2>
            <Link href="/search">Browse all →</Link>
          </div>
          <BookRow books={newest} label="Just arrived" />
        </section>
      ) : null}

      {picks.length ? (
        <section className="panel">
          <div>
            <h2>Recommended for you</h2>
            <p className="muted">
              Because you shelved <cite dir="auto">{shelf[0]?.name}</cite>
            </p>
          </div>
          <BookGrid books={picks} />
        </section>
      ) : null}
    </>
  );
}
