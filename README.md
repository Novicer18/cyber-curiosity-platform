# Cybersecurity Knowledge

> **Explore. Learn. Analyze. Secure.**

A full-stack personal cybersecurity knowledge platform: articles, CTF writeups, technical notes and tutorials. One administrator publishes; everyone else gets read-only access, enforced by the server **and** the database.

---

## Features

**Public site**
- Home page with hero, search, featured, latest posts, CTF writeups, popular categories, CTA. All content comes from the database.
- `/articles`, `/ctf-writeups`, `/notes`, `/tutorials`: full-text search (prefix matching), category and tag filters, newest/oldest sort, pagination, cover images, dates, reading time, excerpts.
- CTF filters by platform (Hack The Box, TryHackMe, PicoCTF, CTF competitions, other), challenge category and difficulty.
- `/search`: global search across all content types.
- Post pages with title, category, tags, author, published and updated dates, reading time, cover image, table of contents (active-section highlighting), syntax-highlighted code with copy buttons, spoilers for flags, callouts, previous/next post, related posts and share links.
- `/about`, editable from the admin area: introduction, skills, journey, CTF achievements and profile links.
- SEO: per-page metadata, canonical URLs, Open Graph and Twitter cards, JSON-LD `BlogPosting`/`TechArticle`, `sitemap.xml`, `robots.txt`, generated OG image.
- Responsive and accessible: mobile menu, skip link, semantic HTML, focus styles, reduced-motion support, horizontally scrolling code blocks and tables.

**Admin (`/admin`)**
- Overview with total, published, draft and archived post counts, plus categories, media, recent posts and shortcuts.
- Post CRUD for all four content types. Workflow: **Draft → Published → Archived**.
- Editor with title, auto slug, Markdown toolbar, Write/Split/Preview live preview, content templates (including a full CTF writeup template), spoiler/callout insertion, image insert from the media library, cover image, category, tags (created on the fly), excerpt, SEO title and description, featured flag, CTF metadata, Ctrl/⌘+S save, and an unsaved-changes guard.
- Draft preview, quick publish/unpublish from the post list, and deletion that requires typing `DELETE`.
- Categories and tags management, a media library (upload, copy URL/Markdown, in-use detection, delete), site settings and password change.

## Technology stack

| Layer | Choice |
| --- | --- |
| Framework | Next.js 16 (App Router, Server Components, Server Actions, `proxy.ts`) |
| UI | React 19, TypeScript, Tailwind CSS v4, Lucide icons |
| Backend | Supabase (PostgreSQL, Auth, Storage) via `@supabase/ssr` |
| Content | Markdown + GFM, `react-markdown`, `rehype-sanitize`, `rehype-highlight`, safe directives |
| Validation | Zod |
| Tests | Vitest (unit + DB integration), Playwright (E2E, desktop + mobile) |
| Hosting | Vercel + hosted Supabase |

## Architecture

```
Browser ──► Next.js on Vercel
             ├─ proxy.ts            refreshes the Supabase session for /admin and /login only
             ├─ Public pages        cookie-less client using the publishable key → always the `anon` role
             ├─ Admin pages         session client → getUser() + profiles.role = 'admin' check
             └─ Server Actions      requireAdmin() on every mutation, Zod validation
                         │
                         ▼
             Supabase  ── PostgreSQL with Row Level Security on every table
                       ── Auth (public sign-up disabled, single admin)
                       ── Storage bucket "media" (public read, admin-only write, image MIME allow-list)
```

Authorization is enforced at three independent layers:
1. **Proxy**: optimistic redirect of anonymous `/admin` requests.
2. **Server**: `requireAdminPage()` in the admin layout and pages, and `requireAdmin()` in every server action.
3. **Database**: RLS policies built on `public.is_admin()`. Even a stolen publishable key or a replayed server action cannot read drafts or write anything.

Public pages never use cookies, so they can only ever show what RLS allows anonymous visitors to see, even while you are logged in.

## Project structure

