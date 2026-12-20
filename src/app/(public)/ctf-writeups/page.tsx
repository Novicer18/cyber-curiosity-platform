import type { Metadata } from "next";
import { ListingPage } from "@/components/posts/listing-page";
import { POST_TYPE_CONFIG } from "@/lib/constants";

const config = POST_TYPE_CONFIG.ctf_writeup;

export const metadata: Metadata = {
  title: config.plural,
  description: config.description,
  alternates: { canonical: config.path },
};

export default async function Page(props: PageProps<"/ctf-writeups">) {
  return <ListingPage type="ctf_writeup" searchParams={await props.searchParams} />;
}
