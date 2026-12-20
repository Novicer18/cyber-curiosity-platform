import Image from "next/image";
import { cn } from "@/lib/utils";

const storagePrefix = `${(process.env.NEXT_PUBLIC_SUPABASE_URL ?? "").replace(/\/+$/, "")}/storage/v1/object/public/`;

/**
 * Optimized via next/image for images in our Supabase bucket; external URLs
 * fall back to a lazy-loaded <img> (they are not in images.remotePatterns).
 */
export function CoverImage({
  src,
  sizes,
  priority = false,
  className,
}: {
  src: string;
  sizes: string;
  priority?: boolean;
  className?: string;
}) {
  if (storagePrefix.length > 30 && src.startsWith(storagePrefix)) {
    return <Image src={src} alt="" fill priority={priority} sizes={sizes} className={cn("object-cover", className)} />;
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- external image not covered by remotePatterns
    <img
      src={src}
      alt=""
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      referrerPolicy="no-referrer"
      className={cn("absolute inset-0 h-full w-full object-cover", className)}
    />
  );
}
