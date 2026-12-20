import { describe, expect, it } from "vitest";
import { slugify, readingTime, clampPage } from "@/lib/utils";
import { extractToc } from "@/lib/markdown/toc";
import { buildTsQuery } from "@/lib/search";
import { createRateLimiter } from "@/lib/rate-limit";
import { postInputSchema, parsePostForm } from "@/lib/validation/post";
import { sniffImageType, validateImageUpload } from "@/lib/validation/upload";

describe("slugify", () => {
  it("creates DB-compatible slugs", () => {
    expect(slugify("Understanding Cross-Site Scripting (XSS)!")).toBe("understanding-cross-site-scripting-xss");
    expect(slugify("  Ünïcödé  --  Tïtle ")).toBe("unicode-title");
    expect(slugify("---")).toBe("");
    expect(slugify("a".repeat(200)).length).toBeLessThanOrEqual(120);
  });
});

describe("readingTime", () => {
  it("is at least one minute and grows with length", () => {
    expect(readingTime("short")).toBe(1);
    expect(readingTime("word ".repeat(1000))).toBe(5);
  });
});

describe("clampPage", () => {
  it("rejects invalid page numbers", () => {
    expect(clampPage(undefined)).toBe(1);
    expect(clampPage("-3")).toBe(1);
    expect(clampPage("abc")).toBe(1);
    expect(clampPage("99999")).toBe(1000);
    expect(clampPage("4")).toBe(4);
  });
});

describe("extractToc", () => {
  it("extracts h2/h3, ignores code fences and dedupes ids like rehype-slug", () => {
    const toc = extractToc("# Title\n## Setup\n```bash\n## not a heading\n```\n### `nmap` Usage\n## Setup");
    expect(toc).toEqual([
      { id: "setup", text: "Setup", level: 2 },
      { id: "nmap-usage", text: "nmap Usage", level: 3 },
      { id: "setup-1", text: "Setup", level: 2 },
    ]);
  });
});

describe("buildTsQuery", () => {
  it("builds prefix queries and strips tsquery operators", () => {
    expect(buildTsQuery("nmap scan")).toBe("nmap:* & scan:*");
    expect(buildTsQuery("a' | b & !c <-> (d)")).toBe("a:* & b:* & c:* & d:*");
    expect(buildTsQuery("   ")).toBeNull();
    expect(buildTsQuery(undefined)).toBeNull();
  });
});

describe("rate limiter", () => {
  it("blocks after the limit and resets after the window", () => {
    const rl = createRateLimiter({ limit: 2, windowMs: 1000 });
    expect(rl.check("k", 0).allowed).toBe(true);
    expect(rl.check("k", 1).allowed).toBe(true);
    expect(rl.check("k", 2).allowed).toBe(false);
    expect(rl.check("k", 1001).allowed).toBe(true);
  });
});

describe("post validation", () => {
  const base = { title: "T", slug: "t", content: "", post_type: "article", status: "draft" };
  it("accepts a minimal valid post", () => {
    expect(postInputSchema.safeParse(base).success).toBe(true);
  });
  it("rejects bad slugs, statuses, types and non-http cover URLs", () => {
    expect(postInputSchema.safeParse({ ...base, slug: "Bad Slug" }).success).toBe(false);
    expect(postInputSchema.safeParse({ ...base, slug: "../etc" }).success).toBe(false);
    expect(postInputSchema.safeParse({ ...base, status: "secret" }).success).toBe(false);
    expect(postInputSchema.safeParse({ ...base, post_type: "page" }).success).toBe(false);
    expect(postInputSchema.safeParse({ ...base, cover_image: "javascript:alert(1)" }).success).toBe(false);
  });
  it("parses form data, using the submit intent as status", () => {
    const fd = new FormData();
    fd.set("title", "Hello");
    fd.set("slug", "hello");
    fd.set("content", "x");
    fd.set("post_type", "ctf_writeup");
    fd.set("status", "draft");
    fd.set("intent", "published");
    fd.set("tags", JSON.stringify(["web", "xss"]));
    fd.set("ctf_platform", "hackthebox");
    const r = parsePostForm(fd);
    expect(r.success).toBe(true);
    if (r.success) {
      expect(r.data.status).toBe("published");
      expect(r.data.tags).toEqual(["web", "xss"]);
      expect(r.data.ctf_platform).toBe("hackthebox");
      expect(r.data.category_id).toBeNull();
    }
  });
});

describe("upload validation", () => {
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xe0]);
  const svg = new TextEncoder().encode('<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
  const elf = Uint8Array.from([0x7f, 0x45, 0x4c, 0x46, 2, 1, 1, 0]);
  const php = new TextEncoder().encode("<?php system($_GET['c']); ?>");

  it("detects real image types from magic bytes", () => {
    expect(sniffImageType(png)).toBe("image/png");
    expect(sniffImageType(jpeg)).toBe("image/jpeg");
    expect(sniffImageType(new TextEncoder().encode("GIF89a......"))).toBe("image/gif");
    expect(sniffImageType(new TextEncoder().encode("RIFF\0\0\0\0WEBPVP8 "))).toBe("image/webp");
  });

  it("rejects SVG, executables and scripts even with an image file name", () => {
    expect(validateImageUpload({ name: "x.svg", size: svg.length }, svg).ok).toBe(false);
    expect(validateImageUpload({ name: "x.png", size: elf.length }, elf).ok).toBe(false);
    expect(validateImageUpload({ name: "shell.php.jpg", size: php.length }, php).ok).toBe(false);
  });

  it("rejects empty and oversized files", () => {
    expect(validateImageUpload({ name: "a.png", size: 0 }, png).ok).toBe(false);
    expect(validateImageUpload({ name: "a.png", size: 5 * 1024 * 1024 }, png).ok).toBe(false);
  });

  it("returns a sanitized file name with the sniffed extension", () => {
    const r = validateImageUpload({ name: "../../etc/pa ss<wd>.exe", size: 100 }, png);
    expect(r.ok && r.safeName).toMatch(/^[\w.-]+\.png$/);
    expect(r.ok && r.safeName).not.toContain("/");
  });
});
