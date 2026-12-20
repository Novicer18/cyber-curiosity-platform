import type { Metadata } from "next";
import { ListingPage } from "@/components/posts/listing-page";
import { POST_TYPE_CONFIG } from "@/lib/constants";

const config = POST_TYPE_CONFIG.article;

export const metadata: Metadata = {
  title: config.plural,
  description: config.description,
  alternates: { canonical: config.path },
};

export default async function Page(props: PageProps<"/articles">) {
  return <ListingPage type="article" searchParams={await props.searchParams} />;
}
