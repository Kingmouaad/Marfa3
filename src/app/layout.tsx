import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "mrfa3",
  description: "Next.js app with Prisma 8 and Better Auth",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
