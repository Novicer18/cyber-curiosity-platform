import Link from "next/link";
import { ShieldCheck } from "lucide-react";
import { SITE_NAME } from "@/lib/constants";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="group inline-flex items-center gap-2.5 font-semibold tracking-tight text-fg">
      <span className="grid h-8 w-8 place-items-center rounded-lg border border-accent/40 bg-accent-soft text-accent-strong transition-colors group-hover:border-accent">
        <ShieldCheck size={18} aria-hidden />
      </span>
      <span className="text-[0.95rem] leading-tight">
        <span className="text-accent-strong">Cybersecurity</span> Knowledge
      </span>
      <span className="sr-only">{SITE_NAME} home</span>
    </Link>
  );
}
