import { defaultSchema, type Options as SanitizeSchema } from "rehype-sanitize";
import { CALLOUT_TYPES } from "./directives";

/**
 * Allow-list sanitization schema (GitHub-style defaults) extended only with
 * the elements our directives produce. Scripts, event handlers, iframes,
 * styles and javascript:/data: URLs are all removed.
 */
export const sanitizeSchema: SanitizeSchema = {
  ...defaultSchema,
  // Headings get ids from rehype-slug *after* sanitization, so no clobber prefix is needed here.
  tagNames: [...(defaultSchema.tagNames ?? []), "details", "summary", "aside"],
  attributes: {
    ...defaultSchema.attributes,
    aside: [["dataCallout", ...CALLOUT_TYPES]],
    p: [...(defaultSchema.attributes?.p ?? []), "dataCalloutTitle"],
  },
  protocols: {
    ...defaultSchema.protocols,
    href: ["http", "https", "mailto"],
    src: ["http", "https"],
  },
};
