"use client";

export default function GlobalSegmentError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  // Error details are intentionally not rendered to avoid leaking internals.
  return (
    <main className="flex min-h-[60vh] flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-danger">Something went wrong</p>
      <h1 className="mt-3 text-2xl font-bold text-fg">An unexpected error occurred</h1>
      <p className="mt-2 text-muted">Please try again in a moment.</p>
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-lg border border-border px-4 py-2 text-sm text-fg hover:border-border-strong"
      >
        Try again
      </button>
    </main>
  );
}
