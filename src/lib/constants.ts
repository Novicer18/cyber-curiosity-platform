export const SITE_NAME = "Cybersecurity Knowledge";
export const SITE_TAGLINE = "Explore. Learn. Analyze. Secure.";
export const SITE_DESCRIPTION =
  "A personal cybersecurity knowledge platform: articles, CTF writeups, technical notes and tutorials.";

export const PAGE_SIZE = 9;

export const POST_TYPES = ["article", "ctf_writeup", "note", "tutorial"] as const;
export type PostType = (typeof POST_TYPES)[number];

export const POST_STATUSES = ["draft", "published", "archived"] as const;
export type PostStatus = (typeof POST_STATUSES)[number];

export const CONTENT_FORMATS = ["markdown", "mdx"] as const;
export type ContentFormat = (typeof CONTENT_FORMATS)[number];

/** Route + label configuration for each content type. */
export const POST_TYPE_CONFIG: Record<
  PostType,
  { label: string; plural: string; path: string; description: string }
> = {
  article: {
    label: "Article",
    plural: "Articles",
    path: "/articles",
    description: "In-depth cybersecurity articles, research and analysis.",
  },
  ctf_writeup: {
    label: "CTF Writeup",
    plural: "CTF Writeups",
    path: "/ctf-writeups",
    description: "Documented solutions and methodology for capture-the-flag challenges.",
  },
  note: {
    label: "Note",
    plural: "Notes",
    path: "/notes",
    description: "A searchable personal knowledge base: commands, cheatsheets and quick references.",
  },
  tutorial: {
    label: "Tutorial",
    plural: "Tutorials",
    path: "/tutorials",
    description: "Step-by-step technical guides with code examples and references.",
  },
};

export function postUrl(type: PostType, slug: string): string {
  return `${POST_TYPE_CONFIG[type].path}/${slug}`;
}

export const CTF_PLATFORMS = {
  hackthebox: "Hack The Box",
  tryhackme: "TryHackMe",
  picoctf: "PicoCTF",
  ctf_competition: "CTF Competition",
  other: "Other",
} as const;
export type CtfPlatform = keyof typeof CTF_PLATFORMS;

export const CTF_CATEGORIES = {
  web: "Web",
  cryptography: "Cryptography",
  forensics: "Forensics",
  reverse_engineering: "Reverse Engineering",
  pwn: "Pwn",
  steganography: "Steganography",
  osint: "OSINT",
  misc: "Miscellaneous",
} as const;
export type CtfCategory = keyof typeof CTF_CATEGORIES;

export const CTF_DIFFICULTIES = {
  easy: "Easy",
  medium: "Medium",
  hard: "Hard",
  insane: "Insane",
} as const;
export type CtfDifficulty = keyof typeof CTF_DIFFICULTIES;

export const MEDIA_BUCKET = "media";
/** 4 MB — below Vercel's 4.5 MB function request body limit. */
export const MAX_UPLOAD_BYTES = 4 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = [
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/avif",
] as const;
export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];
