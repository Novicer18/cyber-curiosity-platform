"use client";

import { useActionState } from "react";
import { changePassword, saveSettings } from "@/lib/actions/settings";
import type { ActionState } from "@/lib/actions/types";
import type { SiteSettings } from "@/types/content";
import { Button } from "@/components/ui/button";
import { FieldError, FieldHint, FormMessage, Input, Label, Textarea } from "@/components/ui/form";

const LINKS: { key: keyof SiteSettings; label: string; placeholder: string }[] = [
  { key: "github_url", label: "GitHub", placeholder: "https://github.com/username" },
  { key: "linkedin_url", label: "LinkedIn", placeholder: "https://www.linkedin.com/in/username" },
  { key: "twitter_url", label: "X / Twitter", placeholder: "https://x.com/username" },
  { key: "hackthebox_url", label: "Hack The Box profile", placeholder: "https://app.hackthebox.com/profile/…" },
  { key: "tryhackme_url", label: "TryHackMe profile", placeholder: "https://tryhackme.com/p/username" },
  { key: "website_url", label: "Personal website", placeholder: "https://example.com" },
];

export function SettingsForm({ settings }: { settings: SiteSettings }) {
  const [state, action, pending] = useActionState<ActionState, FormData>(saveSettings, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-5">
      <FormMessage type="error">{state.error}</FormMessage>
      <FormMessage type="success">{state.ok ? state.message : undefined}</FormMessage>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <Label htmlFor="author_name">Author / display name</Label>
          <Input id="author_name" name="author_name" defaultValue={settings.author_name} required maxLength={80} />
          <FieldError>{e.author_name}</FieldError>
        </div>
        <div>
          <Label htmlFor="contact_email">Public contact email (optional)</Label>
          <Input id="contact_email" name="contact_email" type="email" defaultValue={settings.contact_email ?? ""} />
          <FieldError>{e.contact_email}</FieldError>
        </div>
      </div>
      <div>
        <Label htmlFor="hero_intro">Home page introduction</Label>
        <Textarea id="hero_intro" name="hero_intro" rows={2} maxLength={600} defaultValue={settings.hero_intro ?? ""} />
      </div>
      <div>
        <Label htmlFor="about_content">About page (Markdown)</Label>
        <Textarea
          id="about_content"
          name="about_content"
          rows={14}
          defaultValue={settings.about_content}
          className="font-mono"
          placeholder={"## About me\n\n## Interests\n\n## Skills\n\n## Learning journey\n\n## CTF achievements"}
        />
        <FieldHint>Introduction, interests, skills, learning journey and CTF achievements. Rendered with the safe Markdown pipeline.</FieldHint>
        <FieldError>{e.about_content}</FieldError>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        {LINKS.map((l) => (
          <div key={l.key}>
            <Label htmlFor={l.key}>{l.label}</Label>
            <Input id={l.key} name={l.key} type="url" defaultValue={(settings[l.key] as string | null) ?? ""} placeholder={l.placeholder} />
            <FieldError>{e[l.key]}</FieldError>
          </div>
        ))}
      </div>
      <Button type="submit" disabled={pending}>
        {pending ? "Saving…" : "Save settings"}
      </Button>
    </form>
  );
}

export function PasswordForm() {
  const [state, action, pending] = useActionState<ActionState, FormData>(changePassword, {});
  const e = state.fieldErrors ?? {};
  return (
    <form action={action} className="space-y-4">
      <FormMessage type="error">{state.error}</FormMessage>
      <FormMessage type="success">{state.ok ? state.message : undefined}</FormMessage>
      <div>
        <Label htmlFor="new-password">New password</Label>
        <Input id="new-password" name="password" type="password" autoComplete="new-password" minLength={12} required />
        <FieldError>{e.password}</FieldError>
      </div>
      <div>
        <Label htmlFor="confirm-password">Confirm password</Label>
        <Input id="confirm-password" name="confirm" type="password" autoComplete="new-password" required />
        <FieldError>{e.confirm}</FieldError>
      </div>
      <Button type="submit" variant="secondary" disabled={pending}>
        {pending ? "Updating…" : "Change password"}
      </Button>
    </form>
  );
}
