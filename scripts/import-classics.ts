/**
 * Gives the seeded classics a scanned PDF and a cover from the Internet Archive.
 *
 *   npm run db:import-classics        (after db:seed; safe to repeat)
 *
 * Every edition is out of copyright in the United States. The covers in
 * scripts/classics come from old editions too, trimmed by hand; they are not
 * always the same edition as the PDF.
 */
import "dotenv/config";
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { detectBookFormat, detectImageType, MAX_FILE_BYTES } from "../src/lib/book-files.ts";
import { db } from "../src/prisma/db.ts";

const PUBLISHERS = ["library@marfa3.invalid", "author@example.com"]; // see seed.ts
const CACHE = join(tmpdir(), "marfa3-classics"); // so a second database needs no second download

// Number of the cover file, name in our database, path on archive.org/download.
const PDFS: [number, string, string][] = [
  [84, "Frankenstein", "frankensteinormo00shel_9/frankensteinormo00shel_9.pdf"],
  [1228, "On the Origin of Species", "onoriginofspecie00darw/onoriginofspecie00darw.pdf"],
  [2680, "Meditations", "meditationsofmar00marc_0/meditationsofmar00marc_0.pdf"],
  [20203, "Autobiography of Benjamin Franklin", "autobiographyof00fran/autobiographyof00fran.pdf"],
  [11, "Alice's Adventures in Wonderland", "alicesadventures1901carr/alicesadventures1901carr.pdf"],
  [35, "The Time Machine", "timemachineinven00well/timemachineinven00well.pdf"],
  [132, "The Art of War", "the-art-of-war-by-sun-tzu-trans.-by-lionel-giles-m.-a.-1910/The Art of War by  SunTzu trans. by Lionel Giles, M.A.  1910 .pdf"],
  [1342, "Pride and Prejudice", "prideprejudicewi00austuoft/prideprejudicewi00austuoft.pdf"],
  [2701, "Moby Dick", "ost-english-moby-dick-or-the-whale-by-herman-melville/Moby Dick; Or the Whale, by Herman Melville.pdf"],
  [345, "Dracula", "dracula0000bram_m2h8/dracula0000bram_m2h8.pdf"],
  [1497, "The Republic", "republicofplatoi00platiala/republicofplatoi00platiala.pdf"],
  [174, "The Picture of Dorian Gray", "pictureofdoriang00wildiala/pictureofdoriang00wildiala.pdf"],
  [1661, "The Adventures of Sherlock Holmes", "adventureofsherl0000unse/adventureofsherl0000unse.pdf"],
  [205, "Walden", "cu31924014220697/cu31924014220697.pdf"],
  [58585, "The Prophet", "prophet0000kahl_f5b5/prophet0000kahl_f5b5.pdf"],
  [128, "The Arabian Nights Entertainments", "in.ernet.dli.2015.49797/2015.49797.The-Arabian-Nights-Entertainments-1921.pdf"],
  [4650, "Candide", "candideouloptimi00volt/candideouloptimi00volt.pdf"],
  [800, "Le Tour du monde en quatre-vingts jours", "LeTourDuMondeEnQuatreVingtsJours/Le_Tour_du_monde_en_quatre-vingts_jours.pdf"],
  [2814, "Dubliners", "dubliners00joycrich/dubliners00joycrich.pdf"],
  [1080, "A Modest Proposal", "bim_eighteenth-century_a-modest-proposal-for-pr_swift-jonathan_1729/bim_eighteenth-century_a-modest-proposal-for-pr_swift-jonathan_1729.pdf"],
];

async function getPdf(number: number, path: string) {
  const cached = join(CACHE, `${number}.pdf`);
  if (existsSync(cached)) return new Uint8Array(await readFile(cached));
  const res = await fetch(`https://archive.org/download/${encodeURI(path)}`, {
    signal: AbortSignal.timeout(300_000),
  });
  if (!res.ok) throw new Error(`the Internet Archive answered ${res.status}`);
  const data = new Uint8Array(await res.arrayBuffer());
  await writeFile(cached, data);
  return data;
}

async function main() {
  await mkdir(CACHE, { recursive: true });
  const { User, Book, BookFile, BookCover } = db.orm.public;
  const publishers = await User.where((u) => u.email.in(PUBLISHERS)).select("id").all();
  const books = publishers.length
    ? await Book.where((b) => b.publisherId.in(publishers.map((p) => p.id))).select("id", "name").all()
    : [];
  if (!books.length) throw new Error("No classics here yet: run npm run db:seed first.");

  const queue = [...PDFS];
  let failed = 0;
  async function worker() {
    for (let next = queue.pop(); next; next = queue.pop()) {
      const [number, name, path] = next;
      const bookId = books.find((b) => b.name === name)?.id;
      if (!bookId) { console.log(`${name}: not in this database`); continue; }
      try {
        const done: string[] = [];
        if (!(await BookFile.where({ bookId, format: "pdf" }).select("id").first())) {
          const data = await getPdf(number, path);
          if (detectBookFormat(data) !== "pdf" || data.length > MAX_FILE_BYTES) throw new Error("not a usable PDF");
          await BookFile.create({ bookId, format: "pdf", size: data.length, data });
          done.push("PDF");
        }
        if (!(await BookCover.where({ bookId }).select("bookId").first())) {
          const data = new Uint8Array(await readFile(new URL(`classics/${number}.jpg`, import.meta.url)));
          const contentType = detectImageType(data);
          if (!contentType) throw new Error("not a usable cover");
          await BookCover.create({ bookId, contentType, data });
          done.push("cover");
        }
        console.log(`${name}: ${done.length ? `added ${done.join(" and ")}` : "already done"}`);
      } catch (error) {
        failed++;
        console.error(`${name} failed:`, error instanceof Error ? error.message : error);
      }
    }
  }
  await Promise.all([worker(), worker(), worker()]);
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
