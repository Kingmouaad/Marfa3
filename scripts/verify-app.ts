/**
 * Boots the production build the way Composer does and walks the login flow
 * over HTTP. BETTER_AUTH_* and DATABASE_URL are blanked for the app, so this
 * fails if the secret, public URL or database stop arriving through service.ts.
 *
 *   npm run build
 *   DATABASE_URL=postgresql://... npm run app:verify
 */
import assert from "node:assert/strict";
import { randomBytes, randomUUID } from "node:crypto";
import { pathToFileURL } from "node:url";
import { envSecret } from "@prisma/composer-prisma-cloud";
import { bootstrapService } from "@prisma/composer-prisma-cloud/testing";
import { standaloneServerPath } from "@prisma/composer/nextjs/control";
import postgres from "@prisma/orm-postgres/runtime";
import service from "../service.ts";
import type { Contract } from "../src/prisma/contract.d.ts";
import contractJson from "../src/prisma/contract.json" with { type: "json" };

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is required");
const port = Number(process.env.VERIFY_PORT ?? 3987);
const origin = `http://localhost:${port}`;

Object.assign(process.env, {
  HOSTNAME: "localhost", // Next binds to this; Git Bash presets it to the machine name
  DATABASE_URL: "",
  BETTER_AUTH_SECRET: "",
  BETTER_AUTH_URL: "",
  COMPOSER_ORIGIN: JSON.stringify(origin),
  VERIFY_AUTH_SECRET: randomBytes(32).toString("base64"),
});

await bootstrapService(
  service,
  {
    service: { port },
    inputs: { database: { url } },
    input: { authSecret: envSecret("VERIFY_AUTH_SECRET") },
  },
  async () => {
    await import(
      pathToFileURL(standaloneServerPath(service.build as never)).href
    );
  },
);

const email = `verify-${randomUUID()}@example.com`;
const password = "correct horse battery staple";

const get = (path: string, cookie = "") =>
  fetch(origin + path, { headers: { cookie }, redirect: "manual" });
const post = (path: string, body: object, cookie = "", from = origin) =>
  fetch(`${origin}/api/auth${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", origin: from, cookie },
    body: JSON.stringify(body),
  });
const cookieOf = (res: Response) =>
  res.headers.getSetCookie().map((c) => c.split(";")[0]).join("; ");

let failed = false;
try {
  for (let i = 0; ; i++) {
    try {
      await get("/sign-in");
      break;
    } catch (error) {
      if (i === 40) throw error;
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  const redirect = await get("/dashboard");
  assert.equal(redirect.status, 307, "dashboard redirects when signed out");
  assert.equal(redirect.headers.get("location"), "/sign-in");

  const signUp = await post("/sign-up/email", { name: "Verify", email, password });
  assert.equal(signUp.status, 200, "sign up");
  assert.match(signUp.headers.getSetCookie().join(), /HttpOnly/i);
  let cookie = cookieOf(signUp);

  const dashboard = await get("/dashboard", cookie);
  assert.equal(dashboard.status, 200, "dashboard opens when signed in");
  assert.ok((await dashboard.text()).includes(email));

  const foreign = await post("/sign-out", {}, cookie, "https://evil.example");
  assert.equal(foreign.status, 403, "requests from another origin are refused");

  assert.equal((await post("/sign-out", {}, cookie)).status, 200, "sign out");
  assert.equal((await get("/dashboard", cookie)).status, 307, "old cookie is dead");

  const wrong = await post("/sign-in/email", { email, password: "wrong-password" });
  assert.equal(wrong.status, 401, "wrong password");

  const signIn = await post("/sign-in/email", { email, password });
  assert.equal(signIn.status, 200, "sign in");
  cookie = cookieOf(signIn);
  assert.equal((await get("/dashboard", cookie)).status, 200, "dashboard again");
  console.log("app:verify passed");
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  const db = postgres<Contract>({ contractJson, url });
  await db.orm.public.User.where({ email }).deleteAndCount();
}
// The booted server has no close(); exiting stops it.
process.exit(failed ? 1 : 0);
