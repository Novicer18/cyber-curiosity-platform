"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { requireAdmin } from "@/lib/auth/require-admin";
import { MEDIA_BUCKET } from "@/lib/constants";
import { validateImageUpload } from "@/lib/validation/upload";

export type UploadResult =
  | { ok: true; url: string; id: string; fileName: string }
  | { ok: false; error: string };

export async function uploadMedia(formData: FormData): Promise<UploadResult> {
  let admin;
  try {
    admin = await requireAdmin();
  } catch {
    return { ok: false, error: "Not authorized." };
  }
  const file = formData.get("file");
  if (!(file instanceof File)) return { ok: false, error: "No file received." };

  const bytes = new Uint8Array(await file.arrayBuffer());
  const check = validateImageUpload({ name: file.name, size: file.size }, bytes.subarray(0, 32));
  if (!check.ok) return { ok: false, error: check.error };

  const altRaw = formData.get("alt");
  const alt = typeof altRaw === "string" ? altRaw.trim().slice(0, 300) || null : null;

  const now = new Date();
  const path = `${now.getUTCFullYear()}/${String(now.getUTCMonth() + 1).padStart(2, "0")}/${crypto.randomUUID()}.${check.extension}`;

  const { supabase, user } = admin;
  const { error: uploadError } = await supabase.storage.from(MEDIA_BUCKET).upload(path, bytes, {
    contentType: check.type, // sniffed type, never the client's claim
    cacheControl: "31536000",
    upsert: false,
  });
  if (uploadError) return { ok: false, error: "Upload failed. Please try again." };

  const { data: row, error: dbError } = await supabase
    .from("media")
    .insert({ file_name: check.safeName, file_path: path, file_type: check.type, file_size: file.size, alt_text: alt, uploaded_by: user.id })
    .select("id")
    .single();
  if (dbError) {
    await supabase.storage.from(MEDIA_BUCKET).remove([path]);
    return { ok: false, error: "Could not record the upload." };
  }

  revalidatePath("/admin/media");
  const { data } = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(path);
  return { ok: true, url: data.publicUrl, id: row.id, fileName: check.safeName };
}

export async function deleteMedia(formData: FormData) {
  const { supabase } = await requireAdmin();
  const id = z.uuid().parse(formData.get("id"));
  const { data: media } = await supabase.from("media").select("file_path").eq("id", id).maybeSingle();
  if (!media) return;
  const { error: storageError } = await supabase.storage.from(MEDIA_BUCKET).remove([media.file_path]);
  if (storageError) throw new Error("Could not delete file");
  await supabase.from("media").delete().eq("id", id);
  revalidatePath("/admin/media");
}
