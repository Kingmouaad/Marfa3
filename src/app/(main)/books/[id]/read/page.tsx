import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PdfReader } from "@/components/pdf-reader";
import { TextReader } from "@/components/text-reader";
import { requireUser } from "@/lib/auth/guards";
import { READABLE } from "@/lib/book-files";
import { bookBlocks } from "@/lib/book-text";
import { getBook, getBookText } from "@/lib/books";

type Props = PageProps<"/books/[id]/read">;

// ponytail: longer texts open in the browser's own viewer; split into chapters to lift this
const MAX_TYPESET_BYTES = 3 * 1024 * 1024;

/** Plain text books mark italics _like this_. */
const italics = (text: string) =>
  text.split(/\b_([^_]+)_\b|(?<!\w)_([^_]+)_(?!\w)/).map((part, i) =>
    part === undefined ? null : i % 3 ? <em key={i}>{part}</em> : part,
  );

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  return { title: (await getBook((await params).id))?.name };
}

export default async function ReadPage({ params, searchParams }: Props) {
  await requireUser();
  const { id } = await params;
  const { format } = await searchParams;
  const book = await getBook(id);
  const files = book?.files.filter((f) => READABLE.includes(f.format)) ?? [];
  const file =
    files.find((f) => f.format === format) ?? files.find((f) => f.format === "pdf") ?? files[0];
  if (!book || !file) notFound();
  if (file.format === "pdf") return <PdfReader key={file.id} id={id} name={book.name} fileId={file.id} />;
  const text =
    file.format === "txt" && file.size <= MAX_TYPESET_BYTES ? await getBookText(id) : null;

  return (
    <div className="reader">
      <div className="reader-bar">
        <Link href={`/books/${id}`}>← Back</Link>
        <strong dir="auto">{book.name}</strong>
        {text ? null : <a href={`/api/files/${file.id}?view=1`}>Open full screen</a>}
      </div>
      {text ? (
        <TextReader id={id}>
          {bookBlocks(text).map(({ kind, text }, i) =>
            kind === "heading" ? (
              <h2 key={i} dir="auto">{text}</h2>
            ) : (
              <p key={i} className={kind} dir="auto">{italics(text)}</p>
            ),
          )}
        </TextReader>
      ) : (
        <iframe src={`/api/files/${file.id}?view=1`} title={book.name} />
      )}
    </div>
  );
}
