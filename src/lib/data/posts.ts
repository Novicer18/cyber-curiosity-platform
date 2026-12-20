import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import { PAGE_SIZE, type CtfCategory, type CtfDifficulty, type CtfPlatform, type PostType } from "@/lib/constants";
import { buildTsQuery } from "@/lib/search";
import type { PostCardData, PostFull } from "@/types/content";
import { CARD_FIELDS, FULL_FIELDS, normalizePost, normalizePosts } from "./normalize";

export type ListOptions = {
  type?: PostType;
  q?: string;
  category?: string;
  tag?: string;
  sort?: "newest" | "oldest";
  page?: number;
  pageSize?: number;
  ctfPlatform?: CtfPlatform;
  ctfCategory?: CtfCategory;
  ctfDifficulty?: CtfDifficulty;
};

export type ListResult = { posts: PostCardData[]; total: number; page: number; pageCount: number };

const EMPTY = (page: number): ListResult => ({ posts: [], total: 0, page, pageCount: 0 });

function nowIso() {
  return new Date().toISOString();
}

/** Published posts only — enforced here and, independently, by RLS. */
export async function listPublishedPosts(opts: ListOptions = {}): Promise<ListResult> {
  const supabase = createPublicClient();
  const page = opts.page ?? 1;
  const pageSize = opts.pageSize ?? PAGE_SIZE;

  let query = supabase
    .from("posts")
    .select(CARD_FIELDS, { count: "exact" })
    .eq("status", "published")
    .lte("published_at", nowIso());

  if (opts.type) query = query.eq("post_type", opts.type);
  if (opts.ctfPlatform) query = query.eq("ctf_platform", opts.ctfPlatform);
  if (opts.ctfCategory) query = query.eq("ctf_category", opts.ctfCategory);
  if (opts.ctfDifficulty) query = query.eq("ctf_difficulty", opts.ctfDifficulty);

  if (opts.category) {
    const { data: cat } = await supabase.from("categories").select("id").eq("slug", opts.category).maybeSingle();
    if (!cat) return EMPTY(page);
    query = query.eq("category_id", cat.id);
  }

  if (opts.tag) {
    const { data: tag } = await supabase.from("tags").select("id").eq("slug", opts.tag).maybeSingle();
    if (!tag) return EMPTY(page);
    const { data: links } = await supabase.from("post_tags").select("post_id").eq("tag_id", tag.id);
    const ids = (links ?? []).map((l) => l.post_id);
    if (!ids.length) return EMPTY(page);
    query = query.in("id", ids);
  }

  const tsquery = buildTsQuery(opts.q);
  if (tsquery) query = query.textSearch("search_vector", tsquery, { config: "english" });

  const from = (page - 1) * pageSize;
  const { data, count, error } = await query
    .order("published_at", { ascending: opts.sort === "oldest" })
    .range(from, from + pageSize - 1);

  if (error) {
    // PostgREST returns 416 when the requested page is past the end.
    if (error.code === "PGRST103") return EMPTY(page);
    throw new Error(`Failed to load posts: ${error.message}`);
  }
  const total = count ?? 0;
  return { posts: normalizePosts(data), total, page, pageCount: Math.ceil(total / pageSize) };
}

export const getPublishedPost = cache(async (type: PostType, slug: string): Promise<PostFull | null> => {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("posts")
    .select(FULL_FIELDS)
    .eq("slug", slug)
    .eq("post_type", type)
    .eq("status", "published")
    .lte("published_at", nowIso())
    .maybeSingle();
  if (error) throw new Error(`Failed to load post: ${error.message}`);
  return data ? normalizePost<PostFull>(data) : null;
});

export async function getFeaturedPosts(limit = 3, type?: PostType): Promise<PostCardData[]> {
  const supabase = createPublicClient();
  let query = supabase
    .from("posts")
    .select(CARD_FIELDS)
    .eq("status", "published")
    .eq("featured", true)
    .lte("published_at", nowIso());
  if (type) query = query.eq("post_type", type);
  const { data, error } = await query.order("published_at", { ascending: false }).limit(limit);
  if (error) throw new Error(`Failed to load featured posts: ${error.message}`);
  return normalizePosts(data);
}

export async function getLatestPosts(limit = 6, type?: PostType): Promise<PostCardData[]> {
  return (await listPublishedPosts({ type, pageSize: limit })).posts;
}

/** Previous (older) and next (newer) posts of the same type. */
export async function getAdjacentPosts(post: PostCardData) {
  if (!post.published_at) return { previous: null, next: null };
  const supabase = createPublicClient();
  const base = () =>
    supabase
      .from("posts")
      .select("title, slug, post_type")
      .eq("status", "published")
      .eq("post_type", post.post_type)
      .lte("published_at", nowIso());
  const [prev, next] = await Promise.all([
    base().lt("published_at", post.published_at).order("published_at", { ascending: false }).limit(1).maybeSingle(),
    base().gt("published_at", post.published_at).order("published_at", { ascending: true }).limit(1).maybeSingle(),
  ]);
  return { previous: prev.data ?? null, next: next.data ?? null };
}

/** Posts sharing tags first, then the same category. */
export async function getRelatedPosts(post: PostCardData, limit = 3): Promise<PostCardData[]> {
  const supabase = createPublicClient();
  const found = new Map<string, PostCardData>();

  if (post.tags.length) {
    const { data: links } = await supabase
      .from("post_tags")
      .select("post_id")
      .in(
        "tag_id",
        post.tags.map((t) => t.id),
      )
      .neq("post_id", post.id)
      .limit(50);
    const ids = Array.from(new Set((links ?? []).map((l) => l.post_id)));
    if (ids.length) {
      const { data } = await supabase
        .from("posts")
        .select(CARD_FIELDS)
        .in("id", ids)
        .eq("status", "published")
        .lte("published_at", nowIso())
        .order("published_at", { ascending: false })
        .limit(limit);
      for (const p of normalizePosts(data)) found.set(p.id, p);
    }
  }

  if (found.size < limit && post.category) {
    const { data } = await supabase
      .from("posts")
      .select(CARD_FIELDS)
      .eq("category_id", post.category.id)
      .eq("status", "published")
      .lte("published_at", nowIso())
      .neq("id", post.id)
      .order("published_at", { ascending: false })
      .limit(limit);
    for (const p of normalizePosts(data)) if (!found.has(p.id)) found.set(p.id, p);
  }

  return Array.from(found.values()).slice(0, limit);
}

/** Lightweight list for the sitemap. */
export async function getSitemapEntries() {
  const supabase = createPublicClient();
  const { data, error } = await supabase
    .from("posts")
    .select("slug, post_type, updated_at")
    .eq("status", "published")
    .lte("published_at", nowIso())
    .order("published_at", { ascending: false })
    .limit(5000);
  if (error) throw new Error(`Failed to load sitemap entries: ${error.message}`);
  return data ?? [];
}
