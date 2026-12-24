import type { Metadata } from "next";
import Link from "next/link";
import { BookGrid } from "@/components/books";
import { Empty } from "@/components/empty";
import { FilterForm } from "@/components/filter-form";
import { getUser } from "@/lib/auth/guards";
import { CATEGORIES, categorySchema, LANGUAGES } from "@/lib/book-schema";
import { categoryCounts, findBooks } from "@/lib/books";

export const metadata: Metadata = { title: "Search" };

const PAGE = 20;
const SORTS = {
  newest: "Newest here",
  popular: "Most shelved",
  rating: "Highest rated",
  year: "Latest published",
  title: "Title A–Z",
} as const;
const CENTURIES = { 20: "2000s", 19: "1900s", 18: "1800s", 17: "1700s", 16: "1600s" };

export default async function SearchPage({ searchParams }: PageProps<"/search">) {
  const params = await searchParams;
  const one = (key: string) => [params[key]].flat()[0] ?? "";
  const q = one("q").trim().slice(0, 200);
  const categories = [params.category]
    .flat()
    .flatMap((c) => categorySchema.safeParse(c).data ?? []);
  const minStars = Number(one("stars").match(/^[2-4]$/)?.[0]) || undefined;
  const language = LANGUAGES.find((l) => l === one("language"));
  const century = Number(Object.keys(CENTURIES).find((c) => c === one("century"))) || undefined;
  const sort = (Object.keys(SORTS) as (keyof typeof SORTS)[]).find((s) => s === one("sort"));
  const page = Math.max(1, Math.min(1000, Number.parseInt(one("page")) || 1));

  const [books, counts] = await Promise.all([
    findBooks({
      viewerId: (await getUser())?.id,
      q, categories, minStars, language, century, sort,
      limit: PAGE,
      offset: (page - 1) * PAGE,
    }),
    categoryCounts(),
  ]);
  const total = books[0]?.total ?? 0;
  const pages = Math.ceil(total / PAGE);
  const filtered = categories.length || minStars || language || century;

  const pageHref = (n: number) => {
    const next = new URLSearchParams();
    if (q) next.set("q", q);
    for (const c of categories) next.append("category", c);
    if (minStars) next.set("stars", String(minStars));
    if (language) next.set("language", language);
    if (century) next.set("century", String(century));
    if (sort) next.set("sort", sort);
    next.set("page", String(n));
    return `/search?${next}`;
  };
  const only = categories.length === 1 ? CATEGORIES[categories[0]!] : "";
  const clear = q ? `/search?q=${encodeURIComponent(q)}` : "/search";

  return (
    // Remounted when the filters are cleared, so the boxes empty too.
    <FilterForm key={filtered ? "filtered" : "all"}>
      <aside className="filters">
        <h2>Filters</h2>
        <input type="hidden" name="q" value={q} />
        <fieldset>
          <legend className="eyebrow">Category</legend>
          {Object.entries(CATEGORIES).map(([value, label]) => (
            <label key={value} className="tick">
              <input
                type="checkbox"
                name="category"
                value={value}
                defaultChecked={categories.some((c) => c === value)}
              />
              {label} <span>{counts[value] ?? 0}</span>
            </label>
          ))}
        </fieldset>
        <fieldset>
          <legend className="eyebrow">Minimum rating</legend>
          {[undefined, 4, 3, 2].map((n) => (
            <label key={n ?? 0} className="tick">
              <input type="radio" name="stars" value={n ?? ""} defaultChecked={minStars === n} />
              {n ? (
                <span className="at-least">
                  <span aria-hidden="true">{"★".repeat(n)}</span> {n} and up
                </span>
              ) : (
                "Any"
              )}
            </label>
          ))}
        </fieldset>
        <label>
          <span className="eyebrow">Published</span>
          <select name="century" defaultValue={century ?? ""}>
            <option value="">Any time</option>
            {Object.entries(CENTURIES).reverse().map(([value, label]) => (
              <option key={value} value={value}>{label}</option>
            ))}
          </select>
        </label>
        <label>
          <span className="eyebrow">Language</span>
          <select name="language" defaultValue={language ?? ""}>
            <option value="">Any language</option>
            {LANGUAGES.map((l) => <option key={l}>{l}</option>)}
          </select>
        </label>
        <noscript>
          <button>Apply filters</button>
        </noscript>
        {filtered ? <Link href={clear}>Clear all filters</Link> : null}
      </aside>

      <div className="results">
        <header>
          <div>
            <h1 dir="auto">{q ? `“${q}”` : only || "Browse all books"}</h1>
            <p className="muted" role="status">
              {total} {total === 1 ? "book" : "books"} found
            </p>
          </div>
          <label className="sort">
            Sort
            <select name="sort" defaultValue={sort ?? "newest"}>
              {Object.entries(SORTS).map(([value, label]) => (
                <option key={value} value={value}>{label}</option>
              ))}
            </select>
          </label>
        </header>
        {books.length ? (
          <BookGrid books={books} />
        ) : (
          <Empty title="No books found" href="/search" action="Browse all books">
            Nothing matches this search. Try fewer words or fewer filters.
          </Empty>
        )}
        {pages > 1 ? (
          <nav className="pager" aria-label="Pages">
            {page > 1 ? <Link href={pageHref(page - 1)}>‹ Prev</Link> : null}
            <span>Page {page} of {pages}</span>
            {page < pages ? <Link href={pageHref(page + 1)}>Next ›</Link> : null}
          </nav>
        ) : null}
      </div>
    </FilterForm>
  );
}
