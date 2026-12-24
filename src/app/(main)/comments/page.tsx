import type { Metadata } from "next";
import { ReviewList } from "@/components/review-list";
import { requireUser } from "@/lib/auth/guards";
import { getReviews } from "@/lib/books";

export const metadata: Metadata = { title: "My reviews" };

export default async function CommentsPage() {
  const user = await requireUser();
  return (
    <>
      <h1>My reviews</h1>
      <ReviewList
        reviews={await getReviews(user.id, { userId: user.id })}
        empty="You have not reviewed a book yet."
      />
    </>
  );
}
