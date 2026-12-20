import type { PostCardData, PostFull, TaxonomyRef } from "@/types/content";

export const CARD_FIELDS =
  "id, title, slug, excerpt, post_type, cover_image, published_at, updated_at, reading_time, featured, ctf_platform, ctf_category, ctf_difficulty, category:categories(id, name, slug), post_tags(tag:tags(id, name, slug))";

export const FULL_FIELDS = `${CARD_FIELDS}, content, content_format, seo_title, seo_description, created_at, status`;

type RawTagJoin = { tag: TaxonomyRef | null } | null;
type RawPost = Record<string, unknown> & { post_tags?: RawTagJoin[] | null; category?: TaxonomyRef | null };

export function normalizePost<T extends PostCardData = PostCardData>(row: unknown): T {
  const raw = row as RawPost;
  const { post_tags, ...rest } = raw;
  const tags = (post_tags ?? [])
    .map((pt) => pt?.tag)
    .filter((t): t is TaxonomyRef => Boolean(t))
    .sort((a, b) => a.name.localeCompare(b.name));
  return { ...rest, category: raw.category ?? null, tags } as unknown as T;
}

export function normalizePosts(rows: unknown[] | null): PostCardData[] {
  return (rows ?? []).map((r) => normalizePost(r));
}

export type { PostFull };
