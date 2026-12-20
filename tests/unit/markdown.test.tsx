import { describe, expect, it } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import { Markdown } from "@/components/markdown/markdown";

const render = (md: string) => renderToStaticMarkup(<Markdown content={md} />);

describe("safe markdown rendering (stored XSS prevention)", () => {
  it("never renders raw <script> tags", () => {
    const html = render("Hello <script>alert(1)</script> world");
    expect(html).not.toMatch(/<script/i);
  });

  it("strips event-handler attributes from raw HTML", () => {
    const html = render('<img src="x" onerror="alert(1)">\n\n<div onclick="alert(1)">x</div>');
    expect(html).not.toMatch(/onerror|onclick/i);
  });

  it("neutralizes javascript: and data: URLs in links and images", () => {
    const html = render("[click](javascript:alert(1)) ![x](data:image/svg+xml;base64,PHN2Zz4=) [v](vbscript:x)");
    expect(html).not.toMatch(/javascript:/i);
    expect(html).not.toMatch(/data:image/i);
    expect(html).not.toMatch(/vbscript:/i);
  });

  it("does not render iframes, styles or forms", () => {
    const html = render('<iframe src="https://evil.test"></iframe><style>body{}</style><form action="x"></form>');
    expect(html).not.toMatch(/<iframe|<style|<form/i);
  });

  it("adds safe rel/target to external links", () => {
    const html = render("[site](https://example.com)");
    expect(html).toContain('rel="noopener noreferrer nofollow"');
    expect(html).toContain('target="_blank"');
  });

  it("syntax-highlights fenced code and keeps language label", () => {
    const html = render("```bash\necho hello\n```");
    expect(html).toContain("hljs");
    expect(html).toContain("language-bash");
    expect(html).toContain("bash");
  });

  it("renders GFM tables inside a scroll wrapper", () => {
    const html = render("| a | b |\n| - | - |\n| 1 | 2 |");
    expect(html).toContain('class="table-wrapper"');
    expect(html).toContain("<table>");
  });

  it("renders spoilers as collapsible details", () => {
    const html = render(":::spoiler[Reveal flag]\n`FLAG{x}`\n:::");
    expect(html).toContain('<details class="spoiler">');
    expect(html).toContain("<summary>Reveal flag</summary>");
    expect(html).toContain("FLAG{x}");
  });

  it("renders callouts", () => {
    expect(render(":::warning\nCareful\n:::")).toContain('data-callout="warning"');
  });

  it("preserves text that looks like a directive (user:password, host:port)", () => {
    const html = render("Credentials admin:password123 on ::leaf and port 10.0.0.1:8080 and a:b[c]");
    expect(html).toContain("admin:password123");
    expect(html).toContain("10.0.0.1:8080");
    expect(html).toContain("a:b[c]");
  });

  it("generates heading ids for the table of contents", () => {
    expect(render("## Enumeration Phase")).toContain('id="enumeration-phase"');
  });
});
