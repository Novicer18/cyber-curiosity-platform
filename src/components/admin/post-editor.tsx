"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Archive, ArchiveRestore, Eye, FileDown, ImageIcon, Save, Send, Trash2, X } from "lucide-react";
import { savePost } from "@/lib/actions/posts";
import type { ActionState } from "@/lib/actions/types";
import {
  CONTENT_FORMATS,
  CTF_CATEGORIES,
  CTF_DIFFICULTIES,
  CTF_PLATFORMS,
  POST_TYPES,
  POST_TYPE_CONFIG,
  postUrl,
  type PostStatus,
  type PostType,
} from "@/lib/constants";
import { CONTENT_TEMPLATES } from "@/lib/templates";
import { readingTime, slugify } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, FormMessage, Input, Label, Select, Textarea } from "@/components/ui/form";
import { StatusBadge } from "./status-badge";
import { MarkdownEditor } from "./markdown-editor";
import { MediaPicker, type MediaItem } from "./media-picker";
import { TagInput } from "./tag-input";
import { DeletePostDialog } from "./delete-post-dialog";

export type EditorPost = {
  id?: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  content_format: (typeof CONTENT_FORMATS)[number];
  post_type: PostType;
  category_id: string;
  cover_image: string;
  status: PostStatus;
  featured: boolean;
  seo_title: string;
  seo_description: string;
  ctf_platform: string;
  ctf_category: string;
  ctf_difficulty: string;
  tags: string[];
};

