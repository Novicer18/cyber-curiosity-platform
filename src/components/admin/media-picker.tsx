"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { ImagePlus, Loader2, Upload, X } from "lucide-react";
import { uploadMedia } from "@/lib/actions/media";
import { Button } from "@/components/ui/button";
import { ALLOWED_IMAGE_TYPES } from "@/lib/constants";

export type MediaItem = { id: string; url: string; file_name: string; alt_text: string | null };

/** Modal for choosing an image from the library or uploading a new one. */
export function MediaPicker({
  open,
  onClose,
  onSelect,
  initialItems,
  title = "Choose an image",
}: {
  open: boolean;
  onClose: () => void;
  onSelect: (item: MediaItem) => void;
  initialItems: MediaItem[];
  title?: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [items, setItems] = useState(initialItems);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) d.close();
  }, [open]);

  function upload(file: File) {
    setError(null);
    const fd = new FormData();
    fd.set("file", file);
    startTransition(async () => {
      const res = await uploadMedia(fd);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      const item = { id: res.id, url: res.url, file_name: res.fileName, alt_text: null };
      setItems((prev) => [item, ...prev]);
      onSelect(item);
    });
  }

  return (
    <dialog
      ref={dialogRef}
      onClose={onClose}
      className="m-auto w-[min(56rem,calc(100vw-2rem))] rounded-2xl border border-border bg-surface p-0 text-fg backdrop:bg-black/70"
    >
      <div className="flex items-center justify-between border-b border-border px-5 py-4">
        <h2 className="font-semibold">{title}</h2>
        <button type="button" onClick={onClose} className="text-muted hover:text-fg" aria-label="Close">
          <X size={18} aria-hidden />
        </button>
      </div>
      <div className="max-h-[70vh] overflow-y-auto p-5">
        <label className="mb-5 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-border-strong bg-surface-2/50 px-4 py-6 text-sm text-muted transition-colors hover:border-accent/50 hover:text-fg">
          {pending ? <Loader2 className="animate-spin" size={22} aria-hidden /> : <Upload size={22} aria-hidden />}
          <span>{pending ? "Uploading…" : "Upload a new image (PNG, JPEG, WebP, GIF, AVIF — max 4 MB)"}</span>
          <input
            type="file"
            accept={ALLOWED_IMAGE_TYPES.join(",")}
            className="sr-only"
            disabled={pending}
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) upload(f);
              e.target.value = "";
            }}
          />
        </label>
        {error && (
          <p role="alert" className="mb-4 text-sm text-danger">
            {error}
          </p>
        )}
        {items.length ? (
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
            {items.map((item) => (
              <li key={item.id}>
                <button
                  type="button"
                  onClick={() => onSelect(item)}
                  className="group block w-full overflow-hidden rounded-lg border border-border text-left transition-colors hover:border-accent"
                >
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin thumbnail */}
                  <img src={item.url} alt={item.alt_text ?? ""} loading="lazy" className="aspect-video w-full bg-surface-2 object-cover" />
                  <span className="block truncate px-2 py-1.5 text-xs text-muted group-hover:text-fg">{item.file_name}</span>
                </button>
              </li>
            ))}
          </ul>
        ) : (
          <p className="flex items-center gap-2 text-sm text-muted">
            <ImagePlus size={16} aria-hidden /> No images yet — upload one above.
          </p>
        )}
      </div>
      <div className="flex justify-end border-t border-border px-5 py-3">
        <Button variant="secondary" onClick={onClose}>
          Cancel
        </Button>
      </div>
    </dialog>
  );
}
