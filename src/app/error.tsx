"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return <main className="app-content"><section className="panel" role="alert"><h1>Something went wrong</h1><p>The page could not load. Try again in a moment.</p><button className="button button-primary" onClick={reset}>Try again</button></section></main>;
}
