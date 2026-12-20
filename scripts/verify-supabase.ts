/**
 * Verifies connectivity, schema and Row Level Security of the configured
 * (hosted) Supabase project using ONLY the publishable key.
 *
 *   npm run verify:supabase            # anonymous checks
 *   npm run verify:supabase -- --admin # also signs in as the admin (password prompted)
 */
import { config } from "dotenv";
import { createClient } from "@supabase/supabase-js";
import { ask, askHidden } from "./prompt";

config({ path: ".env.local", quiet: true });
config({ quiet: true });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY ?? process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

let failures = 0;
let warnings = 0;
const pass = (m: string) => console.log(`  \x1b[32m✔\x1b[0m ${m}`);
const fail = (m: string) => (failures++, console.log(`  \x1b[31m✘ ${m}\x1b[0m`));
const warn = (m: string) => (warnings++, console.log(`  \x1b[33m! ${m}\x1b[0m`));

async function main() {
  if (!url || !key) {
    console.error("Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY in .env.local");
    process.exit(1);
  }
  console.log(`Supabase project: ${new URL(url).host}\n`);
  const anon = createClient(url, key, { auth: { persistSession: false } });

  console.log("Connectivity & auth settings");
  const settingsRes = await fetch(`${url}/auth/v1/settings`, { headers: { apikey: key } });
  if (!settingsRes.ok) {
    fail(`Auth API unreachable (HTTP ${settingsRes.status}) — check URL and key`);
    return;
  }
  pass("Connected to Supabase Auth API");
  const settings = (await settingsRes.json()) as { disable_signup?: boolean };
  if (settings.disable_signup) pass("Public sign-up is disabled");
  else warn("Public sign-up is ENABLED — disable it: Dashboard → Authentication → Sign In / Providers → 'Allow new users to sign up'");

  console.log("\nSchema");
  const tables = ["profiles", "categories", "tags", "posts", "post_tags", "media", "site_settings", "category_stats"] as const;
  let schemaOk = true;
  for (const t of tables) {
    const { error } = await anon.from(t).select("*", { head: true, count: "exact" }).limit(1);
    if (error && (error.code === "PGRST205" || error.code === "42P01")) {
      fail(`Table/view "${t}" not found — migrations not applied`);
      schemaOk = false;
    } else if (error) fail(`"${t}": ${error.message}`);
    else pass(`"${t}" exists`);
  }
  if (!schemaOk) {
    console.log("\nApply the migrations first (see README → 'Apply migrations to your hosted project').");
    return;
  }

  console.log("\nRow Level Security — anonymous visitor");
  const { data: visible, error: visErr } = await anon.from("posts").select("id, status, published_at").limit(1000);
  if (visErr) fail(`Reading posts failed: ${visErr.message}`);
  else if (visible.some((p) => p.status !== "published")) fail("Anonymous users can see non-published posts!");
  else pass(`Anonymous users see only published posts (${visible.length} visible)`);

  const slug = `rls-probe-${Date.now()}`;
  const ins = await anon.from("posts").insert({ title: "RLS probe", slug, content: "x" }).select("id");
  if (ins.error) pass(`Anonymous INSERT on posts rejected (${ins.error.code})`);
  else {
    fail("Anonymous INSERT on posts SUCCEEDED — RLS is broken");
    if (ins.data?.[0]) await anon.from("posts").delete().eq("id", ins.data[0].id);
  }

  for (const t of ["posts", "categories", "tags", "site_settings"] as const) {
    const upd = await anon.from(t).update({ updated_at: new Date().toISOString() } as never).not("id", "is", null).select("id");
    if (upd.error || !upd.data?.length) pass(`Anonymous UPDATE on ${t} blocked`);
    else fail(`Anonymous UPDATE on ${t} modified ${upd.data.length} row(s)!`);
    const del = await anon.from(t).delete().not("id", "is", null).select("id");
    if (del.error || !del.data?.length) pass(`Anonymous DELETE on ${t} blocked`);
    else fail(`Anonymous DELETE on ${t} removed ${del.data.length} row(s)!`);
  }

  for (const t of ["media", "profiles"] as const) {
    const { data, error } = await anon.from(t).select("*").limit(5);
    if (error || !data?.length) pass(`Anonymous users cannot read ${t}`);
    else fail(`Anonymous users can read ${t}!`);
  }

  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
  const up = await anon.storage.from("media").upload(`rls-probe/${Date.now()}.png`, png, { contentType: "image/png" });
  if (up.error) pass("Anonymous storage upload rejected");
  else fail("Anonymous storage upload SUCCEEDED — storage policies are broken");

  const { data: bucket } = await anon.storage.from("media").list("", { limit: 1 });
  if (!bucket?.length) pass("Anonymous users cannot list the media bucket");
  else warn("Anonymous users can list the media bucket");

  if (!process.argv.includes("--admin")) {
    console.log("\nTip: run with --admin to verify authenticated admin access too.");
    return;
  }

  console.log("\nAdministrator access");
  const email = process.env.VERIFY_ADMIN_EMAIL ?? (await ask("Admin email: "));
  const password = process.env.VERIFY_ADMIN_PASSWORD ?? (await askHidden("Admin password: "));
  const admin = createClient(url, key, { auth: { persistSession: false } });
  const { error: loginErr } = await admin.auth.signInWithPassword({ email, password });
  if (loginErr) return fail(`Admin sign-in failed: ${loginErr.message}`);
  pass("Signed in");
  const { data: isAdmin } = await admin.rpc("is_admin");
  if (isAdmin) pass("is_admin() = true");
  else return fail("This account is not the administrator (profiles.role must be 'admin')");

  const draftSlug = `rls-verify-draft-${Date.now()}`;
  const created = await admin.from("posts").insert({ title: "RLS verification draft", slug: draftSlug, content: "temporary" }).select("id").single();
  if (created.error) return fail(`Admin could not create a draft: ${created.error.message}`);
  pass("Admin can create a draft");
  const seen = await anon.from("posts").select("id").eq("slug", draftSlug);
  if (!seen.data?.length) pass("Draft is invisible to anonymous visitors");
  else fail("Draft is visible to anonymous visitors!");
  const pub = await admin.from("posts").update({ status: "published" }).eq("id", created.data.id).select("id");
  const seenPub = await anon.from("posts").select("id").eq("slug", draftSlug);
  if (!pub.error && seenPub.data?.length) pass("Published post becomes visible to visitors");
  else fail("Publishing did not make the post visible");
  const removed = await admin.from("posts").delete().eq("id", created.data.id).select("id");
  if (!removed.error && removed.data?.length) pass("Admin can delete posts (temporary post removed)");
  else fail(`Could not delete the temporary post ${draftSlug} — remove it manually`);
  await admin.auth.signOut();
}

main()
  .catch((e) => fail(String(e)))
  .finally(() => {
    console.log(`\n${failures ? `\x1b[31m${failures} check(s) failed\x1b[0m` : "\x1b[32mAll checks passed\x1b[0m"}${warnings ? `, ${warnings} warning(s)` : ""}`);
    process.exit(failures ? 1 : 0);
  });
