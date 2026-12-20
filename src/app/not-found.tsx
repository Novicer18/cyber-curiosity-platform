import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center px-6 text-center">
      <p className="font-mono text-sm text-accent">HTTP 404</p>
      <h1 className="mt-3 text-3xl font-bold text-fg sm:text-4xl">Page not found</h1>
      <p className="mt-3 max-w-md text-muted">The page you are looking for does not exist or is not published.</p>
      <Link href="/" className="mt-8 rounded-lg bg-accent px-5 py-2.5 font-medium text-black hover:bg-accent-strong">
        Back to home
      </Link>
    </main>
  );
}
