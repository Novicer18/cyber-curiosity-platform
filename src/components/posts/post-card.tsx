import { CoverImage } from "@/components/ui/cover-image";
import Link from "next/link";
import { Calendar, Clock, FileText, Flag, BookOpen, NotebookPen } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { POST_TYPE_CONFIG, postUrl, type PostType } from "@/lib/constants";
import { cn, formatDate } from "@/lib/utils";
import type { PostCardData } from "@/types/content";
import { CtfBadges } from "./ctf-badges";

export const TYPE_ICONS: Record<PostType, typeof FileText> = {
  article: FileText,
  ctf_writeup: Flag,
  note: NotebookPen,
  tutorial: BookOpen,
};

export function PostCard({ post, priority = false, showType = false }: { post: PostCardData; priority?: boolean; showType?: boolean }) {
  const href = postUrl(post.post_type, post.slug);
  const Icon = TYPE_ICONS[post.post_type];
  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-xl border border-border bg-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-accent/40 hover:shadow-[0_8px_30px_-12px_rgb(34_197_94/0.25)]">
      <div className="relative aspect-[16/9] overflow-hidden border-b border-border bg-surface-2">
        {post.cover_image ? (
          <CoverImage src={post.cover_image} priority={priority} sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw" className="transition-transform duration-300 group-hover:scale-[1.02]" />
        ) : (
          <div className="bg-grid absolute inset-0 flex items-center justify-center">
            <Icon className="text-accent/50" size={40} aria-hidden />
          </div>
        )}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {showType && <Badge tone="accent">{POST_TYPE_CONFIG[post.post_type].label}</Badge>}
          {post.category && <Badge tone="muted">{post.category.name}</Badge>}
        </div>
        <h3 className="text-lg font-semibold leading-snug text-fg">
          <Link href={href} className="after:absolute after:inset-0 focus-visible:outline-none">
            <span className="transition-colors group-hover:text-accent-strong">{post.title}</span>
          </Link>
        </h3>
        {post.excerpt && <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{post.excerpt}</p>}
        {post.post_type === "ctf_writeup" && (
          <div className="mt-3">
            <CtfBadges post={post} />
          </div>
        )}
        <div className={cn("mt-auto flex items-center gap-4 pt-4 text-xs text-subtle")}>
          <span className="inline-flex items-center gap-1.5">
            <Calendar size={13} aria-hidden />
            <time dateTime={post.published_at ?? undefined}>{formatDate(post.published_at)}</time>
          </span>
          <span className="inline-flex items-center gap-1.5">
            <Clock size={13} aria-hidden /> {post.reading_time} min read
          </span>
        </div>
      </div>
    </article>
  );
}

export function PostGrid({ posts, showType = false }: { posts: PostCardData[]; showType?: boolean }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {posts.map((post, i) => (
        <PostCard key={post.id} post={post} priority={i < 3} showType={showType} />
      ))}
    </div>
  );
}
