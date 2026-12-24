"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { signUp } from "@/lib/auth/client";
import { signUpSchema } from "@/lib/auth/schema";

export default function SignUpPage() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setPending(true);

    const formData = new FormData(event.currentTarget);
    const parsed = signUpSchema.safeParse({
      name: formData.get("name"),
      email: formData.get("email"),
      password: formData.get("password"),
    });

    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message ?? "Invalid input");
      setPending(false);
      return;
    }

    const result = await signUp.email({
      ...parsed.data,
      isAuthor: formData.get("role") === "author",
    });
    setPending(false);

    if (result.error) {
      setError(result.error.message ?? "Sign up failed");
      return;
    }

    router.push("/dashboard");
    router.refresh();
  }

  // post: if sent before the page is ready, the password must not land in the address.
  return (
    <form method="post" className="card" onSubmit={handleSubmit}>
        <h1>Create your account</h1>

        <label>
          Name
          <input name="name" type="text" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          Password
          <input
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            required
          />
        </label>

        <fieldset className="roles">
          <legend>I am joining as</legend>
          <label>
            <input name="role" type="radio" value="reader" required />
            <span>
              A reader
              <span className="muted small">Shelve, read and review books</span>
            </span>
          </label>
          <label>
            <input name="role" type="radio" value="author" />
            <span>
              An author
              <span className="muted small">All of that, and publish your own</span>
            </span>
          </label>
          <p className="muted small">You cannot change this later.</p>
        </fieldset>

        {error ? <p className="error" role="alert">{error}</p> : null}

        <button type="submit" disabled={pending}>
          {pending ? "Creating…" : "Create account"}
        </button>

        <p className="muted">
          Already a member? <Link href="/auth/login">Log in</Link>
        </p>
      </form>
  );
}
