"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  BookOpen,
  ExternalLink,
  Flag,
  FolderTree,
  Image as ImageIcon,
  LayoutDashboard,
  LogOut,
  Menu,
  NotebookPen,
  PenSquare,
  Settings,
  Tags,
  Files,
  X,
} from "lucide-react";
import { logout } from "@/lib/actions/auth";
import { Logo } from "@/components/layout/logo";
import { cn } from "@/lib/utils";

const NAV = [
  { href: "/admin", label: "Overview", Icon: LayoutDashboard },
  { href: "/admin/posts", label: "All Posts", Icon: Files },
  { href: "/admin/posts/new", label: "New Post", Icon: PenSquare },
  { href: "/admin/posts?type=ctf_writeup", label: "CTF Writeups", Icon: Flag },
  { href: "/admin/posts?type=note", label: "Notes", Icon: NotebookPen },
  { href: "/admin/posts?type=tutorial", label: "Tutorials", Icon: BookOpen },
  { href: "/admin/categories", label: "Categories", Icon: FolderTree },
  { href: "/admin/tags", label: "Tags", Icon: Tags },
  { href: "/admin/media", label: "Media Library", Icon: ImageIcon },
  { href: "/admin/settings", label: "Settings", Icon: Settings },
];

function isActive(href: string, pathname: string, type: string | null) {
  const [path, query] = href.split("?");
  if (query) return pathname === path && `type=${type}` === query;
  if (path === "/admin") return pathname === "/admin";
  if (path === "/admin/posts") return pathname === "/admin/posts" && !type;
  if (path === "/admin/posts/new") return pathname === "/admin/posts/new";
  return pathname.startsWith(path);
}

export function AdminSidebar({ email }: { email: string }) {
  const pathname = usePathname();
  const type = useSearchParams().get("type");
  const [open, setOpen] = useState(false);
  const [lastPath, setLastPath] = useState(pathname);
  if (lastPath !== pathname) {
    setLastPath(pathname);
    setOpen(false);
  }

  const nav = (
    <nav aria-label="Admin" className="flex flex-1 flex-col gap-0.5 p-3">
      {NAV.map(({ href, label, Icon }) => {
        const active = isActive(href, pathname, type);
        return (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-current={active ? "page" : undefined}
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
              active ? "bg-accent-soft text-accent-strong" : "text-muted hover:bg-surface-2 hover:text-fg",
            )}
          >
            <Icon size={17} aria-hidden /> {label}
          </Link>
        );
      })}
      <div className="mt-auto space-y-1 border-t border-border pt-3">
        <Link
          href="/"
          target="_blank"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-surface-2 hover:text-fg"
        >
          <ExternalLink size={17} aria-hidden /> View site
        </Link>
        <form action={logout}>
          <button
            type="submit"
            className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm text-muted hover:bg-danger/10 hover:text-danger"
          >
            <LogOut size={17} aria-hidden /> Logout
          </button>
        </form>
        <p className="truncate px-3 pt-2 text-xs text-subtle" title={email}>
          {email}
        </p>
      </div>
    </nav>
  );

  return (
    <>
      <div className="sticky top-0 z-30 flex h-14 items-center justify-between border-b border-border bg-surface px-4 lg:hidden">
        <Logo href="/admin" />
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-expanded={open}
          aria-controls="admin-drawer"
          aria-label={open ? "Close admin menu" : "Open admin menu"}
          className="grid h-9 w-9 place-items-center rounded-lg text-muted hover:bg-surface-2 hover:text-fg"
        >
          {open ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </button>
      </div>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" id="admin-drawer">
          <button type="button" aria-label="Close menu" className="absolute inset-0 bg-black/60" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 flex w-72 animate-fade-in flex-col border-r border-border bg-surface">
            <div className="flex h-14 items-center border-b border-border px-4">
              <Logo href="/admin" />
            </div>
            {nav}
          </aside>
        </div>
      )}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 flex-col border-r border-border bg-surface lg:flex">
        <div className="flex h-16 items-center border-b border-border px-5">
          <Logo href="/admin" />
        </div>
        {nav}
      </aside>
    </>
  );
}
