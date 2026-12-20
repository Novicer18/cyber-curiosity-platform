"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { slugify } from "@/lib/utils";
import { categorySchema, tagSchema } from "@/lib/validation/taxonomy";
import { fieldErrorsFrom, type ActionState } from "./types";

function revalidateAll() {
  revalidatePath("/", "layout");
}

async function adminOrError(): Promise<
  { admin: Awaited<ReturnType<typeof requireAdmin>>; error?: undefined } | { admin?: undefined; error: string }
> {
  try {
    return { admin: await requireAdmin() };
  } catch {
    return { error: "Not authorized." };
  }
}

export async function saveCategory(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await adminOrError();
  if (!auth.admin) return { error: auth.error };
  const parsed = categorySchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug") ?? "",
    description: formData.get("description") ?? "",
  });
  if (!parsed.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };

  const { id, name, description } = parsed.data;
  const slug = parsed.data.slug || slugify(name, 80);
  if (!slug) return { error: "Could not derive a slug from that name.", fieldErrors: { slug: "Enter a slug" } };

  const { supabase } = auth.admin;
  const { error } = id
    ? await supabase.from("categories").update({ name, slug, description }).eq("id", id)
    : await supabase.from("categories").insert({ name, slug, description });
  if (error) return { error: error.code === "23505" ? "A category with that name or slug already exists." : "Could not save the category." };

  revalidateAll();
  return { ok: true, message: id ? "Category updated." : "Category created." };
}

export async function saveTag(_prev: ActionState, formData: FormData): Promise<ActionState> {
  const auth = await adminOrError();
  if (!auth.admin) return { error: auth.error };
  const parsed = tagSchema.safeParse({
    id: formData.get("id") || undefined,
    name: formData.get("name"),
    slug: formData.get("slug") ?? "",
  });
  if (!parsed.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  const { id, name } = parsed.data;
  const slug = parsed.data.slug || slugify(name, 60);
  if (!slug) return { error: "Could not derive a slug from that name." };

  const { supabase } = auth.admin;
  const { error } = id
    ? await supabase.from("tags").update({ name, slug }).eq("id", id)
    : await supabase.from("tags").insert({ name, slug });
  if (error) return { error: error.code === "23505" ? "A tag with that name or slug already exists." : "Could not save the tag." };

  revalidateAll();
  return { ok: true, message: id ? "Tag updated." : "Tag created." };
}

const idSchema = z.uuid();

export async function deleteCategory(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formData.get("id"));
  const { error } = await supabase.from("categories").delete().eq("id", id);
  if (error) throw new Error("Could not delete category");
  revalidateAll();
}

export async function deleteTag(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = idSchema.parse(formData.get("id"));
  const { error } = await supabase.from("tags").delete().eq("id", id);
  if (error) throw new Error("Could not delete tag");
  revalidateAll();
}