```
src/
├─ app/
│  ├─ (public)/            home, articles, ctf-writeups, notes, tutorials, about, search (+ [slug] pages)
│  ├─ admin/               protected dashboard: posts, categories, tags, media, settings
│  ├─ login/               administrator login (no registration route exists)
│  ├─ sitemap.ts robots.ts opengraph-image.tsx not-found.tsx error.tsx
│  └─ globals.css          design tokens, prose, code and syntax-highlighting styles
├─ components/
│  ├─ ui/                  Button, Badge, form fields, Pagination, EmptyState, CoverImage…
│  ├─ layout/              header, mobile nav, footer, logo
│  ├─ posts/               cards, filters, TOC, share links, listing/detail templates
│  ├─ markdown/            safe Markdown renderer + code block
│  └─ admin/               sidebar, editor, media picker, tag input, dialogs, forms
├─ lib/
│  ├─ supabase/            public, server (session), browser clients, proxy session helper
│  ├─ auth/                requireAdmin / requireAdminPage
│  ├─ actions/             server actions: auth, posts, taxonomy, media, settings
│  ├─ data/                read queries (public + admin)
│  ├─ validation/          Zod schemas, upload magic-byte validation
│  ├─ markdown/            directives (spoilers/callouts), sanitize schema, TOC extraction
│  └─ constants, utils, search, rate-limit, templates
├─ types/                  generated database types + content types
└─ proxy.ts
supabase/
├─ migrations/             schema, RLS, storage bucket and policies, default categories
├─ seed.sql                clearly labelled demo content (local only)
├─ demo/remove-demo-content.sql
└─ admin/promote-admin.sql
scripts/                   verify-supabase.ts, create-admin.ts
tests/                     unit/, integration/, e2e/
```

## Prerequisites

- Node.js 22+ (developed on Node 24)
- A hosted Supabase project
- Optional: Docker, only if you want to run the automated integration/E2E suites against a disposable local stack

## Installation

```bash
npm install
cp .env.example .env.local   # then fill in the values
```

## Environment variables

| Variable | Where | Purpose |
| --- | --- | --- |
| `NEXT_PUBLIC_SITE_URL` | app | Public URL, e.g. `https://your-domain.com` (canonical URLs, sitemap, OG) |
| `NEXT_PUBLIC_SUPABASE_URL` | app | `https://<project-ref>.supabase.co` |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | app | Publishable key (`sb_publishable_…`). Safe in the browser because of RLS. The legacy `NEXT_PUBLIC_SUPABASE_ANON_KEY` is also accepted. |
| `SUPABASE_SECRET_KEY` | **CLI only, optional** | Used only by `npm run create-admin`. Bypasses RLS: never prefix with `NEXT_PUBLIC_`, never add to Vercel, delete it after use. |

The application never imports a secret or service-role key.

## Supabase setup (hosted)

### 1. Lock down authentication
Dashboard → **Authentication → Sign In / Providers**:
- Turn **off** "Allow new users to sign up".
- Keep the Email provider enabled (needed for your own login).
- Optional: set the minimum password length to 12 or more.

Dashboard → **Authentication → URL Configuration**: set **Site URL** to your production URL.

### 2. Apply migrations to your hosted project

**Option A: Supabase CLI (recommended)**
```bash
npx supabase login                               # opens the browser for an access token
npx supabase link --project-ref <project-ref>    # asks for your database password
npx supabase db push                             # applies supabase/migrations/*
npm run db:types                                 # optional: regenerate src/types/database.ts
```

**Option B: SQL Editor.** Paste and run, in order:
1. `supabase/migrations/20261220000001_initial_schema.sql`
2. `supabase/migrations/20261220000002_default_categories.sql`

The migrations create the tables, constraints, indexes, full-text search, triggers, the `is_admin()` function, every RLS policy, the `media` storage bucket (public read; PNG/JPEG/WebP/GIF/AVIF only; 5 MB limit) and its storage policies. Your hosted project gets **no demo content**. `seed.sql` is only used by local stacks.

### 3. Create the administrator account

**Option A: no secret key needed (recommended)**
1. Dashboard → **Authentication → Users → Add user → Create new user**. Enter your email and a strong password, and tick *Auto Confirm User*.
2. Dashboard → **SQL Editor**: run `supabase/admin/promote-admin.sql` with your email.

**Option B: script**
```bash
SUPABASE_SECRET_KEY=sb_secret_... npm run create-admin   # prompts for email and password (hidden)
```

Only one administrator can exist (a unique index enforces it). New users always get the `reader` role and cannot write anything.

### 4. Verify connectivity and RLS
```bash
npm run verify:supabase            # anonymous checks: schema, RLS, storage, sign-up setting
npm run verify:supabase -- --admin # also signs in as admin and runs a draft → publish → delete check
```
The verifier sends write *probes* that RLS must reject (anonymous insert/update/delete/upload). With `--admin` it creates one temporary draft and deletes it again. Run it before publishing real content.

## Local development

```bash
npm run dev      # http://localhost:3000 (uses your hosted project from .env.local)
```
Log in at **`/login`**. There is deliberately no link to it on the public site.

Running `npx supabase start` is **not** required for normal development.

