"use client";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <div className="empty">
      <h1>Something went wrong</h1>
      <p>Try loading this page again.</p>
      <button className="primary" onClick={reset}>
        Try again
      </button>
    </div>
  );
}
