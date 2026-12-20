import { Badge } from "@/components/ui/badge";
import { CTF_CATEGORIES, CTF_DIFFICULTIES, CTF_PLATFORMS } from "@/lib/constants";
import type { PostCardData } from "@/types/content";

const difficultyTone = { easy: "accent", medium: "warning", hard: "danger", insane: "danger" } as const;

export function CtfBadges({ post }: { post: Pick<PostCardData, "ctf_platform" | "ctf_category" | "ctf_difficulty"> }) {
  if (!post.ctf_platform && !post.ctf_category && !post.ctf_difficulty) return null;
  return (
    <div className="flex flex-wrap gap-1.5">
      {post.ctf_platform && <Badge tone="info">{CTF_PLATFORMS[post.ctf_platform]}</Badge>}
      {post.ctf_category && <Badge tone="default">{CTF_CATEGORIES[post.ctf_category]}</Badge>}
      {post.ctf_difficulty && (
        <Badge tone={difficultyTone[post.ctf_difficulty]}>{CTF_DIFFICULTIES[post.ctf_difficulty]}</Badge>
      )}
    </div>
  );
}
