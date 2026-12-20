import { expect, test, type Page } from "@playwright/test";

async function noHorizontalOverflow(page: Page) {
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
  expect(overflow).toBeLessThanOrEqual(1);
}

test("mobile navigation menu works", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("navigation", { name: "Main" })).toBeHidden();
  await page.getByRole("button", { name: "Open menu" }).click();
  const nav = page.getByRole("navigation", { name: "Mobile" });
  await expect(nav).toBeVisible();
  await nav.getByRole("link", { name: "CTF Writeups" }).click();
  await expect(page).toHaveURL(/\/ctf-writeups$/);
  await expect(nav).toBeHidden();
});

test("pages fit the mobile viewport and code blocks scroll horizontally", async ({ page }) => {
  for (const path of ["/", "/articles", "/ctf-writeups", "/notes/demo-understanding-linux-file-permissions", "/search?q=nmap", "/login"]) {
    await page.goto(path);
    await noHorizontalOverflow(page);
  }
  await page.goto("/tutorials/demo-introduction-to-nmap-network-scanning");
  const overflowX = await page.locator(".code-block pre").first().evaluate((el) => getComputedStyle(el).overflowX);
  expect(overflowX).toBe("auto");
  await noHorizontalOverflow(page);
});

test("admin sidebar becomes a drawer on mobile", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(process.env.E2E_ADMIN_EMAIL!);
  await page.getByLabel("Password").fill(process.env.E2E_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await noHorizontalOverflow(page);
  await page.getByRole("button", { name: "Open admin menu" }).click();
  await page.locator("#admin-drawer").getByRole("link", { name: "New Post", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/posts\/new/);
  await expect(page.getByLabel("Title", { exact: true })).toBeVisible();
  await noHorizontalOverflow(page);
});
