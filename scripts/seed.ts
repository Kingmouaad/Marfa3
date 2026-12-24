/**
 * Fills the database with real public-domain books from Project Gutenberg.
 *
 *   npm run db:seed        (safe to repeat: does nothing once seeded)
 *
 * A local database also gets demo accounts with shelves and reviews. Their
 * password is public, so any other database gets the books only, published by
 * an account that has no password and cannot sign in.
 */
import "dotenv/config";
import { randomUUID } from "node:crypto";
import { auth } from "../src/lib/auth/server.ts";
import { detectBookFormat } from "../src/lib/book-files.ts";
import type { Category, ShelfState } from "../src/lib/book-schema.ts";
import { db } from "../src/prisma/db.ts";

const PASSWORD = "marfa3-demo";
const LIBRARY = "library@marfa3.invalid"; // .invalid can never be a real address

type Seed = [id: number, name: string, writer: string, year: number | null, category: Category, description: string, language?: string];
const BOOKS: Seed[] = [
  [84, "Frankenstein", "Mary Shelley", 1818, "fiction", "A young scientist brings a creature to life and abandons it. The creature learns to speak, to read and to want what every person wants, and comes looking for the one who made it."],
  [1228, "On the Origin of Species", "Charles Darwin", 1859, "science", "Darwin's case that species change over time through natural selection, built from years of evidence on pigeons, barnacles, fossils and islands."],
  [2680, "Meditations", "Marcus Aurelius", null, "philosophy", "Private notes a Roman emperor wrote to himself about duty, anger, death and keeping a steady mind. He never meant anyone else to read them."],
  [20203, "Autobiography of Benjamin Franklin", "Benjamin Franklin", 1791, "biography", "Franklin tells how a runaway printer's apprentice made himself a writer, inventor and public figure."],
  [11, "Alice's Adventures in Wonderland", "Lewis Carroll", 1865, "children", "Alice follows a rabbit down a hole into a place where size, time and manners all stop behaving."],
  [35, "The Time Machine", "H. G. Wells", 1895, "fiction", "An inventor travels to the year 802,701 and finds that humanity has split into two very different peoples."],
  [132, "The Art of War", "Sun Tzu", null, "history", "Thirteen short chapters on strategy from ancient China, with notes by the translator Lionel Giles."],
  [1342, "Pride and Prejudice", "Jane Austen", 1813, "fiction", "Elizabeth Bennet decides within one evening that Mr. Darcy is the proudest man alive. It takes both of them most of a year to find out how wrong they were."],
  [2701, "Moby Dick", "Herman Melville", 1851, "fiction", "Ishmael signs on to a whaling ship and learns too late that its captain has only one whale in mind."],
  [345, "Dracula", "Bram Stoker", 1897, "fiction", "Told in letters, diaries and telegrams: a count leaves his castle for London, and a small group of friends works out what he is."],
  [1497, "The Republic", "Plato", null, "philosophy", "Socrates is asked a simple question, what is justice, and answers by building an entire city out of talk."],
  [174, "The Picture of Dorian Gray", "Oscar Wilde", 1890, "fiction", "A beautiful young man stays young while his portrait grows old and cruel in a locked room upstairs."],
  [1661, "The Adventures of Sherlock Holmes", "Arthur Conan Doyle", 1892, "fiction", "Twelve cases from Baker Street, including the one woman who outwitted Holmes."],
  [205, "Walden", "Henry David Thoreau", 1854, "philosophy", "Two years in a cabin by a pond, and what a person actually needs in order to live."],
  [58585, "The Prophet", "Kahlil Gibran", 1923, "philosophy", "As his ship comes into harbor, Almustafa is asked by the people of Orphalese to speak once more: on love, on work, on children, on parting."],
  [128, "The Arabian Nights Entertainments", "Andrew Lang", 1898, "children", "Scheherazade saves her own life by never quite finishing a story. Sindbad, Aladdin and the rest, retold for younger readers."],
  [4650, "Candide", "Voltaire", 1759, "fiction", "Chassé du plus beau des châteaux, Candide parcourt le monde et ses catastrophes en compagnie d'un maître pour qui tout est au mieux.", "French"],
  [800, "Le Tour du monde en quatre-vingts jours", "Jules Verne", 1872, "fiction", "Phileas Fogg parie sa fortune qu'il fera le tour du monde en quatre-vingts jours, et part le soir même.", "French"],
  [2814, "Dubliners", "James Joyce", 1914, "fiction", "Fifteen quiet stories about people in one city, each caught at the moment they see their life clearly."],
  [1080, "A Modest Proposal", "Jonathan Swift", 1729, "history", "Swift suggests, with perfect politeness, what the rich of Ireland might do with the children of the poor."],
];

