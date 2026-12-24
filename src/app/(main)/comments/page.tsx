import type { Metadata } from "next";
import { Empty } from "@/components/empty";
import { ReviewList } from "@/components/review-list";
import { requireUser } from "@/lib/auth/guards";
import { getReviews } from "@/lib/books";

export const metadata: Metadata = { title: "My reviews" };

export default async function CommentsPage() {
  const user = await requireUser();
  const reviews = await getReviews(user.id, { userId: user.id });
  return (
    <div className="narrow">
      <h1>My reviews</h1>
      {reviews.length ? (
        <ReviewList reviews={reviews} />
      ) : (
        <Empty title="Nothing written yet" href="/search" action="Find a book to review">
          Your reviews collect here and appear in the feed for everyone.
        </Empty>
      )}
    </div>
  );
}
