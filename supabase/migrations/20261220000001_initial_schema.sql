-- =============================================================================
-- Cybersecurity Knowledge — initial schema
-- Tables, constraints, indexes, triggers, Row Level Security and storage.
-- =============================================================================

-- -----------------------------------------------------------------------------
-- Enumerated types
-- -----------------------------------------------------------------------------
create type public.post_status as enum ('draft', 'published', 'archived');
create type public.post_type as enum ('article', 'ctf_writeup', 'note', 'tutorial');
create type public.content_format as enum ('markdown', 'mdx');
create type public.ctf_difficulty as enum ('easy', 'medium', 'hard', 'insane');

-- -----------------------------------------------------------------------------
-- Generic updated_at trigger
-- -----------------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- -----------------------------------------------------------------------------
-- profiles (1:1 with auth.users)
-- -----------------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  display_name text check (char_length(display_name) <= 80),
  role text not null default 'reader' check (role in ('admin', 'reader')),
  created_at timestamptz not null default now()
);

-- Exactly one administrator may exist.
create unique index profiles_single_admin_idx on public.profiles ((true)) where role = 'admin';

-- Create a profile automatically for every new auth user. New users are never
-- admins; promotion happens only via the service-role setup script / SQL.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email)
  values (new.id, coalesce(new.email, ''));
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- is_admin(): the single source of truth for authorization in RLS policies.
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles
    where id = (select auth.uid()) and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public;
grant execute on function public.is_admin() to anon, authenticated;

-- -----------------------------------------------------------------------------
-- categories
-- -----------------------------------------------------------------------------
create table public.categories (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 60),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  description text check (char_length(description) <= 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger categories_updated_at before update on public.categories
  for each row execute function public.set_updated_at();

-- -----------------------------------------------------------------------------
-- tags
-- -----------------------------------------------------------------------------
create table public.tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 40),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 60),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- posts
-- -----------------------------------------------------------------------------
create table public.posts (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) between 1 and 200),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 120),
  excerpt text check (char_length(excerpt) <= 500),
  content text not null default '' check (char_length(content) <= 200000),
  content_format public.content_format not null default 'markdown',
  post_type public.post_type not null default 'article',
  category_id uuid references public.categories (id) on delete set null,
  author_id uuid references public.profiles (id) on delete set null,
  cover_image text check (cover_image is null or cover_image ~ '^https?://'),
  status public.post_status not null default 'draft',
  featured boolean not null default false,
  seo_title text check (char_length(seo_title) <= 70),
  seo_description text check (char_length(seo_description) <= 170),
  reading_time integer not null default 1 check (reading_time >= 1),
  -- CTF writeup metadata (only meaningful when post_type = 'ctf_writeup')
  ctf_platform text check (ctf_platform in ('hackthebox', 'tryhackme', 'picoctf', 'ctf_competition', 'other')),
  ctf_category text check (ctf_category in ('web', 'cryptography', 'forensics', 'reverse_engineering', 'pwn', 'steganography', 'osint', 'misc')),
  ctf_difficulty public.ctf_difficulty,
  -- Marks demonstration content so it can be removed before production.
  is_demo boolean not null default false,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  search_vector tsvector generated always as (
    setweight(to_tsvector('english'::regconfig, coalesce(title, '')), 'A') ||
    setweight(to_tsvector('english'::regconfig, coalesce(excerpt, '')), 'B') ||
    setweight(to_tsvector('english'::regconfig, coalesce(content, '')), 'C')
  ) stored,
  constraint posts_published_requires_date check (status <> 'published' or published_at is not null)
);

create index posts_public_listing_idx on public.posts (post_type, status, published_at desc);
create index posts_status_published_idx on public.posts (status, published_at desc);
create index posts_category_idx on public.posts (category_id);
create index posts_featured_idx on public.posts (featured) where featured;
create index posts_search_idx on public.posts using gin (search_vector);

create trigger posts_updated_at before update on public.posts
  for each row execute function public.set_updated_at();

-- Stamp published_at the first time a post is published.
create or replace function public.set_published_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;
  return new;
end;
$$;

create trigger posts_set_published_at before insert or update on public.posts
  for each row execute function public.set_published_at();

-- -----------------------------------------------------------------------------
-- post_tags (many-to-many)
-- -----------------------------------------------------------------------------
create table public.post_tags (
  post_id uuid not null references public.posts (id) on delete cascade,
  tag_id uuid not null references public.tags (id) on delete cascade,
  primary key (post_id, tag_id)
);

create index post_tags_tag_idx on public.post_tags (tag_id);

-- -----------------------------------------------------------------------------
-- media (metadata for objects in the "media" storage bucket)
-- -----------------------------------------------------------------------------
create table public.media (
  id uuid primary key default gen_random_uuid(),
  file_name text not null check (char_length(file_name) <= 255),
  file_path text not null unique,
  file_type text not null check (file_type in ('image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif')),
  file_size integer not null check (file_size > 0 and file_size <= 5242880),
  alt_text text check (char_length(alt_text) <= 300),
  uploaded_by uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);

create index media_created_idx on public.media (created_at desc);

