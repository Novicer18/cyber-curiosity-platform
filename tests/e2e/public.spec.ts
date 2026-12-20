import { expect, test } from "@playwright/test";

test.describe("public site", () => {
  test("home page shows real published content from the database", async ({ page }) => {
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Cyber-Curiosity");
    await expect(page.getByText("Explore. Learn. Analyze. Secure.").first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Featured publications" })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Latest publications" })).toBeVisible();
    await expect(page.getByRole("heading", { level: 2, name: "CTF writeups", exact: true })).toBeVisible();
    await expect(page.getByRole("heading", { name: "Popular categories" })).toBeVisible();
    await expect(page.getByRole("link", { name: /Understanding Cross-Site Scripting/ }).first()).toBeVisible();
    // The demo draft must never appear.
    await expect(page.getByText("Should Never Be Public")).toHaveCount(0);
  });

  test("all section pages load", async ({ page }) => {
    for (const [path, heading] of [
      ["/articles", "Articles"],
      ["/ctf-writeups", "CTF Writeups"],
      ["/notes", "Notes"],
      ["/tutorials", "Tutorials"],
      ["/about", "About"],
      ["/search", "Search the knowledge base"],
    ]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.getByRole("heading", { level: 1 })).toContainText(heading);
    }
  });

  test("article search, tag filter, category filter and sorting", async ({ page }) => {
    await page.goto("/articles?q=wireshark");
    await expect(page.getByText("1 result")).toBeVisible();
    await expect(page.getByRole("link", { name: /Wireshark Packet Analysis/ })).toBeVisible();

    await page.goto("/articles?tag=xss");
    await expect(page.getByRole("link", { name: /Cross-Site Scripting/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Wireshark/ })).toHaveCount(0);

    await page.goto("/articles?category=network-security");
    await expect(page.getByRole("link", { name: /Wireshark/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Cross-Site/ })).toHaveCount(0);

    await page.goto("/articles?sort=oldest");
    const titles = await page.locator("article h3").allTextContents();
    expect(titles[0]).toContain("Cross-Site Scripting");

    // Prefix search via the form
    await page.goto("/search");
    await page.getByRole("searchbox", { name: "Search" }).fill("privil");
    await page.getByRole("button", { name: "Apply" }).click();
    await expect(page).toHaveURL(/q=privil/);
    await expect(page.getByRole("link", { name: /Linux File Permissions/ })).toBeVisible();
    await expect(page.getByRole("link", { name: /Hack The Box Writeup/ })).toBeVisible();
  });

  test("hostile search input is handled safely", async ({ page }) => {
    const res = await page.goto("/search?q=" + encodeURIComponent("') | !! <script>alert(1)</script> & :*"));
    expect(res?.status()).toBe(200);
    await expect(page.locator("script:text('alert(1)')")).toHaveCount(0);
  });

  test("CTF filters by platform and difficulty", async ({ page }) => {
    await page.goto("/ctf-writeups?platform=hackthebox&difficulty=easy");
    await expect(page.getByRole("link", { name: /Hack The Box Writeup/ })).toBeVisible();
    await page.goto("/ctf-writeups?platform=picoctf");
    await expect(page.getByText("Nothing found")).toBeVisible();
  });

  test("post page has metadata, TOC, highlighted code, spoiler and SEO tags", async ({ page }) => {
    await page.goto("/ctf-writeups/demo-my-first-hack-the-box-writeup");
    await expect(page.getByRole("heading", { level: 1 })).toContainText("Hack The Box");
    await expect(page.getByRole("navigation", { name: "Table of contents" }).first()).toBeAttached();
    await expect(page.locator(".code-block .hljs").first()).toBeVisible();
    const spoiler = page.locator("details.spoiler");
    await expect(spoiler).toBeVisible();
    await expect(spoiler).not.toHaveAttribute("open", "");
    await spoiler.locator("summary").click();
    await expect(spoiler.getByText("HTB{this_is_a_demo_flag_not_real}")).toBeVisible();
    await expect(page.getByText("min read").first()).toBeVisible();
    await expect(page.getByRole("link", { name: "#nmap" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Copy link" })).toBeVisible();
    await expect(page.locator('meta[property="og:type"]')).toHaveAttribute("content", "article");
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute("content", "summary_large_image");
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute("href", /\/ctf-writeups\/demo-my-first-hack-the-box-writeup$/);
    const ld = await page.locator('script[type="application/ld+json"]').textContent();
    expect(JSON.parse(ld!)["@type"]).toBe("BlogPosting");
  });

  test("article page shows related and adjacent posts", async ({ page }) => {
    await page.goto("/articles/demo-wireshark-packet-analysis-basics");
    await expect(page.getByRole("navigation", { name: "Adjacent posts" })).toContainText("Cross-Site Scripting");
    await expect(page.getByRole("heading", { name: "Related posts" })).toBeVisible();
  });

  test("drafts are not reachable by direct URL", async ({ page, request }) => {
    const res = await page.goto("/articles/demo-private-draft");
    expect(res?.status()).toBe(404);
    const sitemap = await (await request.get("/sitemap.xml")).text();
    expect(sitemap).toContain("demo-understanding-cross-site-scripting-xss");
    expect(sitemap).not.toContain("demo-private-draft");
  });

  test("admin routes redirect unauthenticated visitors to login", async ({ page }) => {
    for (const path of ["/admin", "/admin/posts", "/admin/posts/new", "/admin/media", "/admin/settings"]) {
      await page.goto(path);
      await expect(page).toHaveURL(/\/login/);
    }
    await expect(page.getByRole("heading", { name: "Administrator login" })).toBeVisible();
  });

  test("security headers and robots", async ({ request }) => {
    const res = await request.get("/");
    const h = res.headers();
    expect(h["content-security-policy"]).toContain("frame-ancestors 'none'");
    expect(h["x-frame-options"]).toBe("DENY");
    expect(h["x-content-type-options"]).toBe("nosniff");
    expect(h["x-powered-by"]).toBeUndefined();
    const robots = await (await request.get("/robots.txt")).text();
    expect(robots).toContain("Disallow: /admin");
  });

  test("there is no public registration page", async ({ page }) => {
    for (const path of ["/register", "/signup"]) {
      const res = await page.goto(path);
      expect(res?.status()).toBe(404);
    }
  });
});
