import Link from "next/link";
import { Search } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Logo } from "./logo";
import { NavItems } from "./nav-items";
import { MobileNav } from "./mobile-nav";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border/70 bg-bg/80 backdrop-blur-md supports-[backdrop-filter]:bg-bg/70">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:absolute focus:left-4 focus:top-3 focus:z-50 focus:rounded-md focus:bg-accent focus:px-3 focus:py-1.5 focus:text-black"
      >
        Skip to content
      </a>
      <Container className="flex h-16 items-center justify-between gap-4">
        <Logo />
        <nav aria-label="Main" className="hidden items-center gap-1 md:flex">
          <NavItems />
        </nav>
        <div className="flex items-center gap-1">
          <Link
            href="/search"
            className="grid h-9 w-9 place-items-center rounded-lg text-muted transition-colors hover:bg-surface-2 hover:text-fg"
            aria-label="Search"
          >
            <Search size={18} aria-hidden />
          </Link>
          <MobileNav />
        </div>
      </Container>
    </header>
  );
}
