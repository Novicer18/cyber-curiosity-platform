import { expect, test, type Page } from "@playwright/test";

const email = process.env.E2E_ADMIN_EMAIL!;
const password = process.env.E2E_ADMIN_PASSWORD!;
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==",
  "base64",
);

test.describe.configure({ mode: "serial" });

async function login(page: Page) {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill(password);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

test.beforeAll(() => {
  if (!email || !password) throw new Error("Set E2E_ADMIN_EMAIL and E2E_ADMIN_PASSWORD");
});

test("rejects an invalid password with a generic message", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("definitely-wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Invalid email or password.")).toBeVisible();
  await expect(page).toHaveURL(/\/login/);
});

test("full publishing workflow: create, preview, publish, edit, unpublish, delete", async ({ page, browser }) => {
  await login(page);
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await expect(page.getByTestId("stat-drafts")).not.toHaveText("");

  const stamp = Date.now();
  const title = `E2E Test Post ${stamp}`;
  const slug = `e2e-test-post-${stamp}`;
  const visitor = await browser.newContext(); // no cookies
  const visitorPage = await visitor.newPage();

  // Create a draft
  await page.goto("/admin/posts/new?type=article");
  await page.getByLabel("Title", { exact: true }).fill(title);
  await expect(page.getByLabel("Slug", { exact: true })).toHaveValue(slug);
  await page.getByLabel("Excerpt").fill("Automated end-to-end test post.");
  await page.locator("#content").fill("## Section One\n\nHello **world**.\n\n```python\nprint('hi')\n```\n\n<script>alert('xss')</script>");
  await expect(page.getByLabel("Live preview").locator("strong")).toHaveText("world");
  await page.getByLabel("Add tag").fill("e2e-tag");
  await page.getByLabel("Add tag").press("Enter");
  await page.getByLabel("Category").selectOption({ label: "Web Security" });
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page).toHaveURL(/\/admin\/posts\/[0-9a-f-]+\/edit\?saved=1/);
  await expect(page.getByText("Post created.")).toBeVisible();
  const editUrl = page.url().replace("?saved=1", "");

  // Draft privacy
  let res = await visitorPage.goto(`/articles/${slug}`);
  expect(res?.status()).toBe(404);

  // Admin preview works for the draft
  await page.goto(editUrl.replace("/edit", "/preview"));
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(page.locator("script:text('xss')")).toHaveCount(0);

  // Publish
  await page.goto(editUrl);
  await page.getByRole("button", { name: "Publish" }).click();
  await expect(page.getByText("Published successfully.")).toBeVisible();
  res = await visitorPage.goto(`/articles/${slug}`);
  expect(res?.status()).toBe(200);
  await expect(visitorPage.getByRole("heading", { level: 1 })).toHaveText(title);
  await expect(visitorPage.getByRole("link", { name: "#e2e-tag" })).toBeVisible();
  await expect(visitorPage.locator("script:text(\"alert('xss')\")")).toHaveCount(0);

  // Edit and update the publication
  await page.getByLabel("Title", { exact: true }).fill(`${title} (edited)`);
  await expect(page.getByText("Unsaved changes")).toBeVisible();
  await page.getByRole("button", { name: "Update publication" }).click();
  // The dirty indicator clears only after the server confirms the save.
  await expect(page.getByText("Unsaved changes")).toBeHidden();
  await expect(page.getByText("Published successfully.")).toBeVisible();
  await visitorPage.goto(`/articles/${slug}`);
  await expect(visitorPage.getByRole("heading", { level: 1 })).toHaveText(`${title} (edited)`);

  // Unpublish -> hidden again
  await page.getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByText("Draft saved successfully.")).toBeVisible();
  res = await visitorPage.goto(`/articles/${slug}`);
  expect(res?.status()).toBe(404);

  // Delete requires typing DELETE
  await page.getByRole("button", { name: "Delete post" }).click();
  const dialog = page.getByRole("dialog");
  const confirmBtn = dialog.getByRole("button", { name: "Delete permanently" });
  await expect(confirmBtn).toBeDisabled();
  await dialog.getByLabel(/Type DELETE/).fill("delete");
  await expect(confirmBtn).toBeDisabled();
  await dialog.getByLabel(/Type DELETE/).fill("DELETE");
  await confirmBtn.click();
  await expect(page).toHaveURL(/\/admin\/posts\?deleted=1/);
  await expect(page.getByText(title)).toHaveCount(0);

  await visitor.close();
});

test("quick publish/unpublish from the post list", async ({ page, browser }) => {
  await login(page);
  await page.goto("/admin/posts?status=draft&q=unpublished");
  const row = page.getByRole("row", { name: /Should Never Be Public/ });
  await row.getByRole("button", { name: "Publish" }).click();
  const visitor = await browser.newContext();
  const v = await visitor.newPage();
  expect((await v.goto("/articles/demo-private-draft"))?.status()).toBe(200);
  await page.goto("/admin/posts?q=unpublished");
  await page.getByRole("row", { name: /Should Never Be Public/ }).getByRole("button", { name: "Unpublish" }).click();
  await expect(page.getByRole("row", { name: /Should Never Be Public/ }).getByRole("button", { name: "Publish" })).toBeVisible();
  expect((await v.goto("/articles/demo-private-draft"))?.status()).toBe(404);
  await visitor.close();
});

