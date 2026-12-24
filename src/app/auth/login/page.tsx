"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signIn } from "@/lib/auth/client";
import { signInSchema } from "@/lib/auth/schema";

export default function SignInPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const parsed = signInSchema.safeParse({
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      setPending(false);
      return;
    }

    const result = await signIn.email(parsed.data);
    setPending(false);

    if (result.error) {
      setError(result.error.message ?? "Sign in failed");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  // post: if sent before the page is ready, the password must not land in the address.
  return (
    <form method="post" className="card" onSubmit={handleSubmit}>
        <h1>Welcome back</h1>

        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </label>

        {error ? <p className="error" role="alert">{error}</p> : null}

        <button type="submit" disabled={pending}>
          {pending ? "Logging in…" : "Log in"}
        </button>

        <p className="muted">
          New to Marfa3? <Link href="/auth/register">Create an account</Link>
        </p>
      </form>
  );
}
