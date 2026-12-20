import Link from "next/link";
import { BookOpen, FileText, Files, Flag, FolderTree, Image as ImageIcon, NotebookPen, PenSquare, Send, FilePen, Archive } from "lucide-react";
import { AdminPageHeader } from "@/components/admin/page-header";
import { StatusBadge } from "@/components/admin/status-badge";
import { LinkButton } from "@/components/ui/button";
import { requireAdminPage } from "@/lib/auth/require-admin";
import { POST_TYPE_CONFIG, type PostStatus, type PostType } from "@/lib/constants";
import { formatDate } from "@/lib/utils";

export const metadata = { title: "Overview" };

export default async function AdminOverview() {
  const { supabase } = await requireAdminPage();
  const count = (status?: PostStatus) => {
    let q = supabase.from("posts").select("id", { count: "exact", head: true });
    if (status) q = q.eq("status", status);
    return q;
  };
  const [total, published, drafts, archived, categories, media, recent] = await Promise.all([
    count(),
    count("published"),
    count("draft"),
    count("archived"),
    supabase.from("categories").select("id", { count: "exact", head: true }),
    supabase.from("media").select("id", { count: "exact", head: true }),
    supabase
      .from("posts")
      .select("id, title, status, post_type, created_at, updated_at")
      .order("created_at", { ascending: false })
      .limit(8),
  ]);

  const stats = [
    { label: "Total posts", value: total.count ?? 0, Icon: Files, href: "/admin/posts" },
    { label: "Published", value: published.count ?? 0, Icon: Send, href: "/admin/posts?status=published" },
    { label: "Drafts", value: drafts.count ?? 0, Icon: FilePen, href: "/admin/posts?status=draft" },
    { label: "Archived", value: archived.count ?? 0, Icon: Archive, href: "/admin/posts?status=archived" },
    { label: "Categories", value: categories.count ?? 0, Icon: FolderTree, href: "/admin/categories" },
    { label: "Media files", value: media.count ?? 0, Icon: ImageIcon, href: "/admin/media" },
  ];

  const shortcuts: { type: PostType; Icon: typeof FileText }[] = [
    { type: "article", Icon: FileText },
    { type: "ctf_writeup", Icon: Flag },
    { type: "note", Icon: NotebookPen },
    { type: "tutorial", Icon: BookOpen },
  ];

  return (
    <>
      <AdminPageHeader
        title="Overview"
        description="Manage everything published on Cybersecurity Knowledge."
        actions={
          <LinkButton href="/admin/posts/new">
            <PenSquare size={16} aria-hidden /> New post
          </LinkButton>
        }
      />
      <section aria-label="Statistics" className="grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        {stats.map(({ label, value, Icon, href }) => (
          <Link key={label} href={href} className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-accent/40">
            <Icon size={18} className="text-accent" aria-hidden />
            <p className="mt-3 text-2xl font-bold text-fg" data-testid={`stat-${label.toLowerCase().replace(/\s+/g, "-")}`}>
              {value}
            </p>
            <p className="text-xs text-muted">{label}</p>
          </Link>
        ))}
      </section>

      <div className="mt-8 grid gap-8 xl:grid-cols-[2fr_1fr]">
        <section className="rounded-xl border border-border bg-surface">
          <div className="flex items-center justify-between border-b border-border px-5 py-4">
            <h2 className="font-semibold text-fg">Recently created</h2>
            <Link href="/admin/posts" className="text-sm text-accent-strong hover:underline">
              All posts
            </Link>
          </div>
          {recent.data?.length ? (
            <ul className="divide-y divide-border">
              {recent.data.map((p) => (
                <li key={p.id} className="flex flex-wrap items-center justify-between gap-3 px-5 py-3">
                  <div className="min-w-0">
                    <Link href={`/admin/posts/${p.id}/edit`} className="block truncate font-medium text-fg hover:text-accent-strong">
                      {p.title}
                    </Link>
                    <p className="text-xs text-subtle">
                      {POST_TYPE_CONFIG[p.post_type].label} · created {formatDate(p.created_at)}
                    </p>
                  </div>
                  <StatusBadge status={p.status} />
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-5 py-8 text-sm text-muted">No posts yet.</p>
          )}
        </section>

        <section className="rounded-xl border border-border bg-surface p-5">
          <h2 className="mb-4 font-semibold text-fg">Create content</h2>
          <div className="grid gap-2">
            {shortcuts.map(({ type, Icon }) => (
              <Link
                key={type}
                href={`/admin/posts/new?type=${type}`}
                className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 text-sm text-fg transition-colors hover:border-accent/40 hover:text-accent-strong"
              >
                <Icon size={17} className="text-accent" aria-hidden /> New {POST_TYPE_CONFIG[type].label.toLowerCase()}
              </Link>
            ))}
            <Link
              href="/admin/media"
              className="flex items-center gap-3 rounded-lg border border-border px-4 py-3 text-sm text-fg transition-colors hover:border-accent/40 hover:text-accent-strong"
            >
              <ImageIcon size={17} className="text-accent" aria-hidden /> Upload media
            </Link>
          </div>
        </section>
      </div>
    </>
  );
}
