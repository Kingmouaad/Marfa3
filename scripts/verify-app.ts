/**
 * Boots the production build the way Composer does and walks the login, shelf,
 * review and publishing flows over HTTP. BETTER_AUTH_* and DATABASE_URL are blanked for the app, so this
 * fails if the secret, public URL or database stop arriving through service.ts.
 *
 *   npm run build
 *   DATABASE_URL=postgresql://... npm run app:verify
 */
import "dotenv/config";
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

const run = randomUUID();
const email = `verify-${run}@example.com`;
const authorEmail = `verify-author-${run}@example.com`;
const otherEmail = `verify-other-${run}@example.com`;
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

/** Submits a server-rendered form the way a browser without JavaScript would. */
async function submit(
  path: string,
  marker: string,
  cookie: string,
  fields: Record<string, string> = {},
) {
  const html = await (await get(path, cookie)).text();
  const form = html
    .split("<form")
    .slice(1)
    .map((part) => part.slice(0, part.indexOf("</form>")))
    .find((part) => part.includes(marker));
  assert.ok(form, `${path} has a form containing "${marker}"`);
  const body = new FormData();
  for (const [input] of form.matchAll(/<input[^>]*type="hidden"[^>]*>/g)) {
    const attr = (name: string) =>
      (input.match(new RegExp(` ${name}="([^"]*)"`))?.[1] ?? "")
        .replaceAll("&quot;", '"')
        .replaceAll("&amp;", "&");
    body.append(attr("name"), attr("value"));
  }
  for (const [name, value] of Object.entries(fields)) body.append(name, value);
  const res = await fetch(origin + path, {
    method: "POST",
    headers: { origin, cookie },
    body,
    redirect: "manual",
  });
  assert.ok(res.status < 400, `${path} "${marker}" answered ${res.status}`);
  return res;
}

/** Publishes a book, or changes `book` when given. */
async function publish(
  cookie: string,
  files: [string, BlobPart][],
  name = "x",
  book = "",
  extra: Record<string, string> = {},
) {
  const form = new FormData();
  form.set("name", name);
  form.set("writer", "Verify Writer");
  form.set("description", "A book used by the check script.");
  form.set("category", "science");
  form.set("language", "French");
  form.set("year", "1905");
  for (const [file, data] of files) form.append("files", new Blob([data]), file);
  const png = Buffer.from("89504e470d0a1a0a00", "hex");
  if (!book) form.set("cover", new Blob([png]), "cover.png");
  for (const [key, value] of Object.entries(extra)) form.set(key, value);
  return fetch(`${origin}/api${book || "/books"}`, {
    method: book ? "PATCH" : "POST",
    headers: { origin, cookie },
    body: form,
  });
}

