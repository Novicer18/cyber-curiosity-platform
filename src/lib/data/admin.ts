import "server-only";
import type { requireAdmin } from "@/lib/auth/require-admin";
import { MEDIA_BUCKET } from "@/lib/constants";
import type { MediaItem } from "@/components/admin/media-picker";

type AdminClient = Awaited<ReturnType<typeof requireAdmin>>["supabase"];

export async function getEditorData(supabase: AdminClient) {
  const [categories, tags, media] = await Promise.all([
    supabase.from("categories").select("id, name").order("name"),
    supabase.from("tags").select("name").order("name"),
    supabase.from("media").select("id, file_name, file_path, alt_text").order("created_at", { ascending: false }).limit(200),
  ]);
  const mediaItems: MediaItem[] = (media.data ?? []).map((m) => ({
    id: m.id,
    file_name: m.file_name,
    alt_text: m.alt_text,
    url: supabase.storage.from(MEDIA_BUCKET).getPublicUrl(m.file_path).data.publicUrl,
  }));
  return {
    categories: categories.data ?? [],
    tagSuggestions: (tags.data ?? []).map((t) => t.name),
    media: mediaItems,
  };
}
