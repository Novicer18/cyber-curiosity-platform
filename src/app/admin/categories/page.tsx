import { AdminPageHeader } from "@/components/admin/page-header";
import { CreateTaxonomy, TaxonomyRow } from "@/components/admin/taxonomy-forms";
import { requireAdminPage } from "@/lib/auth/require-admin";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const { supabase } = await requireAdminPage();
  const { data } = await supabase.from("category_stats").select("id, name, slug, description, post_count").order("name");
  return (
    <>
      <AdminPageHeader title="Categories" description="Organize content into topics. Deleting a category leaves its posts uncategorized." />
      <div className="grid gap-8 xl:grid-cols-[1fr_380px]">
        <ul className="divide-y divide-border rounded-xl border border-border bg-surface">
          {data?.map((c) => (
            <TaxonomyRow key={c.id} kind="category" item={c} count={c.post_count} />
          ))}
          {!data?.length && <li className="px-4 py-10 text-center text-muted">No categories yet.</li>}
        </ul>
        <section className="h-fit rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 font-semibold text-fg">New category</h2>
          <CreateTaxonomy kind="category" />
        </section>
      </div>
    </>
  );
}
