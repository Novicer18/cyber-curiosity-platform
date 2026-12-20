import type { MetadataRoute } from "next";
import { POST_TYPE_CONFIG, POST_TYPES, postUrl } from "@/lib/constants";
import { getSitemapEntries } from "@/lib/data/posts";
import { siteUrl } from "@/lib/utils";

export const revalidate = 3600;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getSitemapEntries();
  const now = new Date();
  return [
    { url: siteUrl("/"), lastModified: now, changeFrequency: "daily", priority: 1 },
    ...POST_TYPES.map((t) => ({
      url: siteUrl(POST_TYPE_CONFIG[t].path),
      lastModified: now,
      changeFrequency: "daily" as const,
      priority: 0.8,
    })),
    { url: siteUrl("/about"), changeFrequency: "monthly", priority: 0.5 },
    ...posts.map((p) => ({
      url: siteUrl(postUrl(p.post_type, p.slug)),
      lastModified: new Date(p.updated_at),
      changeFrequency: "weekly" as const,
      priority: 0.7,
    })),
  ];
}
