import type { Metadata } from "next";
import Link from "next/link";
import { BookGrid, BookRow, Quay } from "@/components/books";
import { Empty } from "@/components/empty";
import { requireUser } from "@/lib/auth/guards";
import { findBooks, getShelf } from "@/lib/books";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage() {
  const user = await requireUser();
  const [shelf, published, picks] = await Promise.all([
    getShelf(user.id),
    user.isAuthor ? findBooks({ publisherId: user.id, viewerId: user.id, limit: 100 }) : [],
    findBooks({ viewerId: user.id, shelf: "new", sort: "popular", limit: 5 }),
  ]);
  const current = shelf.filter((b) => b.shelf === "reading" || b.shelf === "half");

  return (
    <>
      <header>
        <p className="eyebrow">Your harbor</p>
        <h1>Hello, {user.name}</h1>
      </header>
      {shelf.length ? <Quay books={shelf.slice(0, 24)} /> : null}

      <section>
        <div className="section-head">
          <h2>Continue reading</h2>
          <Link href="/tracking">All my shelves →</Link>
        </div>
        {current.length ? (
          <BookRow books={current} label="Continue reading" />
        ) : (
          <Empty title="Not reading anything" href="/trending" action="See what others read">
            Start a book and it waits for you here.
          </Empty>
        )}
      </section>

      {user.isAuthor ? (
        <section>
          <div className="section-head">
            <h2>
              Books you published <span className="count">{published.length}</span>
            </h2>
            <Link href="/publish">Publish a book →</Link>
          </div>
          {published.length ? (
            <BookGrid books={published} manage />
          ) : (
            <Empty title="Nothing published yet" href="/publish" action="Publish your first book">
              Upload a PDF, EPUB or text file and readers can find it right away.
            </Empty>
          )}
        </section>
      ) : null}

      {picks.length ? (
        <section className="panel">
          <h2>Recommended for you</h2>
          <BookGrid books={picks} />
        </section>
      ) : null}
    </>
  );
}
