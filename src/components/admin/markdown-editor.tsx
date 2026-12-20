"use client";

import { useDeferredValue, useRef, useState, type ReactNode } from "react";
import {
  Bold,
  Code,
  Columns2,
  Eye,
  EyeOff,
  Heading2,
  Heading3,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Pencil,
  Quote,
  SquareCode,
  Table,
  Info,
} from "lucide-react";
import { Markdown } from "@/components/markdown/markdown";
import { cn } from "@/lib/utils";

type Mode = "write" | "split" | "preview";

type Edit = (text: string, start: number, end: number) => { text: string; selStart: number; selEnd: number };

const wrap =
  (before: string, after = before, placeholder = "text"): Edit =>
  (text, start, end) => {
    const selected = text.slice(start, end) || placeholder;
    const next = text.slice(0, start) + before + selected + after + text.slice(end);
    return { text: next, selStart: start + before.length, selEnd: start + before.length + selected.length };
  };

const linePrefix =
  (prefix: string): Edit =>
  (text, start, end) => {
    const lineStart = text.lastIndexOf("\n", start - 1) + 1;
    const block = text.slice(lineStart, end);
    const replaced = block
      .split("\n")
      .map((l) => prefix + l)
      .join("\n");
    const next = text.slice(0, lineStart) + replaced + text.slice(end);
    return { text: next, selStart: lineStart, selEnd: lineStart + replaced.length };
  };

const insertBlock =
  (block: string, cursorOffset?: number): Edit =>
  (text, start) => {
    const needsNl = start > 0 && text[start - 1] !== "\n" ? "\n\n" : "";
    const next = text.slice(0, start) + needsNl + block + text.slice(start);
    const pos = start + needsNl.length + (cursorOffset ?? block.length);
    return { text: next, selStart: pos, selEnd: pos };
  };

const TOOLS: { label: string; icon: ReactNode; edit: Edit }[] = [
  { label: "Heading 2", icon: <Heading2 size={16} />, edit: linePrefix("## ") },
  { label: "Heading 3", icon: <Heading3 size={16} />, edit: linePrefix("### ") },
  { label: "Bold", icon: <Bold size={16} />, edit: wrap("**") },
  { label: "Italic", icon: <Italic size={16} />, edit: wrap("_") },
  { label: "Inline code", icon: <Code size={16} />, edit: wrap("`", "`", "code") },
  { label: "Code block", icon: <SquareCode size={16} />, edit: wrap("\n```bash\n", "\n```\n", "command") },
  { label: "Link", icon: <LinkIcon size={16} />, edit: wrap("[", "](https://)", "link text") },
  { label: "Quote", icon: <Quote size={16} />, edit: linePrefix("> ") },
  { label: "Bulleted list", icon: <List size={16} />, edit: linePrefix("- ") },
  { label: "Numbered list", icon: <ListOrdered size={16} />, edit: linePrefix("1. ") },
  {
    label: "Table",
    icon: <Table size={16} />,
    edit: insertBlock("| Column | Column |\n| --- | --- |\n| Value | Value |\n"),
  },
  { label: "Spoiler (flags / solutions)", icon: <EyeOff size={16} />, edit: wrap("\n:::spoiler[Reveal]\n", "\n:::\n", "hidden content") },
  { label: "Callout", icon: <Info size={16} />, edit: wrap("\n:::note\n", "\n:::\n", "note text") },
];

export function MarkdownEditor({
  value,
  onChange,
  onRequestImage,
  error,
  extraToolbar,
}: {
  value: string;
  onChange: (value: string) => void;
  onRequestImage: () => void;
  error?: string;
  extraToolbar?: ReactNode;
}) {
  const ref = useRef<HTMLTextAreaElement>(null);
  const [mode, setMode] = useState<Mode>("split");
  const deferred = useDeferredValue(value);

  function apply(edit: Edit) {
    const el = ref.current;
    if (!el) return;
    const { text, selStart, selEnd } = edit(value, el.selectionStart, el.selectionEnd);
    onChange(text);
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(selStart, selEnd);
    });
  }

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-surface">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-surface-2/50 px-2 py-1.5">
        <div className="flex flex-wrap items-center gap-0.5" role="toolbar" aria-label="Formatting">
          {TOOLS.map((t) => (
            <button
              key={t.label}
              type="button"
              title={t.label}
              aria-label={t.label}
              onClick={() => apply(t.edit)}
              disabled={mode === "preview"}
              className="grid h-8 w-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-40"
            >
              {t.icon}
            </button>
          ))}
          <button
            type="button"
            title="Insert image"
            aria-label="Insert image"
            onClick={onRequestImage}
            disabled={mode === "preview"}
            className="grid h-8 w-8 place-items-center rounded-md text-muted transition-colors hover:bg-surface-3 hover:text-fg disabled:opacity-40"
          >
            <ImageIcon size={16} />
          </button>
          {extraToolbar}
        </div>
        <div className="flex rounded-lg border border-border p-0.5 text-xs" role="tablist" aria-label="Editor mode">
          {(
            [
              ["write", "Write", <Pencil key="w" size={13} />],
              ["split", "Split", <Columns2 key="s" size={13} />],
              ["preview", "Preview", <Eye key="p" size={13} />],
            ] as const
          ).map(([m, label, icon]) => (
            <button
              key={m}
              type="button"
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                "inline-flex items-center gap-1 rounded-md px-2.5 py-1 transition-colors",
                m === "split" && "hidden lg:inline-flex",
                mode === m ? "bg-accent-soft text-accent-strong" : "text-muted hover:text-fg",
              )}
            >
              {icon} {label}
            </button>
          ))}
        </div>
      </div>
      <div className={cn("grid", mode === "split" && "lg:grid-cols-2")}>
        <div className={cn(mode === "preview" && "hidden", mode === "split" && "lg:border-r lg:border-border")}>
          <label htmlFor="content" className="sr-only">
            Content (Markdown)
          </label>
          <textarea
            id="content"
            ref={ref}
            value={value}
            onChange={(e) => onChange(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Tab" && !e.shiftKey) {
                e.preventDefault();
                apply((text, s, en) => ({ text: text.slice(0, s) + "  " + text.slice(en), selStart: s + 2, selEnd: s + 2 }));
              }
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "b") {
                e.preventDefault();
                apply(wrap("**"));
              }
              if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "i") {
                e.preventDefault();
                apply(wrap("_"));
              }
            }}
            spellCheck
            placeholder="Write in Markdown…  Use ```lang for code, :::spoiler for flags."
            className="block min-h-[60vh] w-full resize-y bg-transparent p-4 font-mono text-sm leading-relaxed text-fg placeholder:text-subtle focus:outline-none"
          />
        </div>
        <div
          className={cn("max-h-[75vh] min-h-[60vh] overflow-y-auto p-5", mode === "write" && "hidden", mode === "split" && "hidden lg:block")}
          aria-label="Live preview"
        >
          {deferred.trim() ? (
            <Markdown content={deferred} />
          ) : (
            <p className="text-sm text-subtle">Nothing to preview yet.</p>
          )}
        </div>
      </div>
      {error && <p className="border-t border-border px-4 py-2 text-xs text-danger">{error}</p>}
    </div>
  );
}
