import type { ComponentType } from "react";
import Link from "next/link";
import { Globe, Mail } from "lucide-react";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/ui/brand-icons";
import { Container } from "@/components/ui/container";
import { SITE_TAGLINE } from "@/lib/constants";
import { getSiteSettings } from "@/lib/data/taxonomy";
import { Logo } from "./logo";
import { NAV_LINKS } from "./nav-links";

export async function SiteFooter() {
  const settings = await getSiteSettings();
  const socials = [
    settings.github_url && { href: settings.github_url, label: "GitHub", Icon: GithubIcon },
    settings.linkedin_url && { href: settings.linkedin_url, label: "LinkedIn", Icon: LinkedinIcon },
    settings.twitter_url && { href: settings.twitter_url, label: "X / Twitter", Icon: XIcon },
    settings.website_url && { href: settings.website_url, label: "Website", Icon: Globe },
    settings.contact_email && { href: `mailto:${settings.contact_email}`, label: "Email", Icon: Mail },
  ].filter(Boolean) as { href: string; label: string; Icon: ComponentType<{ size?: number; "aria-hidden"?: boolean }> }[];

  return (
    <footer className="mt-24 border-t border-border bg-surface/40">
      <Container className="grid gap-10 py-12 md:grid-cols-[2fr_1fr_1fr]">
        <div>
          <Logo />
          <p className="mt-4 max-w-sm text-sm leading-relaxed text-muted">
            A personal cybersecurity knowledge base — articles, CTF writeups, technical notes and tutorials.
          </p>
          <p className="mt-3 font-mono text-xs text-accent">{SITE_TAGLINE}</p>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-fg">Explore</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {NAV_LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className="text-muted transition-colors hover:text-accent-strong">
                  {l.label}
                </Link>
              </li>
            ))}
            <li>
              <Link href="/search" className="text-muted transition-colors hover:text-accent-strong">
                Search
              </Link>
            </li>
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-fg">Connect</h2>
          <ul className="mt-3 space-y-2 text-sm">
            {socials.length === 0 && <li className="text-subtle">Links coming soon.</li>}
            {socials.map(({ href, label, Icon }) => (
              <li key={label}>
                <a
                  href={href}
                  target={href.startsWith("mailto:") ? undefined : "_blank"}
                  rel="noopener noreferrer me"
                  className="inline-flex items-center gap-2 text-muted transition-colors hover:text-accent-strong"
                >
                  <Icon size={15} aria-hidden /> {label}
                </a>
              </li>
            ))}
            <li>
              <a href="/sitemap.xml" className="text-muted transition-colors hover:text-accent-strong">
                Sitemap
              </a>
            </li>
          </ul>
        </div>
      </Container>
      <div className="border-t border-border">
        <Container className="flex flex-col items-center justify-between gap-2 py-5 text-xs text-subtle sm:flex-row">
          <p>
            © {new Date().getFullYear()} {settings.author_name}. All rights reserved.
          </p>
          <p className="font-mono">Content is for educational purposes. Only test systems you are authorized to.</p>
        </Container>
      </div>
    </footer>
  );
}
