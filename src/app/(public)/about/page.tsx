import type { Metadata } from "next";
import { Globe, Mail, Flag, GraduationCap } from "lucide-react";
import type { ComponentType } from "react";
import { Container } from "@/components/ui/container";
import { Markdown } from "@/components/markdown/markdown";
import { GithubIcon, LinkedinIcon, XIcon } from "@/components/ui/brand-icons";
import { getSiteSettings } from "@/lib/data/taxonomy";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "About",
  description: "About the author, cybersecurity interests, skills and learning journey.",
  alternates: { canonical: "/about" },
};

export default async function AboutPage() {
  const s = await getSiteSettings();
  const links = [
    s.github_url && { href: s.github_url, label: "GitHub", Icon: GithubIcon },
    s.linkedin_url && { href: s.linkedin_url, label: "LinkedIn", Icon: LinkedinIcon },
    s.twitter_url && { href: s.twitter_url, label: "X / Twitter", Icon: XIcon },
    s.hackthebox_url && { href: s.hackthebox_url, label: "Hack The Box", Icon: Flag },
    s.tryhackme_url && { href: s.tryhackme_url, label: "TryHackMe", Icon: GraduationCap },
    s.website_url && { href: s.website_url, label: "Website", Icon: Globe },
    s.contact_email && { href: `mailto:${s.contact_email}`, label: "Email", Icon: Mail },
  ].filter(Boolean) as { href: string; label: string; Icon: ComponentType<{ size?: number; "aria-hidden"?: boolean }> }[];

  return (
    <Container className="max-w-4xl py-12 sm:py-16">
      <header className="mb-10">
        <p className="mb-2 font-mono text-xs uppercase tracking-widest text-accent">~/about</p>
        <h1 className="text-3xl font-bold tracking-tight text-fg sm:text-4xl">About {s.author_name}</h1>
      </header>
      {links.length > 0 && (
        <ul className="mb-10 flex flex-wrap gap-2">
          {links.map(({ href, label, Icon }) => (
            <li key={label}>
              <a
                href={href}
                target={href.startsWith("mailto:") ? undefined : "_blank"}
                rel="noopener noreferrer me"
                className="inline-flex h-10 items-center gap-2 rounded-lg border border-border bg-surface px-4 text-sm text-fg transition-colors hover:border-accent/40 hover:text-accent-strong"
              >
                <Icon size={16} aria-hidden /> {label}
              </a>
            </li>
          ))}
        </ul>
      )}
      <Markdown content={s.about_content} />
    </Container>
  );
}
