"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth/require-admin";
import { passwordSchema, settingsSchema } from "@/lib/validation/taxonomy";
import { fieldErrorsFrom, type ActionState } from "./types";

export async function saveSettings(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return { error: "Not authorized." };
  }
  const get = (k: string) => (formData.get(k) as string | null) ?? "";
  const parsed = settingsSchema.safeParse({
    author_name: get("author_name"),
    hero_intro: get("hero_intro"),
    about_content: get("about_content"),
    github_url: get("github_url"),
    linkedin_url: get("linkedin_url"),
    twitter_url: get("twitter_url"),
    hackthebox_url: get("hackthebox_url"),
    tryhackme_url: get("tryhackme_url"),
    website_url: get("website_url"),
    contact_email: get("contact_email"),
  });
  if (!parsed.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };

  const { error } = await admin.supabase.from("site_settings").update(parsed.data).eq("id", 1);
  if (error) return { error: "Could not save settings." };
  await admin.supabase
    .from("profiles")
    .update({ display_name: parsed.data.author_name })
    .eq("id", admin.user.id);

  revalidatePath("/", "layout");
  return { ok: true, message: "Settings saved." };
}

export async function changePassword(_prev: ActionState, formData: FormData): Promise<ActionState> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return { error: "Not authorized." };
  }
  const parsed = passwordSchema.safeParse({ password: formData.get("password"), confirm: formData.get("confirm") });
  if (!parsed.success) return { error: "Please fix the highlighted fields.", fieldErrors: fieldErrorsFrom(parsed.error.issues) };
  const { error } = await admin.supabase.auth.updateUser({ password: parsed.data.password });
  if (error) return { error: "Could not change the password." };
  return { ok: true, message: "Password updated." };
}