-- -----------------------------------------------------------------------------
-- site_settings (single row: editable About page and profile links)
-- -----------------------------------------------------------------------------
create table public.site_settings (
  id smallint primary key default 1 check (id = 1),
  author_name text not null default 'Site Owner' check (char_length(author_name) <= 80),
  hero_intro text check (char_length(hero_intro) <= 600),
  about_content text not null default '' check (char_length(about_content) <= 50000),
  github_url text check (github_url is null or github_url ~ '^https://'),
  linkedin_url text check (linkedin_url is null or linkedin_url ~ '^https://'),
  twitter_url text check (twitter_url is null or twitter_url ~ '^https://'),
  hackthebox_url text check (hackthebox_url is null or hackthebox_url ~ '^https://'),
  tryhackme_url text check (tryhackme_url is null or tryhackme_url ~ '^https://'),
  website_url text check (website_url is null or website_url ~ '^https://'),
  contact_email text check (contact_email is null or contact_email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  updated_at timestamptz not null default now()
);

create trigger site_settings_updated_at before update on public.site_settings
  for each row execute function public.set_updated_at();

insert into public.site_settings (id, author_name, hero_intro, about_content)
values (
  1,
  'Site Owner',
  'A personal knowledge base of cybersecurity articles, CTF writeups, technical notes and tutorials.',
  E'## Hello\n\nThis page is editable from **Admin → Settings**. Introduce yourself, your interests, skills and learning journey here.'
);

-- -----------------------------------------------------------------------------
-- category_stats view (security_invoker => RLS of the caller applies)
-- -----------------------------------------------------------------------------
create view public.category_stats
with (security_invoker = true)
as
select
  c.id,
  c.name,
  c.slug,
  c.description,
  count(p.id)::integer as post_count
from public.categories c
left join public.posts p on p.category_id = c.id
group by c.id;

-- =============================================================================
-- Row Level Security
-- =============================================================================
alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tags enable row level security;
alter table public.posts enable row level security;
alter table public.post_tags enable row level security;
alter table public.media enable row level security;
alter table public.site_settings enable row level security;

-- Defense in depth: anonymous visitors never get write privileges at all,
-- independent of policies.
revoke insert, update, delete, truncate on all tables in schema public from anon;

-- profiles: a user may read only their own profile. Only the display name is
-- updatable (column-level grant), and only by the admin on their own row.
create policy "profiles: read own" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "profiles: admin updates own" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and (select public.is_admin()))
  with check (id = (select auth.uid()));
revoke insert, update, delete on public.profiles from authenticated;
grant update (display_name) on public.profiles to authenticated;

-- categories / tags: public read, admin write
create policy "categories: public read" on public.categories
  for select to anon, authenticated using (true);
create policy "categories: admin insert" on public.categories
  for insert to authenticated with check ((select public.is_admin()));
create policy "categories: admin update" on public.categories
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "categories: admin delete" on public.categories
  for delete to authenticated using ((select public.is_admin()));

create policy "tags: public read" on public.tags
  for select to anon, authenticated using (true);
create policy "tags: admin insert" on public.tags
  for insert to authenticated with check ((select public.is_admin()));
create policy "tags: admin update" on public.tags
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "tags: admin delete" on public.tags
  for delete to authenticated using ((select public.is_admin()));

-- posts: everyone may read published posts whose publish date has passed;
-- the admin may read everything. Only the admin may write.
create policy "posts: public read published" on public.posts
  for select to anon, authenticated
  using (status = 'published' and published_at <= now());
create policy "posts: admin read all" on public.posts
  for select to authenticated using ((select public.is_admin()));
create policy "posts: admin insert" on public.posts
  for insert to authenticated with check ((select public.is_admin()));
create policy "posts: admin update" on public.posts
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));
create policy "posts: admin delete" on public.posts
  for delete to authenticated using ((select public.is_admin()));

-- post_tags: visible only when the parent post is visible to the caller
-- (the subquery is itself subject to posts RLS).
create policy "post_tags: read when post visible" on public.post_tags
  for select to anon, authenticated
  using (exists (select 1 from public.posts p where p.id = post_id));
create policy "post_tags: admin insert" on public.post_tags
  for insert to authenticated with check ((select public.is_admin()));
create policy "post_tags: admin delete" on public.post_tags
  for delete to authenticated using ((select public.is_admin()));

-- media: admin only (public images are served from the public bucket URL)
create policy "media: admin all" on public.media
  for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- site_settings: public read, admin update
create policy "site_settings: public read" on public.site_settings
  for select to anon, authenticated using (true);
create policy "site_settings: admin update" on public.site_settings
  for update to authenticated using ((select public.is_admin())) with check ((select public.is_admin()));

-- =============================================================================
-- Storage: public-read "media" bucket, images only, 5 MB max, admin writes
-- SVG is intentionally excluded (it can carry scripts).
-- =============================================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'media',
  'media',
  true,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'image/avif']
)
on conflict (id) do update set
  public = excluded.public,
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

create policy "media bucket: admin read" on storage.objects
  for select to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
create policy "media bucket: admin insert" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media bucket: admin update" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (select public.is_admin()))
  with check (bucket_id = 'media' and (select public.is_admin()));
create policy "media bucket: admin delete" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (select public.is_admin()));
