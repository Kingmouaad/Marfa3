import Link from "next/link";
import { SignOutButton } from "@/components/sign-out-button";
import { getUser } from "@/lib/auth/guards";

export const dynamic = "force-dynamic";

export default async function MainLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await getUser();
  return (
    <>
      <header className="nav">
        <Link className="brand" href="/">
          Marfa3
        </Link>
        <nav aria-label="Main">
          <Link href="/search">Search</Link>
          <Link href="/trending">Trending</Link>
          <Link href="/feed">Feed</Link>
          {user ? (
            <>
              <Link href="/tracking">My shelves</Link>
              <Link href="/comments">My reviews</Link>
              {user.isAuthor ? <Link href="/publish">Publish</Link> : null}
            </>
          ) : null}
        </nav>
        <div className="nav-end">
          {user ? (
            <>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/profile">Profile</Link>
              <SignOutButton />
            </>
          ) : (
            <>
              <Link href="/auth/login">Sign in</Link>
              <Link className="button" href="/auth/register">
                Join
              </Link>
            </>
          )}
        </div>
      </header>
      <main className="page">{children}</main>
    </>
  );
}
