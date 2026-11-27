-- عنبر: قاعدة البيانات. انسخ الملف كله والصقه في Supabase ← SQL Editor ← Run.
-- آمن إنك تشغله أكتر من مرة.

create extension if not exists pgcrypto;

-- المزرعة
create table if not exists public.farms (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 80),
  gov text,
  area text,
  owner_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  invite_code text not null unique default upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6)),
  created_at timestamptz not null default now()
);

-- الناس اللي في المزرعة
create table if not exists public.members (
  farm_id uuid not null references public.farms(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'worker' check (role in ('owner', 'worker')),
  name text,
  can_money boolean not null default false,
  created_at timestamptz not null default now(),
  primary key (farm_id, user_id)
);
create index if not exists members_user_idx on public.members(user_id);

-- الدورات: كل دورة ملف JSON كامل
create table if not exists public.rounds (
  id text primary key,
  farm_id uuid not null references public.farms(id) on delete cascade,
  data jsonb not null,
  updated_at timestamptz not null default now(),
  updated_by uuid default auth.uid()
);
create index if not exists rounds_farm_idx on public.rounds(farm_id);

-- دوال مساعدة (security definer عشان ما تدخلش في لفة مع الـ RLS)
create or replace function public.is_member(f uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where farm_id = f and user_id = auth.uid());
$$;
create or replace function public.is_owner(f uuid) returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from members where farm_id = f and user_id = auth.uid() and role = 'owner');
$$;

-- صاحب المزرعة بيتضاف عضو لوحده
create or replace function public.add_owner() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into members (farm_id, user_id, role, can_money, name)
  values (new.id, new.owner_id, 'owner', true,
          coalesce((select raw_user_meta_data->>'full_name' from auth.users where id = new.owner_id), null))
  on conflict do nothing;
  return new;
end $$;
drop trigger if exists farms_add_owner on public.farms;
create trigger farms_add_owner after insert on public.farms for each row execute function public.add_owner();

-- الانضمام بكود
create or replace function public.join_farm(code text, member_name text default null) returns uuid
language plpgsql security definer set search_path = public as $$
declare f uuid;
begin
  if auth.uid() is null then raise exception 'not signed in'; end if;
  select id into f from farms where invite_code = upper(trim(code));
  if f is null then raise exception 'wrong code'; end if;
  insert into members (farm_id, user_id, role, name) values (f, auth.uid(), 'worker', nullif(trim(member_name), ''))
  on conflict (farm_id, user_id) do nothing;
  return f;
end $$;

-- كود جديد (لو القديم اتسرب)
create or replace function public.new_invite_code(f uuid) returns text
language plpgsql security definer set search_path = public as $$
declare c text := upper(substr(encode(gen_random_bytes(6), 'hex'), 1, 6));
begin
  if not is_owner(f) then raise exception 'owner only'; end if;
  update farms set invite_code = c where id = f;
  return c;
end $$;

-- ختم وقت التعديل
create or replace function public.touch_round() returns trigger
language plpgsql as $$
begin new.updated_at := now(); new.updated_by := auth.uid(); return new; end $$;
drop trigger if exists rounds_touch on public.rounds;
create trigger rounds_touch before insert or update on public.rounds for each row execute function public.touch_round();

-- الصلاحيات
alter table public.farms enable row level security;
alter table public.members enable row level security;
alter table public.rounds enable row level security;

drop policy if exists farms_read on public.farms;
create policy farms_read on public.farms for select using (public.is_member(id) or owner_id = auth.uid());
drop policy if exists farms_create on public.farms;
create policy farms_create on public.farms for insert with check (owner_id = auth.uid());
drop policy if exists farms_edit on public.farms;
create policy farms_edit on public.farms for update using (public.is_owner(id)) with check (public.is_owner(id));
drop policy if exists farms_delete on public.farms;
create policy farms_delete on public.farms for delete using (public.is_owner(id));

drop policy if exists members_read on public.members;
create policy members_read on public.members for select using (public.is_member(farm_id));
drop policy if exists members_edit on public.members;
create policy members_edit on public.members for update using (public.is_owner(farm_id)) with check (public.is_owner(farm_id));
drop policy if exists members_leave on public.members;
create policy members_leave on public.members for delete using (
  (public.is_owner(farm_id) and role <> 'owner') or (user_id = auth.uid() and role <> 'owner')
);

drop policy if exists rounds_all on public.rounds;
drop policy if exists rounds_read on public.rounds;
create policy rounds_read on public.rounds for select using (public.is_member(farm_id));
drop policy if exists rounds_add on public.rounds;
create policy rounds_add on public.rounds for insert with check (public.is_member(farm_id));
drop policy if exists rounds_edit on public.rounds;
create policy rounds_edit on public.rounds for update using (public.is_member(farm_id)) with check (public.is_member(farm_id));
drop policy if exists rounds_delete on public.rounds;
create policy rounds_delete on public.rounds for delete using (public.is_owner(farm_id));

-- العضو يقدر يغير اسمه بس
create or replace function public.set_my_name(f uuid, member_name text) returns void
language sql security definer set search_path = public as $$
  update members set name = nullif(trim(member_name), '') where farm_id = f and user_id = auth.uid();
