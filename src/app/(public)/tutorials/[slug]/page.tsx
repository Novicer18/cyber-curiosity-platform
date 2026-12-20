import { PostDetail, postMetadata } from "@/components/posts/post-detail";

export const revalidate = 300;

// Render on first request, then cache (ISR). Admin mutations revalidate paths.
export async function generateStaticParams() {
  return [];
}

export async function generateMetadata(props: PageProps<"/tutorials/[slug]">) {
  const { slug } = await props.params;
  return postMetadata("tutorial", slug);
}

export default async function Page(props: PageProps<"/tutorials/[slug]">) {
  const { slug } = await props.params;
  return <PostDetail type="tutorial" slug={slug} />;
}
