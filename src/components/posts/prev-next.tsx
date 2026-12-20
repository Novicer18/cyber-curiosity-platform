import Link from "next/link";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { postUrl, type PostType } from "@/lib/constants";

type Adjacent = { title: string; slug: string; post_type: PostType } | null;

export function PrevNext({ previous, next }: { previous: Adjacent; next: Adjacent }) {
  if (!previous && !next) return null;
  const card =
    "group flex flex-col gap-1 rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40";
  return (
    <nav aria-label="Adjacent posts" className="grid gap-4 sm:grid-cols-2">
      {previous ? (
        <Link href={postUrl(previous.post_type, previous.slug)} className={card} rel="prev">
          <span className="inline-flex items-center gap-1 text-xs text-subtle">
            <ArrowLeft size={13} aria-hidden /> Previous
          </span>
          <span className="font-medium text-fg group-hover:text-accent-strong">{previous.title}</span>
        </Link>
      ) : (
        <span className="hidden sm:block" />
      )}
      {next && (
        <Link href={postUrl(next.post_type, next.slug)} className={`${card} sm:text-right`} rel="next">
          <span className="inline-flex items-center gap-1 text-xs text-subtle sm:justify-end">
            Next <ArrowRight size={13} aria-hidden />
          </span>
          <span className="font-medium text-fg group-hover:text-accent-strong">{next.title}</span>
        </Link>
      )}
    </nav>
  );
}
