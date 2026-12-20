import Link from "next/link";
import { ArrowRight } from "lucide-react";
import type { ReactNode } from "react";

export function SectionHeading({
  eyebrow,
  title,
  href,
  linkLabel = "View all",
  children,
}: {
  eyebrow?: string;
  title: string;
  href?: string;
  linkLabel?: string;
  children?: ReactNode;
}) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        {eyebrow && <p className="mb-2 font-mono text-xs uppercase tracking-widest text-accent">{eyebrow}</p>}
        <h2 className="text-2xl font-bold tracking-tight text-fg sm:text-3xl">{title}</h2>
        {children && <p className="mt-2 max-w-2xl text-muted">{children}</p>}
      </div>
      {href && (
        <Link href={href} className="inline-flex items-center gap-1.5 text-sm font-medium text-accent-strong hover:underline">
          {linkLabel} <ArrowRight size={15} aria-hidden />
        </Link>
      )}
    </div>
  );
}
