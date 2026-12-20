import { Container } from "@/components/ui/container";
import { EmptyState } from "@/components/ui/empty-state";
import { Pagination } from "@/components/ui/pagination";
import { LinkButton } from "@/components/ui/button";
import {
  CTF_CATEGORIES,
  CTF_DIFFICULTIES,
  CTF_PLATFORMS,
  POST_TYPE_CONFIG,
  type CtfCategory,
  type CtfDifficulty,
  type CtfPlatform,
  type PostType,
} from "@/lib/constants";
import { listPublishedPosts } from "@/lib/data/posts";
import { getCategories, getTags } from "@/lib/data/taxonomy";
import { clampPage, param } from "@/lib/utils";
import { FilterBar, type FilterSelect } from "./filter-bar";
import { PostGrid } from "./post-card";

type SearchParams = Record<string, string | string[] | undefined>;

function pick<T extends string>(value: string | undefined, allowed: Record<T, string>): T | undefined {
  return value && value in allowed ? (value as T) : undefined;
}

export async function ListingPage({ type, searchParams }: { type: PostType; searchParams: SearchParams }) {
  const config = POST_TYPE_CONFIG[type];
  const q = param(searchParams.q)?.slice(0, 200);
  const category = param(searchParams.category);
  const tag = param(searchParams.tag);
  const sort = param(searchParams.sort) === "oldest" ? "oldest" : "newest";
  const page = clampPage(param(searchParams.page));
  const ctfPlatform = pick<CtfPlatform>(param(searchParams.platform), CTF_PLATFORMS);
  const ctfCategory = pick<CtfCategory>(param(searchParams.ctf_category), CTF_CATEGORIES);
  const ctfDifficulty = pick<CtfDifficulty>(param(searchParams.difficulty), CTF_DIFFICULTIES);

  const [result, categories, tags] = await Promise.all([
    listPublishedPosts({ type, q, category, tag, sort, page, ctfPlatform, ctfCategory, ctfDifficulty }),
    getCategories(),
    getTags(),
  ]);

  const selects: FilterSelect[] =
    type === "ctf_writeup"
      ? [
          { name: "platform", label: "All platforms", value: ctfPlatform, options: Object.entries(CTF_PLATFORMS).map(([value, label]) => ({ value, label })) },
          { name: "ctf_category", label: "All categories", value: ctfCategory, options: Object.entries(CTF_CATEGORIES).map(([value, label]) => ({ value, label })) },
          { name: "difficulty", label: "Any difficulty", value: ctfDifficulty, options: Object.entries(CTF_DIFFICULTIES).map(([value, label]) => ({ value, label })) },
          { name: "tag", label: "All tags", value: tag, options: tags.map((t) => ({ value: t.slug, label: `#${t.name}` })) },
        ]
      : [
          { name: "category", label: "All categories", value: category, options: categories.map((c) => ({ value: c.slug, label: c.name })) },
          { name: "tag", label: "All tags", value: tag, options: tags.map((t) => ({ value: t.slug, label: `#${t.name}` })) },
        ];

  const params = {
    q,
    category,
    tag,
    sort: sort === "oldest" ? sort : undefined,
    platform: ctfPlatform,
    ctf_category: ctfCategory,
    difficulty: ctfDifficulty,
  };

  return (
    <Container className="py-12 sm:py-16">
      <header className="mb-10 max-w-3xl">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-accent">~/{config.path.slice(1)}</p>
        <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">{config.plural}</h1>
        <p className="mt-3 text-lg text-muted">{config.description}</p>
      </header>

      <FilterBar action={config.path} q={q} sort={sort} selects={selects} placeholder={`Search ${config.plural.toLowerCase()}…`} />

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
        <PostGrid posts={result.posts} />
      ) : (
        <EmptyState
          title="Nothing found"
          description="No published content matches these filters yet."
          action={
            <LinkButton href={config.path} variant="secondary">
              Reset filters
            </LinkButton>
          }
        />
      )}

      <Pagination page={result.page} pageCount={result.pageCount} basePath={config.path} params={params} />
    </Container>
  );
}
