import { setShelf } from "@/app/actions";
import { SHELF_STATES, type ShelfState } from "@/lib/book-schema";

export function ShelfControl({
  bookId,
  bookName,
  state,
}: {
  bookId: string;
  bookName: string;
  state?: ShelfState;
}) {
  return (
    <form
      action={setShelf.bind(null, bookId)}
      className="shelf-control"
      aria-label={`Shelf for ${bookName}`}
    >
      {Object.entries(SHELF_STATES).map(([value, label]) => (
        <button key={value} name="state" value={value} aria-pressed={state === value}>
          {label}
        </button>
      ))}
      {state ? (
        <button className="link" name="state" value="remove">
          Remove
        </button>
      ) : null}
    </form>
  );
}
