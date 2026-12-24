import type { Metadata } from "next";
import { ReviewList } from "@/components/review-list";
import { getUser } from "@/lib/auth/guards";
import { getReviews } from "@/lib/books";

export const metadata: Metadata = { title: "Feed" };

export default async function FeedPage() {
  const user = await getUser();
  return (
    <>
      <h1>Feed</h1>
      <p className="muted">The latest reviews from every reader.</p>
      <ReviewList
        reviews={await getReviews(user?.id)}
        empty="No reviews yet. Open a book and write the first one."
      />
    </>
  );
}
