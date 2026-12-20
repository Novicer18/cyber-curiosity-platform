import { Badge } from "@/components/ui/badge";
import type { PostStatus } from "@/lib/constants";

export function StatusBadge({ status }: { status: PostStatus }) {
  const tone = status === "published" ? "accent" : status === "draft" ? "warning" : "muted";
  return <Badge tone={tone}>{status[0].toUpperCase() + status.slice(1)}</Badge>;
}
