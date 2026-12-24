import { z } from "zod";

// Keys match the enums in src/prisma/contract.prisma.
export const CATEGORIES = {
  fiction: "Fiction",
  history: "History",
  science: "Science",
  technology: "Technology",
  philosophy: "Philosophy",
  religion: "Religion",
  biography: "Biography",
  children: "Children",
  other: "Other",
} as const;
export type Category = keyof typeof CATEGORIES;

export const SHELF_STATES = {
  want: "Want to read",
  reading: "Reading",
  half: "Half read",
  read: "Finished",
} as const;
export type ShelfState = keyof typeof SHELF_STATES;

export const LANGUAGES = [
  "Arabic", "English", "French", "German", "Italian", "Spanish", "Tamazight", "Turkish", "Other",
] as const;

const keys = <K extends string>(o: Record<K, string>) =>
  Object.keys(o) as [K, ...K[]];

export const categorySchema = z.enum(keys(CATEGORIES));
export const shelfStateSchema = z.enum(keys(SHELF_STATES));

export const bookSchema = z.object({
  name: z.string().trim().min(1, "Give the book a name").max(200),
  writer: z.string().trim().min(1, "Say who wrote it").max(200),
  description: z.string().trim().min(1, "Describe the book").max(5000),
  category: categorySchema,
  language: z.enum(LANGUAGES).default("English"),
  year: z
    .literal("")
    .transform(() => null)
    .or(z.coerce.number("Give the year as a number").int().min(1).max(2100))
    .nullish(),
});

export const starsSchema = z.coerce.number().int().min(1).max(5);
export const reviewSchema = z.object({
  stars: starsSchema,
  body: z.string().trim().min(1).max(2000),
  spoiler: z.literal("on").nullable().transform(Boolean),
});
