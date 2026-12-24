import { setShelf } from "@/app/actions";
import { Menu } from "@/components/menu";
import { SHELF_STATES, type ShelfState } from "@/lib/book-schema";

export function ShelfMenu({
  book,
  state,
}: {
  book: { id: string; name: string };
  state: ShelfState | "";
}) {
  const label = state ? SHELF_STATES[state] : "Add to shelf";
  return (
    <Menu
      className={`shelf-menu ${state}`}
      title={`${label}: change shelf for ${book.name}`}
      label={label}
    >
      <form action={setShelf.bind(null, book.id)}>
        {Object.entries(SHELF_STATES).map(([value, name]) => (
          <button key={value} name="state" value={value} aria-pressed={state === value}>
            {name}
          </button>
        ))}
        {state ? (
          <button className="danger" name="state" value="remove">
            Remove from shelves
          </button>
        ) : null}
      </form>
    </Menu>
  );
}
