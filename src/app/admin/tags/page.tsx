import { AdminPageHeader } from "@/components/admin/page-header";
import { CreateTaxonomy, TaxonomyRow } from "@/components/admin/taxonomy-forms";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const metadata = { title: "Tags" };

export default async function TagsPage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("tags").select("id, name, slug, post_tags(count)").order("name");
  return (
    <>
      <AdminPageHeader title="Tags" description="Tags are also created automatically from the post editor." />
      <div className="grid gap-8 xl:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {data?.map((t) => (
            <TaxonomyRow
              key={t.id}
              kind="tag"
              item={{ id: t.id, name: t.name, slug: t.slug }}
              count={(t.post_tags as unknown as { count: number }[])[0]?.count ?? 0}
            />
          ))}
          {!data?.length && <li className="px-4 py-10 text-center text-muted">No tags yet.</li>}
        </ul>
        <section className="h-fit rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 font-semibold text-fg">New tag</h2>
          <CreateTaxonomy kind="tag" />
        </section>
      </div>
    </>
  );
}
