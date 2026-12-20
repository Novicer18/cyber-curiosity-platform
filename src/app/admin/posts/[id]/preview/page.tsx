import Link from "next/link";
import { notFound } from "next/navigation";
import { z } from "zod";
import { ArrowLeft } from "lucide-react";
import { Markdown } from "@/components/markdown/markdown";
import { StatusBadge } from "@/components/admin/status-badge";
import { CtfBadges } from "@/components/posts/ctf-badges";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { POST_TYPE_CONFIG } from "@/lib/constants";

export const metadata = { title: "Preview" };

/** Admin-only preview of any post, including drafts and archived posts. */
export default async function PreviewPage(props: PageProps<"/admin/posts/[id]/preview">) {
  const { supabase } = await requireAdminPage();
  const { id } = await props.params;
  if (!z.uuid().safeParse(id).success) notFound();
  const { data: post } = await supabase.from("posts").select("*, category:categories(name)").eq("id", id).maybeSingle();
  if (!post) notFound();

  return (
    <div className="mx-auto max-w-3xl">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning/40 bg-warning/10 px-4 py-2 text-sm text-warning">
        <span className="flex items-center gap-2">
          Preview — <StatusBadge status={post.status} /> {post.status !== "published" && "not visible to the public"}
        </span>
        <Link href={`/admin/posts/${post.id}/edit`} className="inline-flex items-center gap-1 hover:underline">
          <ArrowLeft size={14} aria-hidden /> Back to editor
        </Link>
      </div>
      <p className="text-sm text-accent">{POST_TYPE_CONFIG[post.post_type].label}{post.category ? ` · ${post.category.name}` : ""}</p>
      <h1 className="mt-2 text-3xl font-bold text-fg sm:text-4xl">{post.title}</h1>
      {post.excerpt && <p className="mt-3 text-lg text-muted">{post.excerpt}</p>}
      {post.post_type === "ctf_writeup" && (
        <div className="mt-4">
          <CtfBadges post={post as Parameters<typeof CtfBadges>[0]["post"]} />
        </div>
      )}
      {post.cover_image && (
        // eslint-disable-next-line @next/next/no-img-element -- admin preview
        <img src={post.cover_image} alt="" className="mt-8 aspect-[2/1] w-full rounded-xl border border-border object-cover" />
      )}
      <Markdown content={post.content} className="mt-10" />
    </div>
  );
}
