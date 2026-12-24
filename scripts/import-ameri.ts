/**
 * Adds Dr. Sami Ameri's books from https://almobadarah.com/publications.
 *
 *   npm run db:import-ameri        (safe to repeat: skips books already added)
 *
 * Books the site only lists, without a PDF, are added without a file. They are
 * published by an account in the author's name that has no password, so nobody
 * can sign in as him.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { detectBookFormat, detectImageType } from "../src/lib/book-files.ts";
import type { Category } from "../src/lib/book-schema.ts";
import { db } from "../src/prisma/db.ts";

const SITE = "https://almobadarah.com";
const EMAIL = "sami-ameri@marfa3.invalid"; // .invalid can never be a real address
// The site has no categories. Everything else is comparative religion.
const CATEGORY: Record<string, Category> = {
  "book-3": "science", "book-44": "philosophy", "book-53": "philosophy",
};

async function download(url: string) {
  const res = await fetch(new URL(url, SITE), { signal: AbortSignal.timeout(100_000) });
  if (!res.ok) throw new Error(`${url} answered ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}
const page = async (path: string) => new TextDecoder().decode(await download(path));

const ENTITIES: Record<string, string> = {
  nbsp: " ", amp: "&", quot: '"', lt: "<", gt: ">", ndash: "–", mdash: "—",
  lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", laquo: "«", raquo: "»", hellip: "…",
};
const plain = (text: string) =>
  text
    .replace(/&#(\d+);/g, (_, code) => String.fromCodePoint(Number(code)))
    .replace(/&(\w+);/g, (all, name) => ENTITIES[name] ?? all)
    .replace(/\s+/g, " ")
    .trim();

type Node = {
  "@type": string; "@id"?: string; name: string; description: string; url: string;
  author: { name: string }; workExample?: { url: string };
};

/** Each page describes its book in JSON-LD, for search engines. */
async function readBook(slug: string) {
  const html = await page(`/publications/${slug}`);
  const json = html.match(/<script type="application\/ld\+json">([^]*?)<\/script>/);
  const graph: Node[] = json ? JSON.parse(json[1]!)["@graph"] : [];
  const book = graph.find((n) => n["@type"] === "Book");
  if (!book) throw new Error(`${slug}: no book on the page`);
  const name = plain(book.name);
  return {
    // Some link to a shop or a list of distributors instead.
    pdf: book.workExample?.url.endsWith(".pdf") ? book.workExample.url : undefined,
    image: graph.find((n) => n["@id"]?.endsWith("#cover"))?.url,
    details: {
      name,
      writer: plain(book.author.name),
      description: plain(book.description).slice(0, 5000),
      category: CATEGORY[slug] ?? ("religion" as const),
      language: /\p{Script=Arabic}{2}/u.test(name) ? "Arabic" : "English", // the site says Arabic for all
    },
  };
}

async function main() {
  const list = await page("/publications");
  const slugs = [...new Set([...list.matchAll(/\/publications\/(book-\d+)/g)].map((m) => m[1]!))];
  if (!slugs.length) throw new Error("No books found: has the site changed?");

  const users = db.orm.public.User;
  const user =
    (await users.where({ email: EMAIL }).first()) ??
    (await users.create({ id: randomUUID(), name: "د. سامي عامري", email: EMAIL, isAuthor: true }));
  const existing = await db.orm.public.Book.where({ publisherId: user.id }).select("name").all();
  const have = new Set(existing.map((b) => b.name));

  let added = 0;
  let failed = 0;
  async function worker() {
    for (let slug = slugs.pop(); slug; slug = slugs.pop()) {
      try {
        const { details, pdf, image } = await readBook(slug);
        if (have.has(details.name)) continue;
        const [file, cover] = await Promise.all([
          pdf ? download(pdf) : null,
          image ? download(image) : null,
        ]);
        if (file && detectBookFormat(file) !== "pdf") throw new Error("not a PDF");
        const contentType = cover && detectImageType(cover);
        await db.transaction(async ({ orm }) => {
          const { id: bookId } = await orm.public.Book.create({ ...details, publisherId: user.id });
          if (file) {
            await orm.public.BookFile.create({ bookId, format: "pdf", size: file.length, data: file });
          }
          if (cover && contentType) await orm.public.BookCover.create({ bookId, contentType, data: cover });
        });
        added++;
        console.log(`${slug}  ${details.name}${file ? "" : "  (no file on the site)"}${contentType ? "" : "  (no cover)"}`);
      } catch (error) {
        failed++;
        console.error(`${slug} failed:`, error instanceof Error ? error.message : error);
      }
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()]);
  console.log(`Added ${added}, already there ${have.size}, failed ${failed}.`);
  if (failed) process.exitCode = 1;
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.close();
}