test("categories and tags CRUD", async ({ page }) => {
  await login(page);
  const name = `E2E Category ${Date.now()}`;
  await page.goto("/admin/categories");
  await page.getByLabel("Name").fill(name);
  await page.getByRole("button", { name: "Add category" }).click();
  await expect(page.getByText("Category created.")).toBeVisible();
  const row = page.getByRole("listitem").filter({ hasText: name });
  await expect(row).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await row.getByRole("button", { name: `Delete ${name}` }).click();
  await expect(page.getByRole("listitem").filter({ hasText: name })).toHaveCount(0);

  const tag = `e2e${Date.now()}`;
  await page.goto("/admin/tags");
  await page.getByLabel("Name").fill(tag);
  await page.getByRole("button", { name: "Add tag" }).click();
  await expect(page.getByText(`#${tag}`)).toBeVisible();
  page.once("dialog", (d) => d.accept());
  await page.getByRole("button", { name: `Delete ${tag}` }).click();
  await expect(page.getByText(`#${tag}`)).toHaveCount(0);
});

test("media library: upload image, reject disguised file, delete", async ({ page }) => {
  await login(page);
  await page.goto("/admin/media");
  await page.getByLabel("Image file").setInputFiles({ name: "e2e-pixel.png", mimeType: "image/png", buffer: PNG });
  await page.getByLabel("Alt text").fill("e2e pixel");
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("Uploaded e2e-pixel.png.")).toBeVisible();
  const card = page.getByRole("listitem").filter({ hasText: "e2e-pixel.png" }).first();
  await expect(card).toBeVisible();
  const src = await card.locator("img").getAttribute("src");
  const img = await page.request.get(src!);
  expect(img.status()).toBe(200);
  expect(img.headers()["content-type"]).toBe("image/png");

  // A script disguised as an image is rejected by content sniffing.
  await page.getByLabel("Image file").setInputFiles({
    name: "shell.png",
    mimeType: "image/png",
    buffer: Buffer.from("<?php system($_GET['c']); ?>"),
  });
  await page.getByRole("button", { name: "Upload" }).click();
  await expect(page.getByText("Only PNG, JPEG, WebP, GIF and AVIF images are allowed.")).toBeVisible();

  page.once("dialog", (d) => d.accept());
  await card.getByRole("button", { name: "Delete e2e-pixel.png" }).click();
  await expect(page.getByRole("listitem").filter({ hasText: "e2e-pixel.png" })).toHaveCount(0);
});

test("settings update the public About page", async ({ page }) => {
  await login(page);
  await page.goto("/admin/settings");
  const marker = `About text ${Date.now()}`;
  const about = page.getByLabel("About page (Markdown)");
  const original = await about.inputValue();
  await about.fill(`## Hello\n\n${marker}`);
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
  await page.goto("/about");
  await expect(page.getByText(marker)).toBeVisible();
  await page.goto("/admin/settings");
  await page.getByLabel("About page (Markdown)").fill(original);
  await page.getByRole("button", { name: "Save settings" }).click();
  await expect(page.getByText("Settings saved.")).toBeVisible();
});

test("logout ends the session", async ({ page }) => {
  await login(page);
  await page.getByRole("button", { name: "Logout" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/login/);
});

test("replayed server action without a session cannot create content", async ({ page, playwright }) => {
  await login(page);
  // Capture the real savePost action ID from a legitimate admin request.
  let actionId: string | undefined;
  page.on("request", (r) => {
    const id = r.headers()["next-action"];
    if (id && r.method() === "POST") actionId ??= id;
  });
  const stamp = Date.now();
  await page.goto("/admin/posts/new");
  await page.getByLabel("Title", { exact: true }).fill(`Capture ${stamp}`);
  await page.getByRole("button", { name: "Save draft" }).click();
  await expect(page).toHaveURL(/saved=1/);
  expect(actionId).toBeTruthy();
  const captureEdit = page.url();

  // Replay it from a cookie-less client against several routes.
  const anon = await playwright.request.newContext({ baseURL: "http://localhost:3100" });
  const attackSlug = `attack-${stamp}`;
  for (const path of ["/", "/login", "/admin/posts/new"]) {
    await anon.post(path, {
      headers: { "Next-Action": actionId!, Accept: "text/x-component" },
      multipart: {
        "1_title": "Injected",
        "1_slug": attackSlug,
        "1_content": "pwned",
        "1_post_type": "article",
        "1_intent": "published",
        "0": '["$K1"]',
      },
      maxRedirects: 0,
    });
  }
  await anon.dispose();

  // The injected post must not exist (checked as admin) nor be public.
  await page.goto(`/admin/posts?q=${attackSlug}`);
  await expect(page.getByText("Injected")).toHaveCount(0);
  expect((await page.request.get(`/articles/${attackSlug}`)).status()).toBe(404);

  // Clean up the captured draft.
  await page.goto(captureEdit.replace("?saved=1", ""));
  await page.getByRole("button", { name: "Delete post" }).click();
  await page.getByRole("dialog").getByLabel(/Type DELETE/).fill("DELETE");
  await page.getByRole("dialog").getByRole("button", { name: "Delete permanently" }).click();
  await expect(page).toHaveURL(/deleted=1/);
});