async function verifyBooks(reader: string) {
  const text = async (path: string, cookie = reader) =>
    (await get(path, cookie)).text();

  // Permissions
  for (const path of ["/tracking", "/comments", "/profile", "/year", "/publish"]) {
    const res = await get(path);
    assert.equal(res.status, 307, `${path} is private`);
    assert.equal(res.headers.get("location"), "/auth/login");
  }
  const pdf = "%PDF-1.4 verify";
  assert.equal((await get("/publish", reader)).headers.get("location"), "/dashboard");
  assert.equal((await publish("", [["a.pdf", pdf]])).status, 401);
  assert.equal((await publish(reader, [["a.pdf", pdf]])).status, 403);

  // Publishing
  const signUp = await post("/sign-up/email", {
    name: "Verify Author",
    email: authorEmail,
    password,
    isAuthor: true,
  });
  const author = cookieOf(signUp);
  assert.equal((await get("/publish", author)).status, 200, "author can publish");
  const fake = Buffer.from([0x4d, 0x5a, 0x00, 0x01]);
  assert.equal((await publish(author, [["virus.pdf", fake]])).status, 400);
  assert.equal((await publish(author, [])).status, 400);
  const name = `100% Verify_${run}`;
  const created = await publish(author, [["a.pdf", pdf], ["a.txt", "plain سلام"]], name);
  assert.equal(created.status, 201, "book is published");
  const book = `/books/${(await created.json()).id}`;

  // Search: by name, any case, with % and _ taken literally
  const find = (q: string, more = "") =>
    text(`/search?q=${encodeURIComponent(q)}${more}`, "");
  assert.ok((await find(`100% VERIFY_${run}`)).includes(book), "search ignores case");
  assert.ok(!(await find(`100_ Verify_${run}`)).includes(book), "wildcards are literal");
  assert.ok((await find(run, "&category=science")).includes(book), "category matches");
  assert.ok(!(await find(run, "&category=history")).includes(book), "category excludes");
  const filter = "&language=French&century=19&category=history&category=science";
  assert.ok((await find(run, filter)).includes(book), "filters combine");
  assert.ok(!(await find(run, "&language=Arabic")).includes(book), "language excludes");
  assert.ok(!(await find(run, "&century=18")).includes(book), "century excludes");
  assert.ok(!(await find(run, "&stars=4")).includes(book), "unrated books have no stars");
  assert.equal((await get("/search?category=nope&stars=9&page=-1&sort=x")).status, 200);

  // Reading and downloading
  const page = await text(book);
  const files = [...new Set(page.match(/\/api\/files\/[\w-]+/g))];
  assert.equal(files.length, 2, "both versions are offered");
  assert.equal((await get(files[0]!)).status, 401, "files need an account");
  const bodies = await Promise.all(files.map((f) => text(f)));
  assert.deepEqual(bodies.sort(), [pdf, "plain سلام"]);
  const saved = await get(files[0]!, reader);
  assert.match(saved.headers.get("content-disposition")!, /^attachment/);
  const viewed = await get(`${files[0]}?view=1`, reader);
  assert.match(viewed.headers.get("content-disposition")!, /^inline/);
  assert.ok((await text(`${book}/read`)).includes("pdf-reader"), "PDF opens in our reader");
  assert.ok(
    (await text(`${book}/read?format=txt`)).includes("plain سلام</p>"),
    "text is typeset in the app",
  );
  assert.equal((await get(`${book}/read`)).status, 307, "reader needs an account");
  const cover = await get(`/api/covers/${book.slice("/books/".length)}`);
  assert.equal(cover.headers.get("content-type"), "image/png");

  // Editing: only by the author who published it
  const other = cookieOf(
    await post("/sign-up/email", { name: "Other Author", email: otherEmail, password, isAuthor: true }),
  );
  assert.equal((await publish("", [], name, book)).status, 401);
  assert.equal((await publish(reader, [], name, book)).status, 403);
  assert.equal((await publish(other, [], "Stolen", book)).status, 404);
  assert.equal((await get(`${book}/edit`, other)).status, 404, "edit page is private");
  assert.ok(!(await text(book, other)).includes(`${book}/edit`), "no edit link for others");
  assert.ok((await text(book, author)).includes(`${book}/edit`), "edit link for the author");
  assert.equal((await publish(author, [], "", book)).status, 400, "edits are validated");
  const edited = { description: "Edited words.", year: "" };
  assert.equal((await publish(author, [], name, book, edited)).status, 200, "book is edited");
  const after = await text(book);
  assert.ok(after.includes("Edited words.") && !after.includes("1905"), "details changed");
  assert.equal(new Set(after.match(/\/api\/files\/[\w-]+/g)).size, 2, "files are kept");
  const swap = await publish(author, [["b.txt", "second edition"]], name, book, { remove: "pdf", removeCover: "on" });
  assert.equal(swap.status, 200);
  assert.ok((await text(`${book}/read`)).includes("second edition</p>"), "file is replaced");
  assert.ok(!(await text(`${book}?tab=versions`)).includes("PDF</strong>"), "version is removed");
  assert.equal((await get(`/api/covers/${book.slice("/books/".length)}`)).status, 404, "cover is removed");
  assert.equal((await publish(author, [], name, book, { remove: "txt" })).status, 400, "one file stays");

  // Shelves
  const signedOut = await submit(book, 'value="reading"', "", { state: "reading" });
  assert.equal(signedOut.headers.get("location"), "/auth/login");
  await submit(book, 'value="reading"', reader, { state: "reading" });
  assert.ok((await text("/tracking")).includes(name), "book is shelved");
  await submit(book, 'value="reading"', reader, { state: "half" });
  assert.match(
    await text(book),
    /<button[^>]*aria-pressed="true"[^>]*>Half read/,
  );
  assert.ok((await text("/trending", "")).includes(book), "book is trending");
  assert.ok((await text("/", "")).includes(book), "book is on the home page");
  assert.ok(!(await text("/tracking", author)).includes(name), "shelves are private");

  // Ratings count without words, and stay out of the feed
  await submit(book, "Rate 4 of 5", reader, { stars: "4" });
  assert.ok((await find(run, "&stars=4")).includes(book), "rating is counted");
  assert.ok((await text("/tracking")).includes("Half read"), "rating keeps the shelf");
  assert.ok(!(await text("/feed", "")).includes(name), "a bare rating is not in the feed");

  // Reviews
  const opinion = `Opinion ${run}`;
  await submit(book, 'name="body"', reader, { stars: "5", body: opinion });
  assert.ok((await text("/feed", "")).includes(opinion), "review is in the feed");
  assert.ok((await text("/comments")).includes(opinion), "review is in my reviews");
  assert.ok(!(await text("/comments", author)).includes(opinion), "my reviews are mine");
  assert.ok((await find(run, "&stars=4")).includes("5.0"), "review replaces the rating");
  await submit(book, 'name="body"', reader, { stars: "2", body: `${opinion} edited`, spoiler: "on" });
  const feed = await text("/feed", "");
  assert.ok(feed.includes(`${opinion} edited`), "review is edited");
  assert.ok(feed.includes("contains spoilers"), "spoilers are marked");
  assert.ok(!(await find(run, "&stars=4")).includes(book), "rating went down");
  assert.ok(!(await text(book, author)).includes(">Delete<"), "not the author's review");

  // Rating an unshelved book finishes it, and the year counts it
  await submit(book, "Rate 3 of 5", author, { stars: "3" });
  assert.ok((await text("/profile?shelf=read", author)).includes(book), "book is finished");
  assert.ok((await text("/year", author)).includes("Science"), "year counts the category");

  // Likes switch on and off
  const reviewLiked = async () =>
    /aria-pressed="true"[^>]*>Like/.test((await text("/comments")));
  await submit("/comments", ">Like", reader);
  assert.ok(await reviewLiked(), "like is on");
  await submit("/comments", ">Like", reader);
  assert.ok(!(await reviewLiked()), "like is off");

  // Removing
  await submit("/comments", ">Delete<", reader);
  assert.ok(!(await text("/feed", "")).includes(opinion), "review is deleted");
  await submit(book, 'value="remove"', reader, { state: "remove" });
  assert.ok(!(await text("/tracking")).includes(name), "book is removed");

  // Deleting takes everything with it
  await submit(book, 'value="reading"', reader, { state: "reading" });
  await submit(`${book}/edit`, "Delete for good", author);
  assert.equal((await get(book)).status, 404, "book is deleted");
  assert.ok(!(await text("/tracking")).includes(name), "and leaves the shelves");

  // The choice made at registration is final
  await post("/update-user", { isAuthor: true }, reader);
  assert.equal((await get("/publish", reader)).status, 307, "still a reader");
  const renamed = await post("/update-user", { name: "Renamed" }, reader);
  assert.equal(renamed.status, 200, "other details can change");
  assert.ok((await text("/profile")).includes("Renamed"), "name is updated");
}