## Testing

```bash
npm run typecheck
npm run lint
npm test                    # unit tests (sanitization/XSS, validation, uploads, search, rate limiting)
```

The integration and E2E suites create and delete users and content, so they **refuse to run against anything except a local Supabase stack**:

```bash
npx supabase start          # disposable local stack (Docker); applies migrations + demo seed
npx supabase status         # shows the local publishable/secret keys

# DB-level RLS tests
SUPABASE_TEST_URL=http://127.0.0.1:54321 \
SUPABASE_TEST_PUBLISHABLE_KEY=<local publishable> \
SUPABASE_TEST_SECRET_KEY=<local secret> npm test

# E2E (desktop + mobile)
export NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321 NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<local publishable>
SUPABASE_SECRET_KEY=<local secret> ADMIN_EMAIL=admin@local.test ADMIN_PASSWORD='Local-Test-Passw0rd!' npm run create-admin
npm run build
E2E_ADMIN_EMAIL=admin@local.test E2E_ADMIN_PASSWORD='Local-Test-Passw0rd!' npm run test:e2e
```

Coverage includes: public pages, search and filters, CTF filters, the post page (TOC, highlighting, spoilers, SEO tags, JSON-LD), draft privacy (direct URL and sitemap), admin redirects, the absence of registration routes, security headers, login failure, create/preview/publish/edit/unpublish/delete, quick publish, categories and tags CRUD, image upload with rejection of disguised files, settings → About page, logout, a replayed server action without a session, the mobile menu, viewport overflow and the mobile admin drawer.

## Deployment (Vercel)

1. Push the repository to GitHub (`.env.local` is git-ignored).
2. Import it in Vercel (framework preset: Next.js).
3. Add environment variables for Production and Preview: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`. **Do not** add a secret key.
4. Apply the migrations to the hosted project **before** the first deploy. The build pre-renders the home and About pages and the sitemap, so the tables must exist.
5. In Supabase → Authentication → URL Configuration, set the Site URL to your Vercel domain.
6. Optional: add a Vercel WAF rate-limit rule for `POST /login`.

## Demo content

`supabase/seed.sql` (local stacks only) adds five posts titled **[Demo]** plus one private draft, all flagged `is_demo = true`. The Hack The Box writeup describes a *fictional* machine and is not a real achievement. To remove demo content from any database, run `supabase/demo/remove-demo-content.sql`.

## Security considerations

- **RLS on every table.** Visitors read only `status = 'published' AND published_at <= now()`. Drafts, archived and future-dated posts, and their tag links, are invisible. Media metadata and profiles are private. Anonymous write privileges are revoked at the grant level as well as by policy.
- **Single admin.** A unique partial index allows one admin. Users cannot change their own role (column-level grants allow updating only `display_name`, and only for the admin).
- **No public registration.** Sign-up is disabled in Supabase, and the login action signs out and rejects any non-admin account.
- **Sessions.** `@supabase/ssr` HTTP cookies are refreshed in `proxy.ts`. Admin checks use `auth.getUser()`, which validates with the Auth server. Admin responses are sent with `Cache-Control: private, no-store`.
- **Stored-XSS prevention.** Raw HTML in Markdown is never parsed (`skipHtml`). Output passes an allow-list sanitizer that strips scripts, event handlers, iframes, styles and `javascript:`/`data:` URLs. The "MDX" format supports only safe directives (`:::spoiler`, `:::note`…), and JSX is never executed. JSON-LD is escaped.
- **Uploads.** Real type detection from magic bytes (the client MIME type and extension are ignored), image allow-list (no SVG), a 4 MB app limit plus a 5 MB bucket limit, random server-generated paths, and admin-only storage policies.
- **Input validation.** Zod validates every action. Search input is reduced to alphanumeric tokens before reaching `tsquery`. Login `next` redirects are restricted to `/admin` paths.
- **Rate limiting.** Login is limited to 5 attempts per IP+email and 20 per IP per 15 minutes, in memory per instance; Supabase Auth adds its own limits. Use the Vercel WAF for a global limit.
- **Headers.** CSP (`frame-ancestors 'none'`, `object-src 'none'`, `form-action 'self'`…), HSTS, `X-Frame-Options`, `nosniff`, Referrer-Policy, Permissions-Policy. `X-Powered-By` is removed and `/admin` is `noindex`.
- **Errors.** Generic messages to users. Database error details are never rendered.
- **Known trade-off.** The CSP allows `'unsafe-inline'` scripts because Next.js injects inline bootstrap scripts without a nonce setup. User content is sanitized independently of the CSP.
