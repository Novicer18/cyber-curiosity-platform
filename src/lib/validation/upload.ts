import { ALLOWED_IMAGE_TYPES, MAX_UPLOAD_BYTES, type AllowedImageType } from "@/lib/constants";

const EXTENSIONS: Record<AllowedImageType, string> = {
  "image/png": "png",
  "image/jpeg": "jpg",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/avif": "avif",
};

/**
 * Detect the real image type from magic bytes. The client-supplied MIME type
 * and file extension are never trusted.
 */
export function sniffImageType(bytes: Uint8Array): AllowedImageType | null {
  const b = bytes;
  const ascii = (start: number, end: number) => String.fromCharCode(...b.slice(start, end));
  if (b.length >= 8 && b[0] === 0x89 && ascii(1, 4) === "PNG" && b[4] === 0x0d && b[5] === 0x0a) return "image/png";
  if (b.length >= 3 && b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return "image/jpeg";
  if (b.length >= 6 && (ascii(0, 6) === "GIF87a" || ascii(0, 6) === "GIF89a")) return "image/gif";
  if (b.length >= 12 && ascii(0, 4) === "RIFF" && ascii(8, 12) === "WEBP") return "image/webp";
  if (b.length >= 12 && ascii(4, 8) === "ftyp" && ["avif", "avis"].includes(ascii(8, 12))) return "image/avif";
  return null;
}

export type UploadValidation =
  | { ok: true; type: AllowedImageType; extension: string; safeName: string }
  | { ok: false; error: string };

export function validateImageUpload(file: { name: string; size: number }, head: Uint8Array): UploadValidation {
  if (file.size <= 0) return { ok: false, error: "File is empty." };
  if (file.size > MAX_UPLOAD_BYTES) {
    return { ok: false, error: `File exceeds the ${MAX_UPLOAD_BYTES / 1024 / 1024} MB limit.` };
  }
  const type = sniffImageType(head);
  if (!type || !(ALLOWED_IMAGE_TYPES as readonly string[]).includes(type)) {
    return { ok: false, error: "Only PNG, JPEG, WebP, GIF and AVIF images are allowed." };
  }
  const base = file.name.replace(/\.[^.]*$/, "");
  const safeName =
    base
      .normalize("NFKD")
      .replace(/[^\w.-]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 80) || "image";
  return { ok: true, type, extension: EXTENSIONS[type], safeName: `${safeName}.${EXTENSIONS[type]}` };
}
