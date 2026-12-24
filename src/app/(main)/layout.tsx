import Form from "next/form";
import Link from "next/link";
import { Avatar } from "@/components/avatar";
import { Brand } from "@/components/brand";
import { Menu } from "@/components/menu";
import { NavLink } from "@/components/nav-link";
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
      <a className="skip" href="#main">Skip to content</a>
      <header className="nav">
        <div>
          <Brand />
          <Form action="/search" className="search" role="search">
            <input
              name="q"
              type="search"
              placeholder="Search books, authors…"
              aria-label="Search books and authors"
            />
          </Form>
          <nav aria-label="Main">
            <NavLink href="/">Discover</NavLink>
            <NavLink href="/trending">Trending</NavLink>
            <NavLink href="/feed">Feed</NavLink>
            {user?.isAuthor ? <NavLink href="/publish">Publish</NavLink> : null}
          </nav>
          {user ? (
            <Menu className="account" title="Your account" label={<Avatar name={user.name} />}>
              <p>
                <strong>{user.name}</strong>
                <span className="muted small">{user.isAuthor ? "Author" : "Reader"}</span>
              </p>
              <Link href="/dashboard">Dashboard</Link>
              <Link href="/tracking">My shelves</Link>
              <Link href="/comments">My reviews</Link>
              <Link href="/year">Year in review</Link>
              <Link href="/profile">Profile</Link>
              <SignOutButton />
            </Menu>
          ) : (
            <div className="join">
              <Link href="/auth/login">Log in</Link>
              <Link className="button small" href="/auth/register">Sign up</Link>
            </div>
          )}
        </div>
      </header>
      <main id="main" className="site-page">{children}</main>
      <footer className="foot">
        <Brand />
        <p>A harbor for readers.</p>
      </footer>
    </>
  );
}
