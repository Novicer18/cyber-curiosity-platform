-- Removes all demonstration content created by supabase/seed.sql.
-- Run in the Supabase SQL editor (or psql) before going to production.
begin;

delete from public.posts where is_demo = true;

-- Remove tags that are no longer attached to any post.
delete from public.tags t
where not exists (select 1 from public.post_tags pt where pt.tag_id = t.id);

commit;
