import type { Metadata } from "next";
import { CoverImage } from "@/components/ui/cover-image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Calendar, Clock, RefreshCw, User, ChevronRight } from "lucide-react";
import { Container } from "@/components/ui/container";
import { Badge } from "@/components/ui/badge";
import { Markdown } from "@/components/markdown/markdown";
import { POST_TYPE_CONFIG, SITE_NAME, postUrl, type PostType } from "@/lib/constants";
import { getAdjacentPosts, getPublishedPost, getRelatedPosts } from "@/lib/data/posts";
import { getSiteSettings } from "@/lib/data/taxonomy";
import { extractToc } from "@/lib/markdown/toc";
import { formatDate, siteUrl } from "@/lib/utils";
import { CtfBadges } from "./ctf-badges";
import { PostGrid } from "./post-card";
import { PrevNext } from "./prev-next";
import { ShareLinks } from "./share-links";
import { TableOfContents } from "./table-of-contents";
import type { PostFull } from "@/types/content";

export async function postMetadata(type: PostType, slug: string): Promise<Metadata> {
  const post = await getPublishedPost(type, slug);
  if (!post) return { title: "Not found", robots: { index: false } };
  const settings = await getSiteSettings();
  const title = post.seo_title || post.title;
  const description = post.seo_description || post.excerpt || undefined;
  const url = postUrl(type, slug);
  return {
    title,
    description,
    alternates: { canonical: url },
    authors: [{ name: settings.author_name }],
    keywords: post.tags.map((t) => t.name),
    openGraph: {
      type: "article",
      title,
      description,
      url,
      siteName: SITE_NAME,
      publishedTime: post.published_at ?? undefined,
      modifiedTime: post.updated_at,
      authors: [settings.author_name],
      tags: post.tags.map((t) => t.name),
      ...(post.cover_image ? { images: [{ url: post.cover_image }] } : {}),
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      ...(post.cover_image ? { images: [post.cover_image] } : {}),
    },
  };
}

function jsonLd(post: PostFull, author: string) {
  const data = {
    "@context": "https://schema.org",
    "@type": post.post_type === "tutorial" ? "TechArticle" : "BlogPosting",
    headline: post.title,
    description: post.seo_description || post.excerpt || undefined,
    datePublished: post.published_at,
    dateModified: post.updated_at,
    author: { "@type": "Person", name: author },
    publisher: { "@type": "Organization", name: SITE_NAME },
    mainEntityOfPage: siteUrl(postUrl(post.post_type, post.slug)),
    image: post.cover_image || undefined,
    keywords: post.tags.map((t) => t.name).join(", ") || undefined,
    articleSection: post.category?.name,
  };
  // Escape "<" so content can never close the script element.
  return JSON.stringify(data).replace(/</g, "\\u003c");
}

