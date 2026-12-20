import { AdminPageHeader } from "@/components/admin/page-header";
import { PostEditor, type EditorPost } from "@/components/admin/post-editor";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { POST_TYPES, POST_TYPE_CONFIG, type PostType } from "@/lib/constants";
import { getEditorData } from "@/lib/data/admin";
import { param } from "@/lib/utils";

export const metadata = { title: "New post" };

export default async function NewPostPage(props: PageProps<"/admin/posts/new">) {
  const { supabase } = await requireAdminPage();
  const sp = await props.searchParams;
  const raw = param(sp.type);
  const type: PostType = (POST_TYPES as readonly string[]).includes(raw ?? "") ? (raw as PostType) : "article";
  const data = await getEditorData(supabase);

  const empty: EditorPost = {
    title: "",
    slug: "",
    excerpt: "",
    content: "",
    content_format: "markdown",
    post_type: type,
    category_id: "",
    cover_image: "",
    status: "draft",
    featured: false,
    seo_title: "",
    seo_description: "",
    ctf_platform: "",
    ctf_category: "",
    ctf_difficulty: "",
    tags: [],
  };

  return (
    <>
      <AdminPageHeader title={`New ${POST_TYPE_CONFIG[type].label.toLowerCase()}`} />
      <PostEditor post={empty} {...data} />
    </>
  );
}
