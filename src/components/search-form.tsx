import { CATEGORIES } from "@/lib/book-schema";

export function SearchForm({ q = "", category = "" }: { q?: string; category?: string }) {
  return (
    <form action="/search" className="search" role="search">
      <input
        key={`q-${q}`}
        name="q"
        type="search"
        defaultValue={q}
        placeholder="Book or writer"
        aria-label="Book or writer"
      />
      <select key={`category-${category}`} name="category" defaultValue={category} aria-label="Category">
        <option value="">All categories</option>
        {Object.entries(CATEGORIES).map(([value, label]) => (
          <option key={value} value={value}>
            {label}
          </option>
        ))}
      </select>
      <button>Search</button>
    </form>
  );
}
