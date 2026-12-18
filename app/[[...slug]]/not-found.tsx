import Link from "next/link";
export default function NotFound() {
  return (
    <div className="empty">
      <h1>We couldn’t find that page</h1>
      <p>Try searching for your word with the solver.</p>
      <Link className="primary" href="/">
        Open Crossword Solver
      </Link>
    </div>
  );
}
