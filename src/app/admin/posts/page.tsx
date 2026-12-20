import Link from "next/link";
import { Eye, PenSquare, Pencil } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { Button, LinkButton } from "@/components/ui/button";
import { FormMessage, Input, Select } from "@/components/ui/form";
import { Pagination } from "@/components/ui/pagination";
import { setPostStatus } from "@/lib/actions/posts";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { POST_STATUSES, POST_TYPES, POST_TYPE_CONFIG, postUrl, type PostStatus, type PostType } from "@/lib/constants";
import { buildTsQuery } from "@/lib/search";
import { clampPage, formatDate, param } from "@/lib/utils";

export const metadata = { title: "Posts" };
const PAGE = 20;

export default async function AdminPosts(props: PageProps<"/admin/posts">) {
  const { supabase } = await requireAdminPage();
  const sp = await props.searchParams;
  const rawType = param(sp.type);
  const rawStatus = param(sp.status);
  const type = (POST_TYPES as readonly string[]).includes(rawType ?? "") ? (rawType as PostType) : undefined;
  const status = (POST_STATUSES as readonly string[]).includes(rawStatus ?? "") ? (rawStatus as PostStatus) : undefined;
  const q = param(sp.q)?.slice(0, 200);
  const page = clampPage(param(sp.page));

  let query = supabase
    .from("posts")
    .select("id, title, slug, status, post_type, featured, updated_at, published_at, category:categories(name)", { count: "exact" });
  if (type) query = query.eq("post_type", type);
  if (status) query = query.eq("status", status);
  const tsq = buildTsQuery(q);
  if (tsq) query = query.textSearch("search_vector", tsq, { config: "english" });
  const from = (page - 1) * PAGE;
  const { data: posts, count } = await query.order("updated_at", { ascending: false }).range(from, from + PAGE - 1);
  const pageCount = Math.ceil((count ?? 0) / PAGE);
  const title = type ? POST_TYPE_CONFIG[type].plural : "All posts";

  return (
    <>
      <AdminPageHeader
        title={title}
        description={`${count ?? 0} item${count === 1 ? "" : "s"}`}
        actions={
          <LinkButton href={`/admin/posts/new${type ? `?type=${type}` : ""}`}>
            <PenSquare size={16} aria-hidden /> New {type ? POST_TYPE_CONFIG[type].label.toLowerCase() : "post"}
          </LinkButton>
        }
      />
      {param(sp.deleted) && (
        <div className="mb-4">
          <FormMessage type="success">Post deleted.</FormMessage>
        </div>
      )}
      <form method="get" className="mb-6 grid gap-3 sm:grid-cols-[1fr_auto_auto_auto]">
        <label className="sr-only" htmlFor="admin-q">
          Search posts
        </label>
        <Input id="admin-q" name="q" type="search" defaultValue={q} placeholder="Search posts…" />
        <Select name="type" defaultValue={type ?? ""} aria-label="Content type">
          <option value="">All types</option>
          {POST_TYPES.map((t) => (
            <option key={t} value={t}>
              {POST_TYPE_CONFIG[t].plural}
            </option>
          ))}
        </Select>
        <Select name="status" defaultValue={status ?? ""} aria-label="Status">
          <option value="">All statuses</option>
          {POST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s[0].toUpperCase() + s.slice(1)}
            </option>
          ))}
        </Select>
        <Button type="submit" variant="secondary">
          Filter
        </Button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full min-w-[720px] text-sm">
          <thead className="border-b border-border text-left text-xs uppercase tracking-wide text-subtle">
            <tr>
              <th className="px-4 py-3 font-medium">Title</th>
              <th className="px-4 py-3 font-medium">Type</th>
              <th className="px-4 py-3 font-medium">Status</th>
              <th className="px-4 py-3 font-medium">Updated</th>
              <th className="px-4 py-3 text-right font-medium">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {posts?.map((p) => (
              <tr key={p.id} className="hover:bg-surface-2/50">
                <td className="max-w-md px-4 py-3">
                  <Link href={`/admin/posts/${p.id}/edit`} className="font-medium text-fg hover:text-accent-strong">
                    {p.title}
                  </Link>
                  <p className="truncate font-mono text-xs text-subtle">/{p.slug}</p>
                </td>
                <td className="px-4 py-3 text-muted">{POST_TYPE_CONFIG[p.post_type].label}</td>
                <td className="px-4 py-3">
                  <StatusBadge status={p.status} />
                </td>
                <td className="px-4 py-3 text-muted">{formatDate(p.updated_at)}</td>
                <td className="px-4 py-3">
                  <div className="flex justify-end gap-1">
                    <form action={setPostStatus}>
                      <input type="hidden" name="id" value={p.id} />
                      <input type="hidden" name="status" value={p.status === "published" ? "draft" : "published"} />
                      <Button type="submit" size="sm" variant="ghost">
                        {p.status === "published" ? "Unpublish" : "Publish"}
                      </Button>
                    </form>
                    {p.status === "published" ? (
                      <LinkButton href={postUrl(p.post_type, p.slug)} target="_blank" size="sm" variant="ghost" aria-label={`View ${p.title}`}>
                        <Eye size={15} aria-hidden />
                      </LinkButton>
                    ) : (
                      <LinkButton href={`/admin/posts/${p.id}/preview`} size="sm" variant="ghost" aria-label={`Preview ${p.title}`}>
                        <Eye size={15} aria-hidden />
                      </LinkButton>
                    )}
                    <LinkButton href={`/admin/posts/${p.id}/edit`} size="sm" variant="secondary" aria-label={`Edit ${p.title}`}>
                      <Pencil size={14} aria-hidden /> Edit
                    </LinkButton>
                  </div>
                </td>
              </tr>
            ))}
            {!posts?.length && (
              <tr>
                <td colSpan={5} className="px-4 py-12 text-center text-muted">
                  No posts found.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <Pagination page={page} pageCount={pageCount} basePath="/admin/posts" params={{ q, type, status }} />
    </>
  );
}
