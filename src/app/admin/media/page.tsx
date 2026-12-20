import { Trash2 } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { CopyButton } from "@/components/admin/copy-button";
import { MediaUploader } from "@/components/admin/media-uploader";
import { Badge } from "@/components/ui/badge";
import { deleteMedia } from "@/lib/actions/media";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { MEDIA_BUCKET } from "@/lib/constants";
import { formatBytes, formatDate } from "@/lib/utils";

export const metadata = { title: "Media Library" };

export default async function MediaPage() {
  const { supabase } = await requireAdminPage();
  const [{ data: media }, { data: posts }] = await Promise.all([
    supabase.from("media").select("*").order("created_at", { ascending: false }).limit(500),
    supabase.from("posts").select("content, cover_image"),
  ]);

  // Determine which files are referenced by any post (content or cover).
  const haystack = (posts ?? []).map((p) => `${p.cover_image ?? ""}\n${p.content}`).join("\n");

  return (
    <>
      <AdminPageHeader title="Media Library" description="Images stored in Supabase Storage. Unused files can be safely deleted." />
      <div className="grid gap-8 xl:grid-cols-[1fr_340px]">
        <div>
          {media?.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {media.map((m) => {
                const url = supabase.storage.from(MEDIA_BUCKET).getPublicUrl(m.file_path).data.publicUrl;
                const inUse = haystack.includes(m.file_path);
                return (
                  <li key={m.id} className="overflow-hidden rounded-xl border border-border bg-surface">
                    {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                    <img src={url} alt={m.alt_text ?? ""} loading="lazy" className="aspect-video w-full bg-surface-2 object-cover" />
                    <div className="space-y-2 p-3">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-medium text-fg" title={m.file_name}>
                          {m.file_name}
                        </p>
                        {inUse ? <Badge tone="accent">In use</Badge> : <Badge tone="muted">Unused</Badge>}
                      </div>
                      <p className="text-xs text-subtle">
                        {formatBytes(m.file_size)} · {m.file_type.replace("image/", "").toUpperCase()} · {formatDate(m.created_at)}
                      </p>
                      <div className="flex flex-wrap gap-1">
                        <CopyButton text={url} label="URL" />
                        <CopyButton text={`![${m.alt_text ?? m.file_name}](${url})`} label="Markdown" />
                        <form action={deleteMedia} className="ml-auto">
                          <input type="hidden" name="id" value={m.id} />
                          <ConfirmButton
                            size="sm"
                            variant="danger"
                            aria-label={`Delete ${m.file_name}`}
                            message={
                              inUse
                                ? `"${m.file_name}" is used by at least one post. Deleting it will break those images. Delete anyway?`
                                : `Delete "${m.file_name}"?`
                            }
                          >
                            <Trash2 size={14} aria-hidden />
                          </ConfirmButton>
                        </form>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="rounded-xl border border-dashed border-border px-6 py-16 text-center text-muted">No media uploaded yet.</p>
          )}
        </div>
        <section className="h-fit rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 font-semibold text-fg">Upload image</h2>
          <MediaUploader />
        </section>
      </div>
    </>
  );
}
