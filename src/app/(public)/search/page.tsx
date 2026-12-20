import type { Metadata } from "next";
import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { FilterBar } from "@/components/posts/filter-bar";
import { PostGrid } from "@/components/posts/post-card";
import { POST_TYPES, POST_TYPE_CONFIG, type PostType } from "@/lib/constants";
import { listPublishedPosts } from "@/lib/data/posts";
import { getCategories, getTags } from "@/lib/data/taxonomy";
import { clampPage, param } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Search",
  description: "Search all articles, CTF writeups, notes and tutorials.",
  alternates: { canonical: "/search" },
};

export default async function SearchPage(props: PageProps<"/search">) {
  const sp = await props.searchParams;
  const q = param(sp.q)?.slice(0, 200);
  const rawType = param(sp.type);
  const type = (POST_TYPES as readonly string[]).includes(rawType ?? "") ? (rawType as PostType) : undefined;
  const category = param(sp.category);
  const tag = param(sp.tag);
  const sort = param(sp.sort) === "oldest" ? "oldest" : "newest";
  const page = clampPage(param(sp.page));

  const [result, categories, tags] = await Promise.all([
    listPublishedPosts({ q, type, category, tag, sort, page }),
    getCategories(),
    getTags(),
  ]);

  return (
    <Container className="py-12 sm:py-16">
      <header className="mb-10 max-w-3xl">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-accent">~/search</p>
        <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">Search the knowledge base</h1>
        <p className="mt-3 text-lg text-muted">Full-text search across titles, excerpts and content of every published post.</p>
      </header>
      <FilterBar
        action="/search"
        q={q}
        sort={sort}
        placeholder="Search everything…"
        selects={[
          { name: "type", label: "All content types", value: type, options: POST_TYPES.map((t) => ({ value: t, label: POST_TYPE_CONFIG[t].plural })) },
          { name: "category", label: "All categories", value: category, options: categories.map((c) => ({ value: c.slug, label: c.name })) },
          { name: "tag", label: "All tags", value: tag, options: tags.map((t) => ({ value: t.slug, label: `#${t.name}` })) },
        ]}
      />
      <p className="mb-6 text-sm text-subtle" aria-live="polite">
        {result.total} {result.total === 1 ? "result" : "results"}
        {q ? (
          <>
            {" "}
            for <span className="font-mono text-fg">“{q}”</span>
          </>
        ) : null}
      </p>
      {result.posts.length ? (
        <PostGrid posts={result.posts} showType />
      ) : (
        <EmptyState title="No results" description="Try different keywords or remove some filters." />
      )}
      <Pagination
        page={result.page}
        pageCount={result.pageCount}
        basePath="/search"
        params={{ q, type, category, tag, sort: sort === "oldest" ? sort : undefined }}
      />
    </Container>
  );
}
