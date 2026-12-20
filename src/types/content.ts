import type { CtfCategory, CtfDifficulty, CtfPlatform, PostStatus, PostType, ContentFormat } from "@/lib/constants";

export type TaxonomyRef = { id: string; name: string; slug: string };

export type PostCardData = {
  id: string;
  title: string;
  slug: string;
  excerpt: string | null;
  post_type: PostType;
  cover_image: string | null;
  published_at: string | null;
  updated_at: string;
  reading_time: number;
  featured: boolean;
  ctf_platform: CtfPlatform | null;
  ctf_category: CtfCategory | null;
  ctf_difficulty: CtfDifficulty | null;
  category: TaxonomyRef | null;
  tags: TaxonomyRef[];
};

export type PostFull = PostCardData & {
  content: string;
  content_format: ContentFormat;
  seo_title: string | null;
  seo_description: string | null;
  created_at: string;
  status: PostStatus;
};

export type SiteSettings = {
  author_name: string;
  hero_intro: string | null;
  about_content: string;
  github_url: string | null;
  linkedin_url: string | null;
  twitter_url: string | null;
  hackthebox_url: string | null;
  tryhackme_url: string | null;
  website_url: string | null;
  contact_email: string | null;
};