export function PostEditor({
  post,
  categories,
  tagSuggestions,
  media,
  saved,
}: {
  post: EditorPost;
  categories: { id: string; name: string }[];
  tagSuggestions: string[];
  media: MediaItem[];
  saved?: boolean;
}) {
  const [state, dispatch, pending] = useActionState<ActionState, FormData>(savePost, saved ? { ok: true, message: "Post created." } : {});
  const [, startTransition] = useTransition();
  const [values, setValues] = useState(post);
  const [slugTouched, setSlugTouched] = useState(Boolean(post.id));
  const [picker, setPicker] = useState<null | "cover" | "content">(null);
  const [dirty, setDirty] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const primaryRef = useRef<HTMLButtonElement>(null);
  const errors = state.fieldErrors ?? {};

  const set = <K extends keyof EditorPost>(key: K, value: EditorPost[K]) => {
    setValues((v) => ({ ...v, [key]: value }));
    setDirty(true);
  };

  // Clear the dirty flag after a successful save.
  const [lastState, setLastState] = useState(state);
  if (state !== lastState) {
    setLastState(state);
    if (state.ok) setDirty(false);
  }

  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty) e.preventDefault();
    };
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        primaryRef.current?.click();
      }
    };
    window.addEventListener("beforeunload", onBeforeUnload);
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("beforeunload", onBeforeUnload);
      window.removeEventListener("keydown", onKey);
    };
  }, [dirty]);

  function onSubmit(e: FormEvent<HTMLFormElement>) {
    // Dispatch manually so React does not reset the form after the action.
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const fd = new FormData(e.currentTarget, submitter);
    startTransition(() => dispatch(fd));
  }

  function insertTemplate() {
    const template = CONTENT_TEMPLATES[values.post_type];
    if (values.content.trim() && !window.confirm("Append the template to the existing content?")) return;
    set("content", values.content.trim() ? `${values.content.trimEnd()}\n\n${template}` : template);
  }

  function onPick(item: MediaItem) {
    if (picker === "cover") set("cover_image", item.url);
    else {
      const alt = item.alt_text || item.file_name.replace(/\.[^.]+$/, "");
      set("content", `${values.content.trimEnd()}\n\n![${alt}](${item.url})\n`);
    }
    setPicker(null);
  }

  const isCtf = values.post_type === "ctf_writeup";
  const isPublished = post.status === "published";
  const isArchived = post.status === "archived";
  const minutes = readingTime(values.content);

  return (
    <>
      <form
        ref={formRef}
        onSubmit={onSubmit}
        onKeyDown={(e) => {
          // Block implicit submission (Enter in a text field would hit the first submit button).
          if (e.key === "Enter" && (e.target as HTMLElement).tagName === "INPUT") e.preventDefault();
        }}
        className="space-y-6"
        noValidate
      >
        {post.id && <input type="hidden" name="id" value={post.id} />}
        <input type="hidden" name="tags" value={JSON.stringify(values.tags)} />
        <input type="hidden" name="content" value={values.content} />
        <input type="hidden" name="status" value={post.status} />

        {/* Action bar */}
        <div className="sticky top-14 z-20 -mx-4 flex flex-wrap items-center justify-between gap-3 border-b border-border bg-bg/90 px-4 py-3 backdrop-blur lg:top-0 lg:-mx-10 lg:px-10">
          <div className="flex items-center gap-3 text-sm">
            <StatusBadge status={post.status} />
            <span className="text-subtle">{minutes} min read</span>
            {dirty && <span className="text-warning">Unsaved changes</span>}
          </div>
          <div className="flex flex-wrap gap-2">
            {post.id && (
              <Link
                href={isPublished ? postUrl(post.post_type, post.slug) : `/admin/posts/${post.id}/preview`}
                target="_blank"
                className="inline-flex h-10 items-center gap-2 rounded-lg px-3 text-sm text-muted hover:bg-surface-2 hover:text-fg"
              >
                <Eye size={16} aria-hidden /> {isPublished ? "View" : "Preview"}
              </Link>
            )}
            {isPublished ? (
              <>
                <Button type="submit" name="intent" value="draft" variant="secondary" disabled={pending}>
                  <FileDown size={16} aria-hidden /> Unpublish
                </Button>
                <Button ref={primaryRef} type="submit" name="intent" value="published" disabled={pending}>
                  <Send size={16} aria-hidden /> {pending ? "Saving…" : "Update publication"}
                </Button>
              </>
            ) : (
              <>
                <Button
                  ref={primaryRef}
                  type="submit"
                  name="intent"
                  value={isArchived ? "archived" : "draft"}
                  variant="secondary"
                  disabled={pending}
                >
                  <Save size={16} aria-hidden /> {pending ? "Saving…" : isArchived ? "Save" : "Save draft"}
                </Button>
                <Button type="submit" name="intent" value="published" disabled={pending}>
                  <Send size={16} aria-hidden /> Publish
                </Button>
              </>
            )}
          </div>
        </div>

        <FormMessage type="error">{state.error}</FormMessage>
        <FormMessage type="success">{state.ok ? state.message : undefined}</FormMessage>

        <div className="grid gap-6 xl:grid-cols-[minmax(0,1fr)_320px]">
          {/* Main column */}
          <div className="min-w-0 space-y-5">
            <div>
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                name="title"
                value={values.title}
                onChange={(e) => {
                  const title = e.target.value;
                  setValues((v) => ({ ...v, title, slug: slugTouched ? v.slug : slugify(title) }));
                  setDirty(true);
                }}
                required
                maxLength={200}
                className="h-12 text-lg font-semibold"
                placeholder="Post title"
                aria-invalid={Boolean(errors.title)}
              />
              <FieldError>{errors.title}</FieldError>
            </div>
            <div>
              <Label htmlFor="slug">Slug</Label>
              <div className="flex gap-2">
                <div className="flex flex-1 items-center rounded-lg border border-border bg-surface pl-3 font-mono text-sm text-subtle focus-within:border-accent/60">
                  <span className="hidden whitespace-nowrap sm:inline">{POST_TYPE_CONFIG[values.post_type].path}/</span>
                  <input
                    id="slug"
                    name="slug"
                    value={values.slug}
                    onChange={(e) => {
                      setSlugTouched(true);
                      set("slug", e.target.value.toLowerCase());
                    }}
                    required
                    maxLength={120}
                    className="h-10 flex-1 bg-transparent pr-3 text-fg focus:outline-none"
                    aria-invalid={Boolean(errors.slug)}
                  />
                </div>
                <Button
                  variant="ghost"
                  onClick={() => {
                    setSlugTouched(false);
                    set("slug", slugify(values.title));
                  }}
                >
                  Regenerate
                </Button>
              </div>
              <FieldError>{errors.slug}</FieldError>
            </div>
            <div>
              <Label htmlFor="excerpt">Excerpt</Label>
              <Textarea
                id="excerpt"
                name="excerpt"
                rows={2}
                maxLength={500}
                value={values.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
                placeholder="Short summary shown on cards and in search results"
              />
              <FieldError>{errors.excerpt}</FieldError>
            </div>
            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <span className="text-sm font-medium text-fg">Content</span>
                <button type="button" onClick={insertTemplate} className="text-xs text-accent-strong hover:underline">
                  Insert {POST_TYPE_CONFIG[values.post_type].label.toLowerCase()} template
                </button>
              </div>
              <MarkdownEditor
                value={values.content}
                onChange={(v) => set("content", v)}
                onRequestImage={() => setPicker("content")}
                error={errors.content}
              />
              <FieldHint>
                Markdown with GFM tables and task lists. Code: <code>```bash</code>. Spoilers: <code>:::spoiler[Label]</code> …{" "}
                <code>:::</code>. Callouts: <code>:::note</code>, <code>:::tip</code>, <code>:::warning</code>. Raw HTML/JSX is
                never executed.
              </FieldHint>
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            <section className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold text-fg">Details</h2>
              <div>
                <Label htmlFor="post_type">Content type</Label>
                <Select id="post_type" name="post_type" value={values.post_type} onChange={(e) => set("post_type", e.target.value as PostType)}>
                  {POST_TYPES.map((t) => (
                    <option key={t} value={t}>
                      {POST_TYPE_CONFIG[t].label}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="category_id">Category</Label>
                <Select id="category_id" name="category_id" value={values.category_id} onChange={(e) => set("category_id", e.target.value)}>
                  <option value="">Uncategorized</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </Select>
              </div>
              <div>
                <Label htmlFor="tag-input">Tags</Label>
                <TagInput value={values.tags} onChange={(t) => set("tags", t)} suggestions={tagSuggestions} error={errors.tags} />
              </div>
              <div>
                <Label htmlFor="content_format">Format</Label>
                <Select
                  id="content_format"
                  name="content_format"
                  value={values.content_format}
                  onChange={(e) => set("content_format", e.target.value as EditorPost["content_format"])}
                >
                  <option value="markdown">Markdown</option>
                  <option value="mdx">MDX (safe directives)</option>
                </Select>
              </div>
              <label className="flex items-center gap-2 text-sm text-fg">
                <input
                  type="checkbox"
                  name="featured"
                  checked={values.featured}
                  onChange={(e) => set("featured", e.target.checked)}
                  className="h-4 w-4 accent-[var(--color-accent)]"
                />
                Featured on home page
              </label>
            </section>

            {isCtf && (
              <section className="space-y-4 rounded-xl border border-border bg-surface p-4">
                <h2 className="text-sm font-semibold text-fg">CTF details</h2>
                {(
                  [
                    ["ctf_platform", "Platform", CTF_PLATFORMS],
                    ["ctf_category", "Challenge category", CTF_CATEGORIES],
                    ["ctf_difficulty", "Difficulty", CTF_DIFFICULTIES],
                  ] as const
                ).map(([key, label, options]) => (
                  <div key={key}>
                    <Label htmlFor={key}>{label}</Label>
                    <Select id={key} name={key} value={values[key]} onChange={(e) => set(key, e.target.value)}>
                      <option value="">—</option>
                      {Object.entries(options).map(([value, text]) => (
                        <option key={value} value={value}>
                          {text}
                        </option>
                      ))}
                    </Select>
                  </div>
                ))}
              </section>
            )}

            <section className="space-y-3 rounded-xl border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold text-fg">Cover image</h2>
              {values.cover_image ? (
                <div className="relative overflow-hidden rounded-lg border border-border">
                  {/* eslint-disable-next-line @next/next/no-img-element -- admin preview */}
                  <img src={values.cover_image} alt="Cover preview" className="aspect-video w-full object-cover" />
                  <button
                    type="button"
                    onClick={() => set("cover_image", "")}
                    className="absolute right-2 top-2 grid h-7 w-7 place-items-center rounded-md bg-black/70 text-fg hover:text-danger"
                    aria-label="Remove cover image"
                  >
                    <X size={14} aria-hidden />
                  </button>
                </div>
              ) : null}
              <Button variant="secondary" className="w-full" onClick={() => setPicker("cover")}>
                <ImageIcon size={16} aria-hidden /> {values.cover_image ? "Change cover" : "Select cover"}
              </Button>
              <input type="hidden" name="cover_image" value={values.cover_image} />
              <FieldError>{errors.cover_image}</FieldError>
            </section>

            <section className="space-y-4 rounded-xl border border-border bg-surface p-4">
              <h2 className="text-sm font-semibold text-fg">SEO</h2>
              <div>
                <Label htmlFor="seo_title">SEO title</Label>
                <Input id="seo_title" name="seo_title" maxLength={70} value={values.seo_title} onChange={(e) => set("seo_title", e.target.value)} />
                <FieldHint>{values.seo_title.length}/70 — defaults to the title</FieldHint>
                <FieldError>{errors.seo_title}</FieldError>
              </div>
              <div>
                <Label htmlFor="seo_description">SEO description</Label>
                <Textarea
                  id="seo_description"
                  name="seo_description"
                  rows={3}
                  maxLength={170}
                  value={values.seo_description}
                  onChange={(e) => set("seo_description", e.target.value)}
                />
                <FieldHint>{values.seo_description.length}/170 — defaults to the excerpt</FieldHint>
                <FieldError>{errors.seo_description}</FieldError>
              </div>
            </section>

            {post.id && (
              <section className="space-y-2 rounded-xl border border-border bg-surface p-4">
                <h2 className="text-sm font-semibold text-fg">Manage</h2>
                {isArchived ? (
                  <Button type="submit" name="intent" value="draft" variant="secondary" className="w-full" disabled={pending}>
                    <ArchiveRestore size={16} aria-hidden /> Restore as draft
                  </Button>
                ) : (
                  <Button type="submit" name="intent" value="archived" variant="secondary" className="w-full" disabled={pending}>
                    <Archive size={16} aria-hidden /> Archive
                  </Button>
                )}
              </section>
            )}
          </div>
        </div>
      </form>

      {post.id && (
        <section className="mt-10 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-danger/30 bg-danger/5 p-4">
          <div>
            <h2 className="text-sm font-semibold text-fg">Danger zone</h2>
            <p className="text-xs text-muted">Deleting a post is permanent and cannot be undone.</p>
          </div>
          <DeletePostDialog id={post.id} title={post.title}>
            <Trash2 size={16} aria-hidden /> Delete post
          </DeletePostDialog>
        </section>
      )}

      <MediaPicker
        open={picker !== null}
        onClose={() => setPicker(null)}
        onSelect={onPick}
        initialItems={media}
        title={picker === "cover" ? "Select cover image" : "Insert image"}
      />
    </>
  );
}
