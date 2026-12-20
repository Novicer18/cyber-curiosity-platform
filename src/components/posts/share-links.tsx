"use client";

import { useState } from "react";
import { Link2, Check } from "lucide-react";
import { LinkedinIcon, XIcon } from "@/components/ui/brand-icons";

export function ShareLinks({ url, title }: { url: string; title: string }) {
  const [copied, setCopied] = useState(false);
  const u = encodeURIComponent(url);
  const t = encodeURIComponent(title);
  const btn =
    "inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-sm text-muted transition-colors hover:border-accent/40 hover:text-accent-strong";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="mr-1 text-sm font-medium text-fg">Share</span>
      <a className={btn} href={`https://twitter.com/intent/tweet?url=${u}&text=${t}`} target="_blank" rel="noopener noreferrer">
        <XIcon size={14} /> <span>X</span>
      </a>
      <a className={btn} href={`https://www.linkedin.com/sharing/share-offsite/?url=${u}`} target="_blank" rel="noopener noreferrer">
        <LinkedinIcon size={14} /> <span>LinkedIn</span>
      </a>
      <a className={btn} href={`https://news.ycombinator.com/submitlink?u=${u}&t=${t}`} target="_blank" rel="noopener noreferrer">
        <span className="font-bold">Y</span> <span>HN</span>
      </a>
      <button
        type="button"
        className={btn}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(url);
            setCopied(true);
            setTimeout(() => setCopied(false), 1500);
          } catch {
            /* ignore */
          }
        }}
      >
        {copied ? <Check size={14} aria-hidden /> : <Link2 size={14} aria-hidden />}
        <span>{copied ? "Copied" : "Copy link"}</span>
      </button>
    </div>
  );
}
