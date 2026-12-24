"use client";

export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty problem" role="alert">
      <h1>Something went wrong</h1>
      <p>We could not load this page. Check your connection and try again.</p>
      <button onClick={reset}>Try again</button>
    </div>
  );
}