$$;

grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.farms, public.members, public.rounds to authenticated;
grant execute on function public.join_farm(text, text), public.new_invite_code(uuid), public.set_my_name(uuid, text) to authenticated;

-- ===== التنبيهات (اتضافت بعد الأول؛ آمن تشغّل الملف كله تاني) =====
alter table public.members add column if not exists phone text;
alter table public.members add column if not exists alerts boolean not null default true;

-- إشعارات الموبايل
create table if not exists public.push_subs (
  endpoint text primary key,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  keys jsonb not null,
  created_at timestamptz not null default now()
);
create index if not exists push_subs_user_idx on public.push_subs(user_id);
alter table public.push_subs enable row level security;
drop policy if exists push_own on public.push_subs;
create policy push_own on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
grant select, insert, update, delete on public.push_subs to authenticated;

-- سجل الرسايل اللي اتبعتت (عشان ما نبعتش نفس التنبيه مرتين)
create table if not exists public.sent_alerts (
  key text primary key,
  farm_id uuid references public.farms(id) on delete cascade,
  created_at timestamptz not null default now()
);
alter table public.sent_alerts enable row level security;
-- مفيش policies: السيرفر بس (بمفتاح service role) بيكتب ويقرا هنا

create or replace function public.set_my_alerts(f uuid, member_phone text, on_off boolean) returns void
language sql security definer set search_path = public as $$
  update members set phone = nullif(regexp_replace(coalesce(member_phone, ''), '\D', '', 'g'), ''), alerts = on_off
  where farm_id = f and user_id = auth.uid();
$$;
grant execute on function public.set_my_alerts(uuid, text, boolean) to authenticated;

-- ===== المقالات (ملخصات الأبحاث) =====
create table if not exists public.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);
alter table public.admins enable row level security;
-- مفيش policies: محدش يقرا أو يكتب هنا من الموقع. بتضيف نفسك من SQL Editor بس.

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from admins where user_id = auth.uid());
$$;
grant execute on function public.is_admin() to anon, authenticated;

create table if not exists public.posts (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique check (slug ~ '^[a-z0-9-]{3,80}$'),
  title text not null check (char_length(title) between 3 and 160),
  summary text not null default '',
  body text not null default '',
  takeaways text[] not null default '{}',
  tags text[] not null default '{}',
  source_title text,
  source_journal text,
  source_year int,
  source_url text check (source_url is null or source_url ~ '^https?://'),
  status text not null default 'draft' check (status in ('draft', 'published')),
  published_at timestamptz,
  author_id uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists posts_pub_idx on public.posts(status, published_at desc);

create or replace function public.touch_post() returns trigger
language plpgsql as $$
begin
  new.updated_at := now();
  if new.status = 'published' and new.published_at is null then new.published_at := now(); end if;
  return new;
end $$;
drop trigger if exists posts_touch on public.posts;
create trigger posts_touch before insert or update on public.posts for each row execute function public.touch_post();

alter table public.posts enable row level security;
drop policy if exists posts_public_read on public.posts;
create policy posts_public_read on public.posts for select using (status = 'published' or public.is_admin());
drop policy if exists posts_admin_write on public.posts;
create policy posts_admin_write on public.posts for insert with check (public.is_admin());
drop policy if exists posts_admin_edit on public.posts;
create policy posts_admin_edit on public.posts for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists posts_admin_delete on public.posts;
create policy posts_admin_delete on public.posts for delete using (public.is_admin());
grant select on public.posts to anon, authenticated;
grant insert, update, delete on public.posts to authenticated;

-- ===== برامج التحصين اللي الأدمن بيضيفها =====
create table if not exists public.custom_programs (
  id text primary key check (id ~ '^c-[a-z0-9-]{3,60}$'),
  kind text not null default 'broiler' check (kind in ('broiler', 'layer')),
  name text not null check (char_length(name) between 3 and 120),
  "when" text not null default '',
  source text not null default '',
  source_url text check (source_url is null or source_url ~ '^https?://'),
  items jsonb not null default '[]' check (jsonb_typeof(items) = 'array'),
  published boolean not null default false,
  author_id uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now()
);
create or replace function public.touch_program() returns trigger
language plpgsql as $$ begin new.updated_at := now(); return new; end $$;
drop trigger if exists programs_touch on public.custom_programs;
create trigger programs_touch before insert or update on public.custom_programs for each row execute function public.touch_program();

alter table public.custom_programs enable row level security;
drop policy if exists programs_read on public.custom_programs;
create policy programs_read on public.custom_programs for select using (published or public.is_admin());
drop policy if exists programs_add on public.custom_programs;
create policy programs_add on public.custom_programs for insert with check (public.is_admin());
drop policy if exists programs_edit on public.custom_programs;
create policy programs_edit on public.custom_programs for update using (public.is_admin()) with check (public.is_admin());
drop policy if exists programs_delete on public.custom_programs;
create policy programs_delete on public.custom_programs for delete using (public.is_admin());
grant select on public.custom_programs to anon, authenticated;
grant insert, update, delete on public.custom_programs to authenticated;