const READERS = [
  ["Sara Benali", "reader@example.com"], ["Omar Haddad", "omar@example.com"],
  ["Nadia Kaci", "nadia@example.com"], ["Yusuf Amrani", "yusuf@example.com"],
  ["Maraam Tahir", "maraam@example.com"],
] as const;
type Entry = [book: number, state: ShelfState, stars?: number, body?: string, spoiler?: boolean];
// One list per reader above, then the author.
const SHELVES: Entry[][] = [
  [
    [84, "read", 5, "Sadder and kinder than the films led me to expect. The creature's own chapters are the best part."],
    [2680, "reading", 4], [11, "want"], [35, "want"], [1342, "read", 5], [58585, "half"], [174, "read", 4], [1080, "read", 3],
  ],
  [
    [132, "read", 4, "Very short, but I keep going back to single lines. The translator's notes help a lot."],
    [84, "half"], [1228, "reading"], [345, "read", 4], [1342, "want"], [58585, "read", 5],
  ],
  [
    [58585, "read", 5, "I read this in one sitting and then started again from the first page. The chapter on children should be handed to every parent."],
    [84, "read", 4], [1342, "read", 5], [174, "reading"], [4650, "read", 4], [2701, "want"], [2680, "read", 5],
  ],
  [
    [174, "read", 5, "The portrait is the least frightening thing in the house. When he finally takes the knife to it, you already know who he is really stabbing.", true],
    [2701, "read", 3, "The whale chapters are long and I would not cut one of them. The whale classification chapter, maybe."],
    [345, "read", 5], [58585, "read", 4], [1661, "read", 5], [84, "want"],
  ],
  [
    [1342, "read", 5, "Everyone remembers the romance. I had forgotten how funny it is: Mr. Collins's proposal alone is worth the book."],
    [4650, "read", 4, "Court, cruel et très drôle. On rit, puis on se demande pourquoi."],
    [205, "half", 3], [1497, "want"], [84, "read", 5], [35, "read", 4],
  ],
  [
    [20203, "read", 4, "Funny in places. His list of virtues, and how badly he kept to it, made me like him."],
    [2680, "read", 4], [800, "reading"], [128, "read", 5],
  ],
];

async function download(id: number, file: string) {
  const res = await fetch(`https://www.gutenberg.org/cache/epub/${id}/${file}`, {
    signal: AbortSignal.timeout(90_000),
  });
  if (!res.ok) throw new Error(`Book ${id}: ${file} answered ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

/** The book itself, without Project Gutenberg's own pages around it. */
function bookOnly(txt: Uint8Array) {
  const text = new TextDecoder().decode(txt);
  const start = text.match(/\*\*\* ?START OF TH[^\n]*\n/);
  const end = text.search(/\*\*\* ?END OF TH/);
  if (!start || end < 0) throw new Error("Unexpected Project Gutenberg text");
  return new TextEncoder().encode(text.slice(start.index! + start[0].length, end).trim());
}

async function main() {
  const host = new URL(process.env.DATABASE_URL ?? "postgresql://unset").hostname;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(host);
  const seeded = await db.orm.public.User.where((u) =>
    u.email.in([LIBRARY, "author@example.com"]),
  ).first();
  if (seeded) return console.log("Already seeded.");

  // Download first, so a network failure leaves the database untouched.
  const files = await Promise.all(
    BOOKS.map(async ([id]) => {
      const [txt, epub] = await Promise.all([
        download(id, `pg${id}.txt`).then(bookOnly),
        download(id, `pg${id}-images-3.epub`),
      ]);
      if (detectBookFormat(txt) !== "txt" || detectBookFormat(epub) !== "epub") {
        throw new Error(`Book ${id}: unexpected file contents`);
      }
      return { txt, epub };
    }),
  );

  const people: string[] = [];
  let publisherId: string = randomUUID();
  if (local) {
    const signUp = async (name: string, email: string, isAuthor: boolean) =>
      (await auth.api.signUpEmail({ body: { name, email, password: PASSWORD, isAuthor } })).user.id;
    for (const [name, email] of READERS) people.push(await signUp(name, email, false));
    publisherId = await signUp("Lina Mansouri", "author@example.com", true);
    people.push(publisherId);
  }

  await db.transaction(async ({ orm }) => {
    if (!local) {
      await orm.public.User.create({
        id: publisherId, name: "Marfa3 Library", email: LIBRARY, isAuthor: true,
      });
    }
    const bookIds = new Map<number, string>();
    for (const [i, [gutenberg, name, writer, year, category, description, language]] of BOOKS.entries()) {
      const book = await orm.public.Book.create({
        name, writer, year, category, description, publisherId, language: language ?? "English",
      });
      bookIds.set(gutenberg, book.id);
      for (const [format, data] of Object.entries(files[i]!) as ["txt" | "epub", Uint8Array][]) {
        await orm.public.BookFile.create({ bookId: book.id, format, size: data.length, data });
      }
    }
    if (!local) return;
    for (const [i, userId] of people.entries()) {
      for (const [gutenberg, state, stars, body = "", spoiler = false] of SHELVES[i]!) {
        const bookId = bookIds.get(gutenberg)!;
        await orm.public.ShelfEntry.create({
          userId, bookId, state,
          finishedAt: state === "read" ? new Date().toISOString() : null,
        });
        if (stars) await orm.public.Review.create({ userId, bookId, stars, body, spoiler });
      }
    }
  });
  console.log(
    `Added ${BOOKS.length} books.` +
      (local ? ` Log in as author@example.com or reader@example.com, password ${PASSWORD}` : ""),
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
