import { z } from "zod";
import { httpsUrl } from "./post";

const slug = z
  .string()
  .trim()
  .max(80)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Slug may only contain lowercase letters, numbers and hyphens");

export const categorySchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(60),
  slug: z.union([slug, z.literal("")]).optional(),
  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .transform((v) => (v ? v : null)),
});

export const tagSchema = z.object({
  id: z.uuid().optional(),
  name: z.string().trim().min(1, "Name is required").max(40),
  slug: z.union([slug.max(60), z.literal("")]).optional(),
});

const optionalHttps = z
  .union([
    httpsUrl.refine((v) => v.startsWith("https://"), "Must start with https://"),
    z.literal(""),
  ])
  .optional()
  .transform((v) => (v ? v : null));

export const settingsSchema = z.object({
  author_name: z.string().trim().min(1, "Author name is required").max(80),
  hero_intro: z
    .string()
    .trim()
    .max(600)
    .optional()
    .transform((v) => (v ? v : null)),
  about_content: z.string().max(50_000),
  github_url: optionalHttps,
  linkedin_url: optionalHttps,
  twitter_url: optionalHttps,
  hackthebox_url: optionalHttps,
  tryhackme_url: optionalHttps,
  website_url: optionalHttps,
  contact_email: z
    .union([z.email(), z.literal("")])
    .optional()
    .transform((v) => (v ? v : null)),
});

export const passwordSchema = z
  .object({
    password: z.string().min(12, "Use at least 12 characters").max(128),
    confirm: z.string(),
  })
  .refine((d) => d.password === d.confirm, { message: "Passwords do not match", path: ["confirm"] });

export const loginSchema = z.object({
  email: z.email("Enter a valid email").max(254),
  password: z.string().min(1, "Password is required").max(128),
});
