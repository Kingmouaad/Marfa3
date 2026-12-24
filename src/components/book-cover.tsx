import { coverColors } from "@/lib/looks";

type Props = {
  book: { id: string; name: string; writer: string; cover: boolean };
  /** Shown instead of the stored cover, while publishing. */
  image?: string;
};

/** The uploaded cover, or one typeset from the book's name. */
export function BookCover({ book, image }: Props) {
  const src = image ?? (book.cover ? `/api/covers/${book.id}` : undefined);
  if (src) {
    return (
      <span className="cover">
        {/* Already small and served by us, so next/image would only add work. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={src} alt="" loading="lazy" />
      </span>
    );
  }
  // Long words shrink the name so that it never breaks inside one.
  const longest = Math.max(...book.name.split(/\s+/).map((word) => word.length));
  return (
    <span className="cover" style={coverColors(book.name)} aria-hidden="true">
      <span className="cover-text" dir="auto">
        <span className="cover-name" style={{ "--fit": `${135 / longest}cqw` } as React.CSSProperties}>{book.name}</span>
        <span className="cover-writer">{book.writer}</span>
      </span>
    </span>
  );
}
