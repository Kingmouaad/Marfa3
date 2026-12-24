type Props = {
  book: { id: string; name: string; category: string; cover: unknown[] };
};

/** The uploaded cover, or a plain one in the category's colour. */
export function BookCover({ book }: Props) {
  if (book.cover.length) {
    // Already small and served by us, so next/image would only add work.
    // eslint-disable-next-line @next/next/no-img-element
    return <img className="cover" src={`/api/covers/${book.id}`} alt="" loading="lazy" />;
  }
  return (
    <span className={`cover plain ${book.category}`} aria-hidden="true">
      {book.name}
    </span>
  );
}
