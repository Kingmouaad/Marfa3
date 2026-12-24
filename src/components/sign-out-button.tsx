"use client";

import { useRouter } from "next/navigation";
import { signOut } from "@/lib/auth/client";

export function SignOutButton() {
  const router = useRouter();

  return (
    <button
      type="button"
      className="danger"
      onClick={async () => {
        await signOut();
        router.push("/");
        router.refresh();
      }}
    >
      Log out
    </button>
  );
}
