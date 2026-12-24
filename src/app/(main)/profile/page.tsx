import type { Metadata } from "next";
import Link from "next/link";
import { becomeAuthor } from "@/app/actions";
import { requireUser } from "@/lib/auth/guards";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage() {
  const user = await requireUser();
  return (
    <>
      <h1>Profile</h1>
      <dl className="details">
        <dt>Name</dt>
        <dd>{user.name}</dd>
        <dt>Email</dt>
        <dd>{user.email}</dd>
        <dt>Account</dt>
        <dd>{user.isAuthor ? "Author" : "Reader"}</dd>
      </dl>
      {user.isAuthor ? (
        <Link className="button" href="/publish">
          Publish a book
        </Link>
      ) : (
        <form action={becomeAuthor} className="card stack">
          <h2>Publish your own books</h2>
          <p className="muted">
            Become an author to upload books. You keep your shelves and reviews.
          </p>
          <button>Become an author</button>
        </form>
      )}
    </>
  );
}
