import { notFound } from "next/navigation";
import { z } from "zod";
import { AdminPageHeader } from "@/components/admin/page-header";
import { PostEditor, type EditorPost } from "@/components/admin/post-editor";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { getEditorData } from "@/lib/data/admin";
import { formatDate, param } from "@/lib/utils";

export const metadata = { title: "Edit post" };

export default async function EditPostPage(props: PageProps<"/admin/posts/[id]/edit">) {
  const { supabase } = await requireAdminPage();
  const { id } = await props.params;
  if (!z.uuid().safeParse(id).success) notFound();
  const sp = await props.searchParams;

  const [{ data: post }, data] = await Promise.all([
    supabase.from("posts").select("*, post_tags(tag:tags(name))").eq("id", id).maybeSingle(),
    getEditorData(supabase),
  ]);
  if (!post) notFound();

  const editorPost: EditorPost = {
    id: post.id,
    title: post.title,
    slug: post.slug,
    excerpt: post.excerpt ?? "",
    content: post.content,
    content_format: post.content_format,
    post_type: post.post_type,
    category_id: post.category_id ?? "",
    cover_image: post.cover_image ?? "",
    status: post.status,
    featured: post.featured,
    seo_title: post.seo_title ?? "",
    seo_description: post.seo_description ?? "",
    ctf_platform: post.ctf_platform ?? "",
    ctf_category: post.ctf_category ?? "",
    ctf_difficulty: post.ctf_difficulty ?? "",
    tags: (post.post_tags ?? []).map((pt) => pt.tag?.name).filter((n): n is string => Boolean(n)),
  };

  return (
    <>
      <AdminPageHeader
        title="Edit post"
        description={`Created ${formatDate(post.created_at)} · Last updated ${formatDate(post.updated_at)}${
          post.published_at ? ` · Published ${formatDate(post.published_at)}` : ""
        }`}
      />
      <PostEditor post={editorPost} {...data} saved={param(sp.saved) === "1"} />
    </>
  );
}
