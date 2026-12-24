import Link from "next/link";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="auth">
      <Link className="brand" href="/">
        Marfa3
      </Link>
      {children}
    </main>
  );
}