export async function PostDetail({ type, slug }: { type: PostType; slug: string }) {
  const post = await getPublishedPost(type, slug);
  if (!post) notFound();

  const [settings, adjacent, related] = await Promise.all([
    getSiteSettings(),
    getAdjacentPosts(post),
    getRelatedPosts(post),
  ]);
  const config = POST_TYPE_CONFIG[type];
  const toc = extractToc(post.content);
  const absoluteUrl = siteUrl(postUrl(type, slug));
  const wasUpdated =
    post.published_at && new Date(post.updated_at).getTime() - new Date(post.published_at).getTime() > 60 * 60 * 1000;

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLd(post, settings.author_name) }} />
      <article>
        <header className="border-b border-border bg-surface/40">
          <Container className="max-w-4xl py-10 sm:py-14">
            <nav aria-label="Breadcrumb" className="mb-6 flex items-center gap-1 text-sm text-subtle">
              <Link href="/" className="hover:text-fg">
                Home
              </Link>
              <ChevronRight size={14} aria-hidden />
              <Link href={config.path} className="hover:text-fg">
                {config.plural}
              </Link>
            </nav>
            <div className="mb-4 flex flex-wrap items-center gap-2">
              <Badge tone="accent">{config.label}</Badge>
              {post.category && (
                <Link href={`${config.path}?category=${post.category.slug}`}>
                  <Badge tone="muted" className="hover:border-border-strong hover:text-fg">
                    {post.category.name}
                  </Badge>
                </Link>
              )}
            </div>
            <h1 className="text-3xl font-bold leading-tight tracking-tight text-fg sm:text-4xl lg:text-5xl">{post.title}</h1>
            {post.excerpt && <p className="mt-4 text-lg leading-relaxed text-muted">{post.excerpt}</p>}
            {type === "ctf_writeup" && (
              <div className="mt-5">
                <CtfBadges post={post} />
              </div>
            )}
            <dl className="mt-6 flex flex-wrap gap-x-6 gap-y-2 text-sm text-muted">
              <div className="inline-flex items-center gap-1.5">
                <dt className="sr-only">Author</dt>
                <User size={15} aria-hidden />
                <dd>{settings.author_name}</dd>
              </div>
              <div className="inline-flex items-center gap-1.5">
                <dt className="sr-only">Published</dt>
                <Calendar size={15} aria-hidden />
                <dd>
                  <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
                </dd>
              </div>
              {wasUpdated && (
                <div className="inline-flex items-center gap-1.5">
                  <dt className="sr-only">Updated</dt>
                  <RefreshCw size={15} aria-hidden />
                  <dd>
                    Updated <time dateTime={post.updated_at}>{formatDate(post.updated_at)}</time>
                  </dd>
                </div>
              )}
              <div className="inline-flex items-center gap-1.5">
                <dt className="sr-only">Reading time</dt>
                <Clock size={15} aria-hidden />
                <dd>{post.reading_time} min read</dd>
              </div>
            </dl>
            {post.tags.length > 0 && (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Tags">
                {post.tags.map((t) => (
                  <li key={t.id}>
                    <Link
                      href={`${config.path}?tag=${t.slug}`}
                      className="rounded-md bg-surface-2 px-2 py-1 font-mono text-xs text-muted transition-colors hover:text-accent-strong"
                    >
                      #{t.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </Container>
        </header>

        {post.cover_image && (
          <Container className="max-w-5xl pt-10">
            <div className="relative aspect-[2/1] overflow-hidden rounded-xl border border-border">
              <CoverImage src={post.cover_image} priority sizes="(min-width: 1024px) 1024px, 100vw" />
            </div>
          </Container>
        )}

        <Container className="grid gap-12 py-12 lg:grid-cols-[minmax(0,1fr)_240px]">
          <div className="min-w-0">
            {toc.length > 2 && (
              <details className="mb-8 rounded-xl border border-border bg-surface p-4 lg:hidden">
                <summary className="cursor-pointer text-sm font-semibold text-fg">Table of contents</summary>
                <div className="mt-3">
                  <TableOfContents items={toc} />
                </div>
              </details>
            )}
            <Markdown content={post.content} className="max-w-3xl" />
            <div className="mt-12 max-w-3xl border-t border-border pt-6">
              <ShareLinks url={absoluteUrl} title={post.title} />
            </div>
            <div className="mt-10 max-w-3xl">
              <PrevNext previous={adjacent.previous} next={adjacent.next} />
            </div>
          </div>
          {toc.length > 0 && (
            <aside className="hidden lg:block">
              <div className="sticky top-24 max-h-[calc(100vh-8rem)] overflow-y-auto">
                <TableOfContents items={toc} />
              </div>
            </aside>
          )}
        </Container>
      </article>

      {related.length > 0 && (
        <section aria-labelledby="related-heading" className="border-t border-border">
          <Container className="py-14">
            <h2 id="related-heading" className="mb-8 text-2xl font-bold text-fg">
              Related posts
            </h2>
            <PostGrid posts={related} showType />
          </Container>
        </section>
      )}
    </>
  );
}
