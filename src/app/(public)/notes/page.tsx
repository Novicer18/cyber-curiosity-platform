import type { Metadata } from "next";
import { ListingPage } from "@/components/posts/listing-page";
import { POST_TYPE_CONFIG } from "@/lib/constants";

const config = POST_TYPE_CONFIG.note;

export const metadata: Metadata = {
  title: config.plural,
  description: config.description,
  alternates: { canonical: config.path },
};

export default async function Page(props: PageProps<"/notes">) {
  return <ListingPage type="note" searchParams={await props.searchParams} />;
}
