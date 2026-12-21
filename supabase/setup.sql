-- Run this script in the Supabase SQL Editor once (safe to rerun).
begin;

create table if not exists public.portfolio_admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.portfolio_admins enable row level security;
revoke all on public.portfolio_admins from anon, authenticated;
grant select on public.portfolio_admins to authenticated;
drop policy if exists "Admins can check their own membership" on public.portfolio_admins;
create policy "Admins can check their own membership" on public.portfolio_admins
  for select to authenticated using (user_id = (select auth.uid()));

create or replace function public.is_portfolio_admin()
returns boolean language sql stable security definer
set search_path = '' as $$
  select exists(select 1 from public.portfolio_admins where user_id = (select auth.uid()));
$$;
revoke all on function public.is_portfolio_admin() from public;
grant execute on function public.is_portfolio_admin() to authenticated;

create table if not exists public.portfolio_content (
  id text primary key check (id = 'main'),
  content jsonb not null check (jsonb_typeof(content) = 'object'),
  version integer not null default 1,
  updated_at timestamptz not null default now()
);
alter table public.portfolio_content enable row level security;
revoke all on public.portfolio_content from anon, authenticated;
grant select on public.portfolio_content to anon, authenticated;
grant insert, update on public.portfolio_content to authenticated;
drop policy if exists "Public can read published portfolio" on public.portfolio_content;
create policy "Public can read published portfolio" on public.portfolio_content for select to anon, authenticated using (true);
drop policy if exists "Admins can create portfolio" on public.portfolio_content;
create policy "Admins can create portfolio" on public.portfolio_content for insert to authenticated with check ((select public.is_portfolio_admin()));
drop policy if exists "Admins can publish portfolio" on public.portfolio_content;
create policy "Admins can publish portfolio" on public.portfolio_content for update to authenticated
  using ((select public.is_portfolio_admin())) with check ((select public.is_portfolio_admin()));

create or replace function public.portfolio_revision()
returns trigger language plpgsql set search_path = '' as $$
begin
  new.version := old.version + 1;
  new.updated_at := now();
  return new;
end;
$$;
drop trigger if exists portfolio_revision on public.portfolio_content;
create trigger portfolio_revision before update on public.portfolio_content for each row execute function public.portfolio_revision();

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('portfolio-media', 'portfolio-media', true, 10485760,
  array['image/jpeg','image/png','image/webp','application/pdf'])
on conflict (id) do update set public = true, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Portfolio admin upload" on storage.objects;
create policy "Portfolio admin upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()));
drop policy if exists "Portfolio admin read media" on storage.objects;
create policy "Portfolio admin read media" on storage.objects for select to authenticated
  using (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()));
drop policy if exists "Portfolio admin delete media" on storage.objects;
create policy "Portfolio admin delete media" on storage.objects for delete to authenticated
  using (bucket_id = 'portfolio-media' and (select public.is_portfolio_admin()));
commit;

-- NEXT: Create an admin user in Authentication > Users > Add user.
-- Then replace the email below and run ONLY this separate statement:
-- insert into public.portfolio_admins (user_id)
-- select id from auth.users where email = 'YOUR_ADMIN_EMAIL'
-- on conflict do nothing;
