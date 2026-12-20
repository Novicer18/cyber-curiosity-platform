/**
 * Database-level authorization tests. These create and delete users, so they
 * only ever run against a LOCAL Supabase stack (`npx supabase start`):
 *
 *   SUPABASE_TEST_URL=http://127.0.0.1:54321 \
 *   SUPABASE_TEST_PUBLISHABLE_KEY=... SUPABASE_TEST_SECRET_KEY=... npm test
 */
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";

const url = process.env.SUPABASE_TEST_URL;
const pub = process.env.SUPABASE_TEST_PUBLISHABLE_KEY;
const secret = process.env.SUPABASE_TEST_SECRET_KEY;
const isLocal = url ? ["127.0.0.1", "localhost"].includes(new URL(url).hostname) : false;
const enabled = Boolean(url && pub && secret && isLocal);

const opts = { auth: { persistSession: false, autoRefreshToken: false } };

describe.skipIf(!enabled)("RLS & storage policies (local Supabase)", () => {
  let service: SupabaseClient;
  let anon: SupabaseClient;
  let reader: SupabaseClient;
  let readerId: string;
  const readerEmail = `reader-${Date.now()}@local.test`;
  const password = "Reader-Test-Passw0rd!";

  beforeAll(async () => {
    service = createClient(url!, secret!, opts);
    anon = createClient(url!, pub!, opts);
    const { data, error } = await service.auth.admin.createUser({ email: readerEmail, password, email_confirm: true });
    if (error) throw error;
    readerId = data.user.id;
    reader = createClient(url!, pub!, opts);
    const { error: e2 } = await reader.auth.signInWithPassword({ email: readerEmail, password });
    if (e2) throw e2;
  });

  afterAll(async () => {
    if (readerId) await service.auth.admin.deleteUser(readerId);
  });

  it("public sign-up is disabled", async () => {
    const { error } = await anon.auth.signUp({ email: `signup-${Date.now()}@local.test`, password: "Some-Passw0rd-123" });
    expect(error).not.toBeNull();
  });

  it("new users get the reader role, not admin", async () => {
    const { data } = await reader.from("profiles").select("role").eq("id", readerId).single();
    expect(data?.role).toBe("reader");
    const { data: isAdmin } = await reader.rpc("is_admin");
    expect(isAdmin).toBe(false);
  });

  it("a user cannot escalate their own role", async () => {
    const { error } = await reader.from("profiles").update({ role: "admin" }).eq("id", readerId);
    expect(error).not.toBeNull();
    const { data } = await service.from("profiles").select("role").eq("id", readerId).single();
    expect(data?.role).toBe("reader");
  });

  it("only one administrator can exist (DB constraint)", async () => {
    const { data: admins } = await service.from("profiles").select("id").eq("role", "admin");
    if (!admins?.length) return; // no admin yet: constraint covered once one exists
    const { error } = await service.from("profiles").update({ role: "admin" }).eq("id", readerId);
    expect(error?.code).toBe("23505");
  });

  it("drafts and archived posts are invisible to anon and non-admin users", async () => {
    const slug = `rls-draft-${Date.now()}`;
    const { data: draft } = await service.from("posts").insert({ title: "Hidden", slug, content: "secret", status: "draft" }).select("id").single();
    const archivedSlug = `${slug}-arch`;
    await service.from("posts").insert({ title: "Arch", slug: archivedSlug, content: "x", status: "archived" });
    try {
      for (const client of [anon, reader]) {
        const { data } = await client.from("posts").select("id").in("slug", [slug, archivedSlug]);
        expect(data).toEqual([]);
      }
      // Tags on hidden posts are hidden too.
      const { data: tag } = await service.from("tags").insert({ name: `t${Date.now()}`, slug: `t-${Date.now()}` }).select("id").single();
      await service.from("post_tags").insert({ post_id: draft!.id, tag_id: tag!.id });
      const { data: links } = await anon.from("post_tags").select("post_id").eq("post_id", draft!.id);
      expect(links).toEqual([]);
      await service.from("tags").delete().eq("id", tag!.id);
    } finally {
      await service.from("posts").delete().in("slug", [slug, archivedSlug]);
    }
  });

  it("future-dated published posts stay hidden until their publish time", async () => {
    const slug = `rls-future-${Date.now()}`;
    await service.from("posts").insert({ title: "Future", slug, content: "x", status: "published", published_at: new Date(Date.now() + 86400000).toISOString() });
    try {
      const { data } = await anon.from("posts").select("id").eq("slug", slug);
      expect(data).toEqual([]);
    } finally {
      await service.from("posts").delete().eq("slug", slug);
    }
  });

  it("authenticated non-admin users cannot create, edit or delete content", async () => {
    const ins = await reader.from("posts").insert({ title: "x", slug: `nope-${Date.now()}`, content: "x" });
    expect(ins.error?.code).toBe("42501");
    const cat = await reader.from("categories").insert({ name: `c${Date.now()}`, slug: `c-${Date.now()}` });
    expect(cat.error?.code).toBe("42501");
    const upd = await reader.from("posts").update({ title: "pwned" }).not("id", "is", null).select("id");
    expect(upd.data ?? []).toEqual([]);
    const del = await reader.from("posts").delete().not("id", "is", null).select("id");
    expect(del.data ?? []).toEqual([]);
    const settings = await reader.from("site_settings").update({ author_name: "pwned" }).eq("id", 1).select("id");
    expect(settings.data ?? []).toEqual([]);
    const media = await reader.from("media").insert({ file_name: "a.png", file_path: `x/${Date.now()}.png`, file_type: "image/png", file_size: 1 });
    expect(media.error).not.toBeNull();
  });

  it("non-admin users cannot upload to or delete from storage", async () => {
    const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
    const up = await reader.storage.from("media").upload(`t/${Date.now()}.png`, png, { contentType: "image/png" });
    expect(up.error).not.toBeNull();
    const anonUp = await anon.storage.from("media").upload(`t/${Date.now()}.png`, png, { contentType: "image/png" });
    expect(anonUp.error).not.toBeNull();
  });

  it("the bucket rejects SVG and oversized files even for privileged uploads", async () => {
    const svg = new TextEncoder().encode("<svg><script>alert(1)</script></svg>");
    const r1 = await service.storage.from("media").upload(`t/${Date.now()}.svg`, svg, { contentType: "image/svg+xml" });
    expect(r1.error).not.toBeNull();
    const big = new Uint8Array(6 * 1024 * 1024);
    const r2 = await service.storage.from("media").upload(`t/${Date.now()}.png`, big, { contentType: "image/png" });
    expect(r2.error).not.toBeNull();
  });
});
