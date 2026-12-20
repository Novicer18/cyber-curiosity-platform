import { z } from "zod";
import {
  CONTENT_FORMATS,
  CTF_CATEGORIES,
  CTF_DIFFICULTIES,
  CTF_PLATFORMS,
  POST_STATUSES,
  POST_TYPES,
} from "@/lib/constants";

const slugRegex = /^[a-z0-9]+(-[a-z0-9]+)*$/;

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => (v === "" ? null : v))
    .nullable()
    .optional()
    .transform((v) => v ?? null);

const optionalEnum = <T extends readonly [string, ...string[]]>(values: T) =>
  z
    .union([z.enum(values), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null));

export const httpsUrl = z
  .string()
  .trim()
  .max(2048)
  .refine((v) => {
    try {
      const u = new URL(v);
      return u.protocol === "https:" || u.protocol === "http:";
    } catch {
      return false;
    }
  }, "Must be a valid http(s) URL");

export const tagNameSchema = z
  .string()
  .trim()
  .min(1)
  .max(40)
  .regex(/^[\p{L}\p{N} ._+#-]+$/u, "Tags may contain letters, numbers, spaces and . _ + # -");

export const postInputSchema = z.object({
  id: z.uuid().optional(),
  title: z.string().trim().min(1, "Title is required").max(200),
  slug: z
    .string()
    .trim()
    .min(1, "Slug is required")
    .max(120)
    .regex(slugRegex, "Slug may only contain lowercase letters, numbers and single hyphens"),
  excerpt: optionalText(500),
  content: z.string().max(200_000, "Content is too long"),
  content_format: z.enum(CONTENT_FORMATS).default("markdown"),
  post_type: z.enum(POST_TYPES),
  category_id: z
    .union([z.uuid(), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
  cover_image: z
    .union([httpsUrl, z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
  status: z.enum(POST_STATUSES),
  featured: z.boolean().default(false),
  seo_title: optionalText(70),
  seo_description: optionalText(170),
  ctf_platform: optionalEnum(Object.keys(CTF_PLATFORMS) as [string, ...string[]]),
  ctf_category: optionalEnum(Object.keys(CTF_CATEGORIES) as [string, ...string[]]),
  ctf_difficulty: optionalEnum(Object.keys(CTF_DIFFICULTIES) as [string, ...string[]]),
  tags: z.array(tagNameSchema).max(20, "At most 20 tags").default([]),
});

export type PostInput = z.infer<typeof postInputSchema>;

/** Parse the editor's FormData into a validated object. */
export function parsePostForm(formData: FormData) {
  let tags: unknown = [];
  try {
    tags = JSON.parse(String(formData.get("tags") ?? "[]"));
  } catch {
    tags = [];
  }
  const str = (key: string) => {
    const v = formData.get(key);
    return typeof v === "string" ? v : undefined;
  };
  return postInputSchema.safeParse({
    id: str("id") || undefined,
    title: str("title") ?? "",
    slug: str("slug") ?? "",
    excerpt: str("excerpt"),
    content: str("content") ?? "",
    content_format: str("content_format") || "markdown",
    post_type: str("post_type"),
    category_id: str("category_id"),
    cover_image: str("cover_image"),
    status: str("intent") ?? str("status"),
    featured: formData.get("featured") === "on" || formData.get("featured") === "true",
    seo_title: str("seo_title"),
    seo_description: str("seo_description"),
    ctf_platform: str("ctf_platform"),
    ctf_category: str("ctf_category"),
    ctf_difficulty: str("ctf_difficulty"),
    tags,
  });
}
