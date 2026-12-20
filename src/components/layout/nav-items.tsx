"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "./nav-links";

export function NavItems({ vertical = false, onNavigate }: { vertical?: boolean; onNavigate?: () => void }) {
  const pathname = usePathname();
  return (
    <>
      {NAV_LINKS.map((link) => {
        const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
        return (
          <Link
            key={link.href}
            href={link.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-lg text-sm font-medium transition-colors",
              vertical ? "block px-3 py-3 text-base" : "px-3 py-2",
              active ? "text-accent-strong bg-accent-soft" : "text-muted hover:text-fg hover:bg-surface-2",
            )}
          >
            {link.label}
          </Link>
        );
      })}
    </>
  );
}