let failed = false;
try {
  for (let i = 0; ; i++) {
    try {
      await get("/auth/login");
      break;
    } catch (error) {
      if (i === 40) throw error;
      await new Promise((r) => setTimeout(r, 250));
    }
  }

  const redirect = await get("/dashboard");
  assert.equal(redirect.status, 307, "dashboard redirects when signed out");
  assert.equal(redirect.headers.get("location"), "/auth/login");

  const signUp = await post("/sign-up/email", { name: "Verify", email, password });
  assert.equal(signUp.status, 200, "sign up");
  assert.match(signUp.headers.getSetCookie().join(), /HttpOnly/i);
  let cookie = cookieOf(signUp);

  const dashboard = await get("/dashboard", cookie);
  assert.equal(dashboard.status, 200, "dashboard opens when signed in");
  assert.ok((await dashboard.text()).includes("Continue reading"), "dashboard content");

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

  await verifyBooks(cookie);
  console.log("app:verify passed");
} catch (error) {
  failed = true;
  console.error(error);
} finally {
  const db = postgres<Contract>({ contractJson, url });
  await db.orm.public.User.where((u) =>
    u.email.in([email, authorEmail, otherEmail]),
  ).deleteAndCount();
}
// The booted server has no close(); exiting stops it.
process.exit(failed ? 1 : 0);
