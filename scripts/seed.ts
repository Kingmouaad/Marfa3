/**
 * Fills a local database with sample accounts, shelves, reviews and real
 * public-domain books downloaded from Project Gutenberg.
 *
 *   npm run db:seed        (safe to repeat: does nothing once seeded)
 */
import "dotenv/config";
import { auth } from "../src/lib/auth/server.ts";
import { detectBookFormat, detectImageType } from "../src/lib/book-files.ts";
import type { Category, ShelfState } from "../src/lib/book-schema.ts";
import { db } from "../src/prisma/db.ts";

const PASSWORD = "marfa3-demo";
const BOOKS: [id: number, name: string, writer: string, category: Category, description: string][] = [
  [84, "Frankenstein", "Mary Shelley", "fiction", "A young scientist brings a creature to life and abandons it. The creature learns to speak, to read and to want what every person wants, and comes looking for the one who made it."],
  [1228, "On the Origin of Species", "Charles Darwin", "science", "Darwin's case that species change over time through natural selection, built from years of evidence on pigeons, barnacles, fossils and islands."],
  [2680, "Meditations", "Marcus Aurelius", "philosophy", "Private notes a Roman emperor wrote to himself about duty, anger, death and keeping a steady mind."],
  [20203, "Autobiography of Benjamin Franklin", "Benjamin Franklin", "biography", "Franklin tells how a runaway printer's apprentice made himself a writer, inventor and public figure."],
  [11, "Alice's Adventures in Wonderland", "Lewis Carroll", "children", "Alice follows a rabbit down a hole into a place where size, time and manners all stop behaving."],
  [35, "The Time Machine", "H. G. Wells", "fiction", "An inventor travels to the year 802,701 and finds that humanity has split into two very different peoples."],
  [132, "The Art of War", "Sun Tzu", "history", "Thirteen short chapters on strategy, from ancient China, with notes by the translator Lionel Giles."],
];
const SHELVES: [reader: number, book: number, state: ShelfState][] = [
  [0, 0, "reading"], [0, 2, "half"], [0, 4, "want"], [0, 5, "want"],
  [1, 0, "half"], [1, 1, "reading"], [1, 2, "want"], [1, 6, "reading"],
  [2, 0, "want"], [2, 2, "reading"], [2, 3, "half"],
];
const REVIEWS: [reader: number, book: number, body: string][] = [
  [0, 0, "Sadder and kinder than the films led me to expect. The creature's own chapters are the best part."],
  [1, 6, "Very short, but I keep going back to single lines. The translator's notes help a lot."],
  [0, 2, "Good a page at a time in the morning. Some passages repeat, which makes sense for a diary."],
  [2, 3, "Funny in places. His list of virtues and how badly he kept to it made me like him."],
];

async function download(id: number, file: string) {
  const res = await fetch(`https://www.gutenberg.org/cache/epub/${id}/${file}`, {
    signal: AbortSignal.timeout(60_000),
  });
  if (!res.ok) throw new Error(`Book ${id}: ${file} answered ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

async function main() {
  // The accounts below have a published password, so never on a shared server.
  const host = new URL(process.env.DATABASE_URL ?? "postgresql://unset").hostname;
  if (!["localhost", "127.0.0.1", "[::1]"].includes(host)) {
    throw new Error(`Refusing to seed "${host}": only local databases are seeded`);
  }
  if (await db.orm.public.User.where({ email: "author@example.com" }).first()) {
    console.log("Already seeded.");
    return;
  }

  // Download first, so a network failure leaves the database untouched.
  const downloads = await Promise.all(
    BOOKS.map(async ([id]) => {
      const [txt, epub, cover] = await Promise.all([
        download(id, `pg${id}.txt`),
        download(id, `pg${id}-images-3.epub`),
        download(id, `pg${id}.cover.medium.jpg`),
      ]);
      const contentType = detectImageType(cover);
      if (detectBookFormat(txt) !== "txt" || detectBookFormat(epub) !== "epub" || !contentType) {
        throw new Error(`Book ${id}: unexpected file contents`);
      }
      return { txt, epub, cover, contentType };
    }),
  );

  const signUp = async (name: string, email: string, isAuthor: boolean) =>
    (await auth.api.signUpEmail({ body: { name, email, password: PASSWORD, isAuthor } })).user.id;
  const readers = [
    await signUp("Sara Benali", "reader@example.com", false),
    await signUp("Omar Haddad", "omar@example.com", false),
  ];
  const publisherId = await signUp("Lina Mansouri", "author@example.com", true);
  readers.push(publisherId);

  await db.transaction(async ({ orm }) => {
    const books: string[] = [];
    for (const [i, [, name, writer, category, description]] of BOOKS.entries()) {
      const { txt, epub, cover, contentType } = downloads[i]!;
      const { id: bookId } = await orm.public.Book.create({
        name, writer, category, description, publisherId,
      });
      books.push(bookId);
      await orm.public.BookFile.create({ bookId, format: "txt", size: txt.length, data: txt });
      await orm.public.BookFile.create({ bookId, format: "epub", size: epub.length, data: epub });
      await orm.public.BookCover.create({ bookId, contentType, data: cover });
    }
    for (const [reader, book, state] of SHELVES) {
      await orm.public.ShelfEntry.create({ userId: readers[reader]!, bookId: books[book]!, state });
    }
    for (const [reader, book, body] of REVIEWS) {
      await orm.public.Review.create({ userId: readers[reader]!, bookId: books[book]!, body });
    }
  });
  console.log(
    `Seeded ${BOOKS.length} books. Sign in as author@example.com or reader@example.com, password ${PASSWORD}`,
  );
}

try {
  await main();
} catch (error) {
  console.error(error);
  process.exitCode = 1;
} finally {
  await db.close();
}
