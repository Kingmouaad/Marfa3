import type { Metadata, Viewport } from "next";
import { Amiri, Hanken_Grotesk, Newsreader } from "next/font/google";
import "./globals.css";

// No metric fallback for Newsreader: it would catch Arabic before Amiri does.
const newsreader = Newsreader({
  subsets: ["latin", "latin-ext"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  adjustFontFallback: false,
});
const hanken = Hanken_Grotesk({ subsets: ["latin", "latin-ext"], variable: "--font-hanken" });
const amiri = Amiri({
  subsets: ["arabic"],
  weight: ["400", "700"],
  variable: "--font-amiri",
  adjustFontFallback: false,
  preload: false,
});

export const metadata: Metadata = {
  title: { default: "Marfa3 · A harbor for readers", template: "%s · Marfa3" },
  description: "Keep your shelves, read books and share reviews",
};

export const viewport: Viewport = { themeColor: "#f5efe3" };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${newsreader.variable} ${hanken.variable} ${amiri.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
