import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { rateBook, toggleBookLike } from "@/app/actions";
import { BookCover } from "@/components/book-cover";
import { BookGrid } from "@/components/books";
import { Empty } from "@/components/empty";
import { Menu } from "@/components/menu";
import { ReviewDialog } from "@/components/review-dialog";
import { ReviewList } from "@/components/review-list";
import { ShelfMenu } from "@/components/shelf-menu";
import { Stars } from "@/components/stars";
import { Tabs } from "@/components/tabs";
import { getUser } from "@/lib/auth/guards";
import { fileSize, READABLE } from "@/lib/book-files";
import { CATEGORIES } from "@/lib/book-schema";
import { findBooks, getBook, getOwnReview, getReviews, likesBook } from "@/lib/books";

type Props = PageProps<"/books/[id]">;

const TABS = { reviews: "Reviews", versions: "Versions", similar: "Similar books" };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getBook((await params).id))?.name };
}

export default async function BookPage({ params, searchParams }: Props) {
  const { id } = await params;
  const { tab } = await searchParams;
  const current = tab === "versions" || tab === "similar" ? tab : "reviews";
  const user = await getUser();
  const [book, [card], reviews, own, liked] = await Promise.all([
    getBook(id),
    findBooks({ ids: [id], viewerId: user?.id, limit: 1 }),
    getReviews(user?.id, { bookId: id }),
    user ? getOwnReview(user.id, id) : null,
    user ? likesBook(user.id, id) : false,
  ]);
  if (!book || !card) notFound();
  const similar =
    current === "similar"
      ? await findBooks({
          categories: [book.category], exclude: id, viewerId: user?.id, sort: "popular", limit: 8,
        })
      : [];
  const readable = book.files.some((f) => READABLE.includes(f.format));
  const download = (fileId: string) => (user ? `/api/files/${fileId}` : "/auth/login");
  const stars = own?.stars ?? 0;

  return (
    <article className="detail">
      <Link className="button secondary home" href="/">← Home</Link>
      <div className="detail-side">
        <BookCover book={card} />
        {readable ? (
          <Link className="button" href={`/books/${id}/read`}>Read now</Link>
        ) : null}
        <ShelfMenu book={card} state={card.shelf} />
        {book.files.length ? (
        <Menu className="download" label="Download">
          {book.files.map((file) => (
            <a key={file.id} href={download(file.id)}>
              {file.format.toUpperCase()} <span className="muted">{fileSize(file.size)}</span>
            </a>
          ))}
        </Menu>
        ) : (
          <p className="muted small">Not available to read here yet.</p>
        )}
        {book.publisherId === user?.id ? (
          <Link className="button secondary" href={`/books/${id}/edit`}>Edit book</Link>
        ) : null}
      </div>

      <div className="detail-main">
        <Link className="eyebrow" href={`/search?category=${book.category}`}>
          {CATEGORIES[book.category]}
        </Link>
        <h1 dir="auto">{book.name}</h1>
        <p className="by">
          by <Link href={`/search?q=${encodeURIComponent(book.writer)}`}>{book.writer}</Link>
          {book.year ? ` · ${book.year}` : ""}
        </p>

        <div className="facts">
          {card.ratings ? (
            <div className="score">
              <strong>{card.rating.toFixed(1)}</strong>
              <span>
                <Stars value={card.rating} />
                <span className="muted small">
                  {card.ratings} {card.ratings === 1 ? "rating" : "ratings"}
                </span>
              </span>
            </div>
          ) : (
            <p className="muted">No ratings yet</p>
          )}
          <p className="muted small">
            On {card.shelves} {card.shelves === 1 ? "shelf" : "shelves"}
            <br />
            {book.language}
          </p>
          <form action={toggleBookLike.bind(null, id)}>
            <button className="like" aria-pressed={liked}>
              Like{book.likes ? ` · ${book.likes}` : ""}
            </button>
          </form>
        </div>

        <div className="your-rating">
          <form action={rateBook.bind(null, id)} aria-label="Your rating">
            <p className="eyebrow">Your rating</p>
            <div className="rate">
              {[1, 2, 3, 4, 5].map((n) => (
                <button key={n} name="stars" value={n} aria-pressed={stars === n} aria-label={`Rate ${n} of 5`}>
                  ★
                </button>
              ))}
            </div>
          </form>
          {user ? (
            <ReviewDialog book={card} review={own} />
          ) : (
            <Link href="/auth/login">Log in to write a review</Link>
          )}
          <span className="muted small">
            {stars ? `You rated this ${stars} of 5` : "Tap a star to rate"}
          </span>
        </div>

        <p
          className={/^\P{L}*\p{Script=Latin}/u.test(book.description) ? "description latin" : "description"}
          dir="auto"
        >
          {book.description}
        </p>

        <Tabs name="tab" tabs={TABS} current={current} />
        {current === "reviews" ? (
          reviews.length ? (
            <ReviewList reviews={reviews} showBook={false} />
          ) : (
            <Empty title="No reviews yet">Be the first to share what you thought.</Empty>
          )
        ) : null}
        {current === "versions" && !book.files.length ? (
          <Empty title="No files yet">This book is listed, but nobody has added a file for it.</Empty>
        ) : null}
        {current === "versions" && book.files.length ? (
          <ul className="versions">
            {book.files.map((file) => (
              <li key={file.id}>
                <strong>{file.format === "txt" ? "Plain text" : file.format.toUpperCase()}</strong>
                <span className="muted">{fileSize(file.size)}</span>
                {READABLE.includes(file.format) ? (
                  <Link href={`/books/${id}/read?format=${file.format}`}>Read here</Link>
                ) : (
                  <span className="muted">For e-readers</span>
                )}
                <a href={download(file.id)}>Download</a>
              </li>
            ))}
          </ul>
        ) : null}
        {current === "similar" ? (
          similar.length ? (
            <BookGrid books={similar} />
          ) : (
            <Empty title="One of a kind" href="/search" action="Browse all books">
              There is no other book in this category yet.
            </Empty>
          )
        ) : null}
      </div>
    </article>
  );
}
