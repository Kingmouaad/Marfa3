"use client";

import { useEffect, useRef } from "react";

/** A dropdown that closes on a choice, Escape or a click elsewhere. */
export function Menu({
  label,
  className = "",
  title,
  children,
}: {
  label: React.ReactNode;
  className?: string;
  title?: string;
  children: React.ReactNode;
}) {
  const ref = useRef<HTMLDetailsElement>(null);

  useEffect(() => {
    const close = (event: Event) => {
      const menu = ref.current;
      if (!menu?.open) return;
      if (event instanceof KeyboardEvent) {
        if (event.key !== "Escape") return;
        menu.querySelector("summary")?.focus();
      } else if (menu.querySelector("summary")?.contains(event.target as Node)) {
        return;
      }
      menu.open = false;
    };
    document.addEventListener("click", close);
    document.addEventListener("keydown", close);
    return () => {
      document.removeEventListener("click", close);
      document.removeEventListener("keydown", close);
    };
  }, []);

  return (
    <details ref={ref} className={`menu ${className}`}>
      <summary aria-label={title}>{label}</summary>
      <div className="menu-items">{children}</div>
    </details>
  );
}
