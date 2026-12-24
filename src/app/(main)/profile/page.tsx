import type { Metadata } from "next";
import Link from "next/link";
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
      ) : null}
    </>
  );
}
