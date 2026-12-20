"use client";

import { useRef, useState, type ReactNode } from "react";
import { Check, Copy } from "lucide-react";

/** <pre> wrapper with language label and copy-to-clipboard button. */
export function CodeBlock({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLPreElement>(null);
  const [copied, setCopied] = useState(false);

  const language = (() => {
    const child = children as { props?: { className?: string } } | undefined;
    const match = child?.props?.className?.match(/language-([\w+#-]+)/);
    return match?.[1];
  })();

  async function copy() {
    const text = ref.current?.innerText ?? "";
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard unavailable */
    }
  }

  return (
    <div className="code-block group">
      <div className="code-block-header">
        <span>{language ?? "code"}</span>
        <button type="button" onClick={copy} aria-label="Copy code" className="code-copy">
          {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />}
          <span>{copied ? "Copied" : "Copy"}</span>
        </button>
      </div>
      <pre ref={ref}>{children}</pre>
    </div>
  );
}
