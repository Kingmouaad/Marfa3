"use client";

import { useEffect, useRef } from "react";

const SIZES = [17, 19, 21, 24, 28];

/** Remembers the place and text size on this device, and shows progress. */
export function TextReader({ id, children }: { id: string; children: React.ReactNode }) {
  const page = useRef<HTMLDivElement>(null);
  const bar = useRef<HTMLDivElement>(null);

  const resize = (step: number) => {
    const at = progress();
    const size = Math.min(4, Math.max(0, Number(localStorage.getItem("marfa3:size") ?? 1) + step));
    localStorage.setItem("marfa3:size", String(size));
    page.current!.style.fontSize = `${SIZES[size]}px`;
    goTo(at);
  };

  useEffect(() => {
    resize(0);
    goTo(Number(localStorage.getItem(`marfa3:place:${id}`) ?? 0));
    const save = () => {
      const at = progress();
      bar.current!.style.width = `${at * 100}%`;
      localStorage.setItem(`marfa3:place:${id}`, String(at));
    };
    addEventListener("scroll", save, { passive: true });
    return () => removeEventListener("scroll", save);
  }, [id]);

  return (
    <>
      <div className="reader-tools">
        <button type="button" onClick={() => resize(-1)} aria-label="Smaller text">A−</button>
        <button type="button" onClick={() => resize(1)} aria-label="Larger text">A+</button>
        <div className="reader-progress" ref={bar} />
      </div>
      <div className="book-page" ref={page}>{children}</div>
    </>
  );
}

const range = () => document.documentElement.scrollHeight - innerHeight;
const progress = () => (range() > 0 ? scrollY / range() : 0);
const goTo = (at: number) => scrollTo({ top: at * range(), behavior: "instant" });
