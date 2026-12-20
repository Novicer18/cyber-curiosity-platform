"use client";

import { useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Upload } from "lucide-react";
import { uploadMedia } from "@/lib/actions/media";
import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES } from "@/lib/constants";
import { Button } from "@/components/ui/button";
import { FormMessage, Input, Label } from "@/components/ui/form";

export function MediaUploader() {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [alt, setAlt] = useState("");
  const [msg, setMsg] = useState<{ type: "error" | "success"; text: string } | null>(null);
  const [pending, start] = useTransition();

  function submit() {
    const file = fileRef.current?.files?.[0];
    if (!file) return setMsg({ type: "error", text: "Choose a file first." });
    if (file.size > MAX_UPLOAD_BYTES) return setMsg({ type: "error", text: "File exceeds the 4 MB limit." });
    const fd = new FormData();
    fd.set("file", file);
    fd.set("alt", alt);
    setMsg(null);
    start(async () => {
      const res = await uploadMedia(fd);
      if (!res.ok) return setMsg({ type: "error", text: res.error });
      setMsg({ type: "success", text: `Uploaded ${res.fileName}.` });
      setAlt("");
      if (fileRef.current) fileRef.current.value = "";
      router.refresh();
    });
  }

  return (
    <div className="space-y-3">
      {msg && <FormMessage type={msg.type}>{msg.text}</FormMessage>}
      <div>
        <Label htmlFor="media-file">Image file</Label>
        <input
          id="media-file"
          ref={fileRef}
          type="file"
          accept={ALLOWED_IMAGE_TYPES.join(",")}
          className="block w-full text-sm text-muted file:mr-3 file:rounded-md file:border-0 file:bg-surface-3 file:px-3 file:py-2 file:text-fg"
        />
        <p className="mt-1 text-xs text-subtle">PNG, JPEG, WebP, GIF or AVIF · max 4 MB · SVG and executables are rejected.</p>
      </div>
      <div>
        <Label htmlFor="media-alt">Alt text</Label>
        <Input id="media-alt" value={alt} onChange={(e) => setAlt(e.target.value)} maxLength={300} placeholder="Describe the image" />
      </div>
      <Button onClick={submit} disabled={pending} className="w-full">
        {pending ? <Loader2 size={16} className="animate-spin" aria-hidden /> : <Upload size={16} aria-hidden />}
        {pending ? "Uploading…" : "Upload"}
      </Button>
    </div>
  );
}
