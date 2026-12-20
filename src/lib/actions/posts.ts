"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { requireAdmin, AuthorizationError } from "@/lib/auth/require-admin";
import { POST_STATUSES } from "@/lib/constants";
import { readingTime, slugify } from "@/lib/utils";
import { parsePostForm } from "@/lib/validation/post";
import { fieldErrorsFrom, type ActionState } from "./types";

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

function revalidatePublic() {
  // Content appears on many pages (home, listings, related posts, sitemap).
  revalidatePath("/", "layout");
}

async function syncTags(supabase: AdminClient, postId: string, names: string[]) {
  const wanted = new Map<string, string>();
  for (const name of names) {
    const slug = slugify(name, 60);
    if (slug && !wanted.has(slug)) wanted.set(slug, name.trim());
  }
  const slugs = [...wanted.keys()];

  let tagIds: string[] = [];
  if (slugs.length) {
    const { data: existing } = await supabase.from("tags").select("id, slug").in("slug", slugs);
    const have = new Set((existing ?? []).map((t) => t.slug));
    const missing = slugs.filter((s) => !have.has(s)).map((slug) => ({ slug, name: wanted.get(slug)! }));
    if (missing.length) {
      const { error } = await supabase.from("tags").insert(missing);
      if (error && error.code !== "23505") throw new Error(error.message);
    }
    const { data: all } = await supabase.from("tags").select("id").in("slug", slugs);
    tagIds = (all ?? []).map((t) => t.id);
  }

  const { error: delError } = await supabase.from("post_tags").delete().eq("post_id", postId);
  if (delError) throw new Error(delError.message);
  if (tagIds.length) {
    const { error } = await supabase.from("post_tags").insert(tagIds.map((tag_id) => ({ post_id: postId, tag_id })));
    if (error) throw new Error(error.message);
  }
}

export async function savePost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch (e) {
    if (e instanceof AuthorizationError) return { error: "Your session has expired. Please log in again." };
    throw e;
  }
  const { supabase, user } = admin;

  const parsed = parsePostForm(formData);
  if (!parsed.success) {
    return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  }
  const input = parsed.data;
  const isCtf = input.post_type === "ctf_writeup";

  const row = {
    title: input.title,
    slug: input.slug,
    excerpt: input.excerpt,
    content: input.content,
    content_format: input.content_format,
    post_type: input.post_type,
    category_id: input.category_id,
    cover_image: input.cover_image,
    status: input.status,
    featured: input.featured,
    seo_title: input.seo_title,
    seo_description: input.seo_description,
    reading_time: readingTime(input.content),
    ctf_platform: isCtf ? (input.ctf_platform as never) : null,
    ctf_category: isCtf ? (input.ctf_category as never) : null,
    ctf_difficulty: isCtf ? (input.ctf_difficulty as never) : null,
  };

  const result = input.id
    ? await supabase.from("posts").update(row).eq("id", input.id).select("id").maybeSingle()
    : await supabase.from("posts").insert({ ...row, author_id: user.id }).select("id").single();

  if (result.error) {
    if (result.error.code === "23505") return { error: "That slug is already in use.", fieldErrors: { slug: "Slug already in use" } };
    console.error("savePost failed", result.error.code);
    return { error: "Could not save the post. Please try again." };
  }
  if (!result.data) return { error: "Post not found." };

  try {
    await syncTags(supabase, result.data.id, input.tags);
  } catch {
    return { error: "Post saved, but tags could not be updated." };
  }

  revalidatePublic();
  revalidatePath("/admin", "layout");

  if (!input.id) redirect(`/admin/posts/${result.data.id}/edit?saved=1`);
  const verb = input.status === "published" ? "Published" : input.status === "archived" ? "Archived" : "Draft saved";
  return { ok: true, message: `${verb} successfully.` };
}

const statusSchema = z.object({ id: z.uuid(), status: z.enum(POST_STATUSES) });

export async function setPostStatus(formData: FormData) {
  const { supabase } = await requireAdmin();
  const parsed = statusSchema.safeParse({ id: formData.get("id"), status: formData.get("status") });
  if (!parsed.success) throw new Error("Invalid request");
  const { error } = await supabase.from("posts").update({ status: parsed.data.status }).eq("id", parsed.data.id);
  if (error) throw new Error("Could not update status");
  revalidatePublic();
  revalidatePath("/admin", "layout");
}

const deleteSchema = z.object({ id: z.uuid(), confirm: z.literal("DELETE") });

export async function deletePost(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return { error: "Not authorized." };
  }
  const parsed = deleteSchema.safeParse({ id: formData.get("id"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: 'Type "DELETE" to confirm.' };

  const { error, count } = await admin.supabase.from("posts").delete({ count: "exact" }).eq("id", parsed.data.id);
  if (error || !count) return { error: "Could not delete the post." };

  revalidatePublic();
  revalidatePath("/admin", "layout");
  redirect("/admin/posts?deleted=1");
}
