export type Block = { kind: "heading" | "text" | "verse"; text: string };

/** Turns a plain text book into headings, flowing paragraphs and kept line breaks. */
export function bookBlocks(source: string): Block[] {
  return source
    .replace(/\r\n?/g, "\n")
    .split(/\n\s*\n/)
    .flatMap((raw): Block[] => {
      const lines = raw.split("\n").filter((l) => l.trim());
      if (!lines.length) return [];
      const text = lines.map((l) => l.trim()).join(" ");
      if (
        lines.length <= 2 && text.length < 80 &&
        /^(chapter|letter|book|part|volume|preface|introduction|chapitre|livre|الفصل|الباب)(?=[\s.:]|$)/iu.test(text)
      ) {
        return [{ kind: "heading", text }];
      }
      // Title pages and the like: a short line that is not a sentence.
      if (lines.length === 1 && text.length < 70 && !/[.!?…:;,"”'’»—_-]$/.test(text)) {
        return [{ kind: "verse", text }];
      }
      // One line per paragraph: the file was not wrapped by hand.
      if (lines.some((l) => l.length > 100)) {
        return lines.map((l) => ({ kind: "text", text: l.trim() }));
      }
      // Hand-wrapped prose fills its lines; poems, lists and titles do not.
      const wrapped = lines.slice(0, -1).every((l) => l.trim().length > 45);
      return [
        wrapped
          ? { kind: "text", text }
          : { kind: "verse", text: lines.map((l) => l.trimEnd()).join("\n") },
      ];
    });
}
