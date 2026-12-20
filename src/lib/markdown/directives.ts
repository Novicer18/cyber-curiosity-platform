import type { Root, PhrasingContent, Paragraph, Text } from "mdast";
import type { ContainerDirective, LeafDirective, TextDirective } from "mdast-util-directive";
import { visit, SKIP } from "unist-util-visit";

/**
 * Supported block directives:
 *
 *   :::spoiler[Optional label]     -> collapsible <details> (flags, solutions)
 *   :::note / :::tip / :::warning / :::danger / :::info  -> callout <aside>
 *
 * Everything else that remark-directive would parse (e.g. "user:password"
 * is a *text directive* named "password") is restored to its original text,
 * so ordinary technical writing is never mangled.
 */
export const CALLOUT_TYPES = ["note", "tip", "warning", "danger", "info"] as const;

function attrsToString(attributes: Record<string, string | null | undefined> | null | undefined) {
  if (!attributes) return "";
  const parts = Object.entries(attributes).map(([k, v]) => (v ? `${k}="${v}"` : k));
  return parts.length ? `{${parts.join(" ")}}` : "";
}

function restoreInline(node: TextDirective | LeafDirective, prefix: string): PhrasingContent[] {
  const hasLabel = node.children.length > 0;
  const out: PhrasingContent[] = [{ type: "text", value: `${prefix}${node.name}${hasLabel ? "[" : ""}` }];
  if (hasLabel) {
    out.push(...node.children);
    out.push({ type: "text", value: "]" });
  }
  const attrs = attrsToString(node.attributes);
  if (attrs) out.push({ type: "text", value: attrs });
  return out;
}

export function remarkSafeDirectives() {
  return (tree: Root) => {
    visit(tree, (node, index, parent) => {
      if (!parent || index === undefined) return;

      if (node.type === "textDirective") {
        const replacement = restoreInline(node as TextDirective, ":");
        parent.children.splice(index, 1, ...(replacement as never[]));
        return [SKIP, index + replacement.length];
      }

      if (node.type === "leafDirective") {
        const paragraph: Paragraph = {
          type: "paragraph",
          children: restoreInline(node as LeafDirective, "::"),
        };
        parent.children.splice(index, 1, paragraph as never);
        return [SKIP, index + 1];
      }

      if (node.type === "containerDirective") {
        const directive = node as ContainerDirective;
        const first = directive.children[0];
        const hasLabel =
          first?.type === "paragraph" && (first.data as { directiveLabel?: boolean } | undefined)?.directiveLabel;

        if (directive.name === "spoiler") {
          directive.data = { ...directive.data, hName: "details", hProperties: {} };
          if (hasLabel) {
            first.data = { ...first.data, hName: "summary" };
          } else {
            const summary: Paragraph = {
              type: "paragraph",
              data: { hName: "summary" },
              children: [{ type: "text", value: "Reveal spoiler" } as Text],
            };
            directive.children.unshift(summary);
          }
          return;
        }

        if ((CALLOUT_TYPES as readonly string[]).includes(directive.name)) {
          directive.data = {
            ...directive.data,
            hName: "aside",
            hProperties: { dataCallout: directive.name },
          };
          if (hasLabel) first.data = { ...first.data, hName: "p", hProperties: { dataCalloutTitle: "" } };
          return;
        }

        // Unknown container: render its contents as a plain block.
        directive.data = { ...directive.data, hName: "div", hProperties: {} };
      }
    });
  };
}
