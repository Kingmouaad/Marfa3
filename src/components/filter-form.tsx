"use client";

import Form from "next/form";

/** Searches again whenever a filter changes. */
export function FilterForm({ children }: { children: React.ReactNode }) {
  return (
    <Form
      action="/search"
      className="search-page"
      onChange={(event) => event.currentTarget.requestSubmit()}
    >
      {children}
    </Form>
  );
}
