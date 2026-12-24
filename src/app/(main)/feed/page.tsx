import type { Metadata } from "next";
import { Empty } from "@/components/empty";
import { ReviewList } from "@/components/review-list";
import { getUser } from "@/lib/auth/guards";
import { getReviews } from "@/lib/books";

export const metadata: Metadata = { title: "Feed" };

export default async function FeedPage() {
  const reviews = await getReviews((await getUser())?.id);
  return (
    <div className="narrow">
      <header>
        <p className="eyebrow">Fresh from every reader</p>
        <h1>The feed</h1>
      </header>
      {reviews.length ? (
        <ReviewList reviews={reviews} />
      ) : (
        <Empty title="No reviews yet" href="/search" action="Find a book">
          Open a book you know and be the first to say something about it.
        </Empty>
      )}
    </div>
  );
}
