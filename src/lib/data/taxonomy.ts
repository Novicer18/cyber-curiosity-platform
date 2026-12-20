import "server-only";
import { cache } from "react";
import { createPublicClient } from "@/lib/supabase/public";
import type { SiteSettings, TaxonomyRef } from "@/types/content";

export const getCategories = cache(async (): Promise<TaxonomyRef[]> => {
  const { data, error } = await createPublicClient().from("categories").select("id, name, slug").order("name");
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return data ?? [];
});

export const getTags = cache(async (): Promise<TaxonomyRef[]> => {
  const { data, error } = await createPublicClient().from("tags").select("id, name, slug").order("name");
  if (error) throw new Error(`Failed to load tags: ${error.message}`);
  return data ?? [];
});

/** Categories ordered by number of published posts (RLS limits the count to published). */
export async function getPopularCategories(limit = 8) {
  const { data, error } = await createPublicClient()
    .from("category_stats")
    .select("id, name, slug, description, post_count")
    .gt("post_count", 0)
    .order("post_count", { ascending: false })
    .limit(limit);
  if (error) throw new Error(`Failed to load categories: ${error.message}`);
  return data ?? [];
}

const DEFAULT_SETTINGS: SiteSettings = {
  author_name: "Site Owner",
  hero_intro: null,
  about_content: "",
  github_url: null,
  linkedin_url: null,
  twitter_url: null,
  hackthebox_url: null,
  tryhackme_url: null,
  website_url: null,
  contact_email: null,
};

export const getSiteSettings = cache(async (): Promise<SiteSettings> => {
  const { data } = await createPublicClient()
    .from("site_settings")
    .select(
      "author_name, hero_intro, about_content, github_url, linkedin_url, twitter_url, hackthebox_url, tryhackme_url, website_url, contact_email",
    )
    .eq("id", 1)
    .maybeSingle();
  return data ?? DEFAULT_SETTINGS;
});
