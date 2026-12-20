import { PostDetail, postMetadata } from "@/components/posts/post-detail";

export const revalidate = 300;

// Render on first request, then cache (ISR). Admin mutations revalidate paths.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: PageProps<"/articles/[slug]">) {
  const { slug } = await props.params;
  return postMetadata("article", slug);
}

export default async function Page(props: PageProps<"/articles/[slug]">) {
  const { slug } = await props.params;
  return <PostDetail type="article" slug={slug} />;
}
