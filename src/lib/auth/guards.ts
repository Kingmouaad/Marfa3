import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth/server";

/** The signed-in user, or null. Looked up once per request. */
export const getUser = cache(async () => {
  const session = await auth.api.getSession({ headers: await headers() });
  return session?.user ?? null;
});

/** Call first in every private page and server action. */
export async function requireUser() {
  return (await getUser()) ?? redirect("/auth/login");
}

/** Readers are sent to their profile, where they can become authors. */
export async function requireAuthor() {
  const user = await requireUser();
  if (!user.isAuthor) redirect("/profile");
  return user;
}
