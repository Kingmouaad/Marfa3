import type { Metadata } from "next";
import { Empty } from "@/components/empty";
import { requireUser } from "@/lib/auth/guards";
import { CATEGORIES, type Category } from "@/lib/book-schema";
import { getYear } from "@/lib/books";

export const metadata: Metadata = { title: "Year in review" };

export default async function YearPage() {
  const user = await requireUser();
  const year = new Date().getFullYear();
  const { categories, reviews } = await getYear(user.id, year);

  const stars = reviews.flatMap((r) => r.stars ?? []);
  const average = stars.length
    ? (stars.reduce((a, b) => a + b, 0) / stars.length).toFixed(1)
    : "–";
  const genres = (Object.keys(CATEGORIES) as Category[])
    .map((c) => ({ label: CATEGORIES[c], n: categories.filter((x) => x === c).length }))
    .filter((g) => g.n)
    .sort((a, b) => b.n - a.n);
  const ratings = [1, 2, 3, 4, 5].map((n) => stars.filter((s) => s === n).length);
  const most = Math.max(1, ...ratings);

  return (
    <div className="narrow">
      <header className="centered">
        <p className="eyebrow">Marfa3 · {year}</p>
        <h1>Your year in books</h1>
      </header>
      {categories.length || reviews.length ? (
        <div className="panel year">
          <dl>
            <div><dt>books finished</dt><dd>{categories.length}</dd></div>
            <div><dt>reviews written</dt><dd>{reviews.filter((r) => r.body).length}</dd></div>
            <div><dt>average rating</dt><dd>{average}</dd></div>
          </dl>
          {genres.length ? (
            <section>
              <h2>Favorite categories</h2>
              <ul className="bars">
                {genres.map(({ label, n }) => (
                  <li key={label}>
                    <span>{label}</span>
                    <span><i style={{ width: `${(n / genres[0]!.n) * 100}%` }} /></span>
                    <span>{n}</span>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
          {stars.length ? (
            <section>
              <h2>How you rated</h2>
              <ol className="columns">
                {ratings.map((n, i) => (
                  <li key={i}>
                    <span>{n}</span>
                    <i style={{ height: `${(n / most) * 100}%` }} />
                    <span aria-label={`${i + 1} stars`}>{"★".repeat(i + 1)}</span>
                  </li>
                ))}
              </ol>
            </section>
          ) : null}
        </div>
      ) : (
        <Empty title={`${year} is still unwritten`} href="/tracking" action="Open my shelves">
          Mark a book as finished or rate one, and your year starts to fill in.
        </Empty>
      )}
    </div>
  );
}
