import Image from "next/image";
import Link from "next/link";
import { ArrowRight, BookOpen, FileText, Flag, NotebookPen, Search, Terminal } from "lucide-react";
import { Container } from "@/components/ui/container";
import { LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { PostGrid } from "@/components/posts/post-card";
import { SectionHeading } from "@/components/posts/section-heading";
import { POST_TYPE_CONFIG, SITE_TAGLINE } from "@/lib/constants";
import { getFeaturedPosts, getLatestPosts } from "@/lib/data/posts";
import { getPopularCategories, getSiteSettings } from "@/lib/data/taxonomy";

export const revalidate = 300;

const SECTIONS = [
  { type: "article", Icon: FileText },
  { type: "ctf_writeup", Icon: Flag },
  { type: "note", Icon: NotebookPen },
  { type: "tutorial", Icon: BookOpen },
] as const;

export default async function HomePage() {
  const [featured, latest, ctf, categories, settings] = await Promise.all([
    getFeaturedPosts(3),
    getLatestPosts(6),
    getLatestPosts(3, "ctf_writeup"),
    getPopularCategories(8),
    getSiteSettings(),
  ]);
  const hasContent = latest.length > 0;

  return (
    <>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-border">
        <Image
          src="/images/hero-bg.webp"
          alt=""
          fill
          priority
          sizes="100vw"
          className="pointer-events-none object-cover object-[70%_center] opacity-70"
          aria-hidden
        />
        {/* Darken the left side (where the text sits) and fade into the page below. */}
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-r from-bg via-bg/85 to-bg/20" aria-hidden />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-bg via-transparent to-bg/40" aria-hidden />
        <Container className="relative py-20 sm:py-28">
          <div className="max-w-3xl animate-fade-in">
            <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-accent/30 bg-accent-soft px-3 py-1 font-mono text-xs text-accent-strong">
              <Terminal size={13} aria-hidden /> {SITE_TAGLINE}
            </p>
            <h1 className="text-4xl font-bold tracking-tight text-fg sm:text-5xl lg:text-6xl">
              Cyber-<span className="text-accent-strong">Curiosity</span>
            </h1>
            <p className="mt-6 max-w-2xl text-lg leading-relaxed text-muted sm:text-xl">
              {settings.hero_intro ||
                "A personal knowledge base of cybersecurity articles, CTF writeups, technical notes and tutorials."}
            </p>
            <form action="/search" method="get" role="search" className="mt-8 flex max-w-xl gap-2">
              <label htmlFor="hero-search" className="sr-only">
                Search the knowledge base
              </label>
              <div className="relative flex-1">
                <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-subtle" size={18} aria-hidden />
                <input
                  id="hero-search"
                  name="q"
                  type="search"
                  maxLength={200}
                  placeholder="Search XSS, nmap, privilege escalation…"
                  className="h-12 w-full rounded-lg border border-border bg-surface/80 pl-11 pr-3 text-fg placeholder:text-subtle focus:border-accent/60 focus:outline-none focus:ring-2 focus:ring-accent/20"
                />
              </div>
              <button type="submit" className="h-12 rounded-lg bg-accent px-5 font-medium text-black transition-colors hover:bg-accent-strong">
                Search
              </button>
            </form>
            <div className="mt-8 flex flex-wrap gap-3">
              <LinkButton href="/articles" size="lg">
                Explore the knowledge base <ArrowRight size={18} aria-hidden />
              </LinkButton>
              <LinkButton href="/ctf-writeups" size="lg" variant="secondary">
                CTF writeups
              </LinkButton>
            </div>
          </div>
        </Container>
      </section>

      {/* Sections */}
      <Container className="py-14">
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {SECTIONS.map(({ type, Icon }) => {
            const c = POST_TYPE_CONFIG[type];
            return (
              <Link
                key={type}
                href={c.path}
                className="group rounded-xl border border-border bg-surface p-5 transition-colors hover:border-accent/40"
              >
                <Icon className="mb-3 text-accent" size={22} aria-hidden />
                <h2 className="font-semibold text-fg group-hover:text-accent-strong">{c.plural}</h2>
                <p className="mt-1 text-sm leading-relaxed text-muted">{c.description}</p>
              </Link>
            );
          })}
        </div>
      </Container>

      {!hasContent && (
        <Container className="pb-10">
          <EmptyState title="No publications yet" description="Published content will appear here." />
        </Container>
      )}

      {featured.length > 0 && (
        <Container className="py-10">
          <SectionHeading eyebrow="Featured" title="Featured publications" />
          <PostGrid posts={featured} showType />
        </Container>
      )}

      {latest.length > 0 && (
        <Container className="py-10">
          <SectionHeading eyebrow="Latest" title="Latest publications" href="/search" linkLabel="Browse everything" />
          <PostGrid posts={latest} showType />
        </Container>
      )}

      {ctf.length > 0 && (
        <Container className="py-10">
          <SectionHeading eyebrow="Capture the flag" title="CTF writeups" href="/ctf-writeups">
            Methodology-focused walkthroughs: enumeration, analysis, exploitation and lessons learned.
          </SectionHeading>
          <PostGrid posts={ctf} />
        </Container>
      )}

      {categories.length > 0 && (
        <Container className="py-10">
          <SectionHeading eyebrow="Topics" title="Popular categories" />
          <ul className="flex flex-wrap gap-3">
            {categories.map((c) => (
              <li key={c.id}>
                <Link
                  href={`/search?category=${c.slug}`}
                  className="inline-flex items-center gap-2 rounded-lg border border-border bg-surface px-4 py-2.5 text-sm text-fg transition-colors hover:border-accent/40 hover:text-accent-strong"
                >
                  {c.name}
                  <span className="rounded bg-surface-3 px-1.5 font-mono text-xs text-muted">{c.post_count}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Container>
      )}

      {/* CTA */}
      <Container className="py-14">
        <div className="relative overflow-hidden rounded-2xl border border-accent/30 bg-gradient-to-br from-surface-2 to-surface p-8 sm:p-12">
          <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" aria-hidden />
          <div className="relative max-w-2xl">
            <h2 className="text-2xl font-bold text-fg sm:text-3xl">Keep exploring</h2>
            <p className="mt-3 text-muted">
              Search across every article, writeup, note and tutorial — by keyword, category, tag or content type.
            </p>
            <div className="mt-6 flex flex-wrap gap-3">
              <LinkButton href="/search">
                <Search size={16} aria-hidden /> Search the knowledge base
              </LinkButton>
              <LinkButton href="/notes" variant="secondary">
                Browse notes
              </LinkButton>
            </div>
          </div>
        </div>
      </Container>
    </>
  );
}
