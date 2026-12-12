-- Ann Mmesoma website + CMS — run this once in Supabase: SQL Editor → New query → paste → Run.
-- Safe to re-run: it drops and recreates the policies.

-- ADMINS ------------------------------------------------------------------
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
-- nobody can read or change this table through the API; manage it in the SQL editor only

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- CONTENT TABLES -----------------------------------------------------------
create table if not exists public.site (
  key text primary key,
  data jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.services (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 120),
  description text default '',
  bullets text[] default '{}',
  icon text default 'design',
  position int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.steps (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 120),
  description text default '',
  note text default '',
  position int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(title) <= 160),
  summary text default '',
  tags text[] default '{}',
  image_url text default '',
  illustration text default '',
  link text default '',
  featured boolean not null default false,
  is_sample boolean not null default false,
  position int not null default 0,
  published boolean not null default true,
  created_at timestamptz not null default now()
);

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text unique not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  title text not null check (char_length(title) <= 200),
  excerpt text default '',
  cover_url text default '',
  body text default '',
  published boolean not null default false,
  published_at date not null default current_date,
  created_at timestamptz not null default now()
);

create table if not exists public.messages (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 120),
  email text not null check (char_length(email) <= 200 and email ~* '^[^@\s]+@[^@\s]+\.[^@\s]+$'),
  need text default '' check (char_length(need) <= 120),
  message text default '' check (char_length(message) <= 5000),
  read boolean not null default false,
  created_at timestamptz not null default now()
);

-- ROW LEVEL SECURITY -------------------------------------------------------
alter table public.site     enable row level security;
alter table public.services enable row level security;
alter table public.steps    enable row level security;
alter table public.projects enable row level security;
alter table public.posts    enable row level security;
alter table public.messages enable row level security;

do $$
declare t text;
begin
  foreach t in array array['site','services','steps','projects','posts','messages'] loop
    execute format('drop policy if exists "public read" on public.%I', t);
    execute format('drop policy if exists "admin write" on public.%I', t);
  end loop;
end $$;
drop policy if exists "anyone can send" on public.messages;

-- Everyone reads published content; only the admin sees drafts and writes.
create policy "public read" on public.site     for select using (true);
create policy "public read" on public.services for select using (published or public.is_admin());
create policy "public read" on public.steps    for select using (published or public.is_admin());
create policy "public read" on public.projects for select using (published or public.is_admin());
create policy "public read" on public.posts    for select using (published or public.is_admin());

create policy "admin write" on public.site     for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.services for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.steps    for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.projects for all to authenticated using (public.is_admin()) with check (public.is_admin());
create policy "admin write" on public.posts    for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- Messages: visitors can only send (never read); the admin reads, marks and deletes.
create policy "anyone can send" on public.messages for insert to anon, authenticated with check (read = false);
create policy "public read" on public.messages for select to authenticated using (public.is_admin());
create policy "admin write" on public.messages for all to authenticated using (public.is_admin()) with check (public.is_admin());

-- TABLE ACCESS --------------------------------------------------------------
-- Newer Supabase projects don't expose tables to the website by default.
-- These grants let the API reach the tables; the row level security policies
-- above still decide exactly who can read or change each row.
grant usage on schema public to anon, authenticated;
grant select on public.site, public.services, public.steps, public.projects, public.posts to anon, authenticated;
grant insert on public.messages to anon, authenticated;
grant select, insert, update, delete on public.site, public.services, public.steps, public.projects, public.posts, public.messages to authenticated;
-- public.admins gets no grants on purpose: it's only read inside is_admin().

-- IMAGE STORAGE ------------------------------------------------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('media', 'media', true, 5242880, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do update set public = true, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg','image/png','image/webp','image/gif'];

drop policy if exists "media admin insert" on storage.objects;
drop policy if exists "media admin update" on storage.objects;
drop policy if exists "media admin delete" on storage.objects;
create policy "media admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'media' and public.is_admin());
create policy "media admin update" on storage.objects for update to authenticated using (bucket_id = 'media' and public.is_admin());
create policy "media admin delete" on storage.objects for delete to authenticated using (bucket_id = 'media' and public.is_admin());
