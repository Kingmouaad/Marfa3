export const MAX_FILE_BYTES = 20 * 1024 * 1024;
export const MAX_COVER_BYTES = 2 * 1024 * 1024;

export type BookFormat = "pdf" | "epub" | "txt";

/** Browsers can show these inside the app; EPUB is download only. */
export const READABLE: readonly BookFormat[] = ["pdf", "txt"];

export const CONTENT_TYPES: Record<BookFormat, string> = {
  pdf: "application/pdf",
  epub: "application/epub+zip",
  txt: "text/plain; charset=utf-8",
};

export const fileSize = (bytes: number) =>
  bytes < 1024 * 1024
    ? `${Math.ceil(bytes / 1024)} KB`
    : `${(bytes / 1024 / 1024).toFixed(1)} MB`;

const ascii = (data: Uint8Array, start: number, end: number) =>
  String.fromCharCode(...data.subarray(start, end));

// Uploads are served from our own origin, so the type comes from the content
// and never from the name or type the uploader claims.
export function detectBookFormat(data: Uint8Array): BookFormat | null {
  if (ascii(data, 0, 5) === "%PDF-") return "pdf";
  if (
    ascii(data, 0, 4) === "PK\x03\x04" &&
    ascii(data, 30, 58) === "mimetypeapplication/epub+zip"
  ) {
    return "epub";
  }
  if (data.length === 0 || data.includes(0)) return null;
  try {
    new TextDecoder("utf-8", { fatal: true }).decode(data);
    return "txt";
  } catch {
    return null;
  }
}

export function detectImageType(data: Uint8Array): string | null {
  if (ascii(data, 0, 8) === "\x89PNG\r\n\x1a\n") return "image/png";
  if (ascii(data, 0, 3) === "\xff\xd8\xff") return "image/jpeg";
  if (ascii(data, 0, 4) === "RIFF" && ascii(data, 8, 12) === "WEBP") {
    return "image/webp";
  }
  return null;
}
