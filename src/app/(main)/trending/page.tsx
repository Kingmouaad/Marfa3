import type { Metadata } from "next";
import { BookGrid } from "@/components/books";
import { Empty } from "@/components/empty";
import { Tabs } from "@/components/tabs";
import { getUser } from "@/lib/auth/guards";
import { findBooks } from "@/lib/books";

export const metadata: Metadata = { title: "Trending" };

const PERIODS = { week: "This week", month: "This month", all: "All time" };
const DAYS = { week: 7, month: 30, all: 36500 };

export default async function TrendingPage({ searchParams }: PageProps<"/trending">) {
  const { period } = await searchParams;
  const current = period === "month" || period === "all" ? period : "week";
  const books = await findBooks({
    viewerId: (await getUser())?.id,
    sort: "popular",
    shelvedInDays: DAYS[current],
    limit: 25,
  });

  return (
    <>
      <header>
        <p className="eyebrow">What readers are shelving</p>
        <h1>Trending books</h1>
      </header>
      <Tabs name="period" tabs={PERIODS} current={current} />
      {books.length ? (
        <BookGrid books={books} ranked />
      ) : (
        <Empty title="Nothing trending yet" href="/search" action="Browse all books">
          No book has been shelved in this period. Be the first to pick one up.
        </Empty>
      )}
    </>
  );
}
