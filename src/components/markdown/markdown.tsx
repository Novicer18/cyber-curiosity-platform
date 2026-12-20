import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import remarkDirective from "remark-directive";
import rehypeSanitize from "rehype-sanitize";
import rehypeSlug from "rehype-slug";
import rehypeHighlight from "rehype-highlight";
import { remarkSafeDirectives } from "@/lib/markdown/directives";
import { sanitizeSchema } from "@/lib/markdown/sanitize-schema";
import { CodeBlock } from "./code-block";
import { cn } from "@/lib/utils";

const components: Components = {
  a({ href, children, node: _node, ...rest }) {
    const external = typeof href === "string" && /^https?:\/\//.test(href);
    return (
      <a
        href={href}
        {...rest}
        {...(external ? { target: "_blank", rel: "noopener noreferrer nofollow" } : {})}
      >
        {children}
      </a>
    );
  },
  img({ src, alt, node: _node, ...rest }) {
    if (!src || typeof src !== "string") return null;
    // eslint-disable-next-line @next/next/no-img-element -- arbitrary content images; lazy-loaded
    return <img src={src} alt={alt ?? ""} loading="lazy" decoding="async" referrerPolicy="no-referrer" {...rest} />;
  },
  pre({ children, node: _node }) {
    return <CodeBlock>{children}</CodeBlock>;
  },
  table({ children, node: _node }) {
    return (
      <div className="table-wrapper">
        <table>{children}</table>
      </div>
    );
  },
  details({ children, node: _node }) {
    return <details className="spoiler">{children}</details>;
  },
};

/**
 * Safe Markdown renderer used by public pages and the editor preview.
 * Pipeline: GFM + directives -> (raw HTML is never parsed) -> allow-list
 * sanitize -> heading slugs -> syntax highlighting.
 */
export function Markdown({ content, className }: { content: string; className?: string }) {
  return (
    <div className={cn("prose-cyber", className)}>
      <ReactMarkdown
        skipHtml
        remarkPlugins={[remarkGfm, remarkDirective, remarkSafeDirectives]}
        rehypePlugins={[[rehypeSanitize, sanitizeSchema], rehypeSlug, [rehypeHighlight, { detect: false, ignoreMissing: true }]]}
        components={components}
      >
        {content}
      </ReactMarkdown>
    </div>
  );
}
