-- Instalación manual heredada de Ownly; el esquema de referencia está en migrations/.
-- Para nuevos proyectos usa la CLI con `npm run db:push`; no ejecutes esto al iniciar la app.

create extension if not exists pgcrypto;

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 120),
  category text not null check (category in ('Vivienda', 'Luz', 'Agua', 'Gas', 'Internet', 'Suministros', 'Comida', 'Transporte', 'Salud', 'Ocio', 'Otros', 'Nómina')),
  amount numeric(12, 2) not null check (amount > 0),
  kind text not null check (kind in ('expense', 'income')),
  occurred_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.list_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  item_type text not null check (item_type in ('shopping', 'wish')),
  is_checked boolean not null default false,
  estimated_price numeric(12, 2) check (estimated_price is null or estimated_price >= 0),
  inventory_item_id uuid,
  purchase_quantity numeric(10, 2) not null default 1,
  created_at timestamptz not null default now()
);

create table if not exists public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(name) between 1 and 120),
  category text not null default 'Otros',
  quantity numeric(10, 2) not null default 0 check (quantity >= 0),
  unit text not null default 'unidad',
  min_quantity numeric(10, 2) not null default 1 check (min_quantity >= 0),
  location text not null default 'Despensa' check (location in ('Despensa', 'Nevera', 'Congelador', 'Baño', 'Limpieza', 'Otro')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.home_tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  category text not null default 'Otro' check (category in ('Limpieza', 'Mantenimiento', 'Compra', 'Personal', 'Otro')),
  due_date date,
  notes text not null default '',
  is_completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.list_items
  add column if not exists inventory_item_id uuid,
  add column if not exists purchase_quantity numeric(10, 2) not null default 1;

do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'list_items_inventory_item_id_fkey') then
    alter table public.list_items add constraint list_items_inventory_item_id_fkey
      foreign key (inventory_item_id) references public.inventory_items(id) on delete set null;
  end if;
end $$;

create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 160),
  description text not null default '',
  minutes integer check (minutes is null or minutes >= 0),
  servings integer check (servings is null or servings > 0),
  food_categories text[] not null default '{}',
  meal_types text[] not null default '{}',
  ingredients jsonb not null default '[]'::jsonb,
  steps jsonb not null default '[]'::jsonb,
  video_url text,
  is_favorite boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.homes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default 'Mi vivienda',
  address text not null default '',
  rent numeric(12, 2) not null default 0 check (rent >= 0),
  move_in date,
  notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.home_photos (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  storage_path text not null unique,
  caption text not null default '',
  created_at timestamptz not null default now()
);

alter table public.transactions enable row level security;
alter table public.list_items enable row level security;
alter table public.recipes enable row level security;
alter table public.homes enable row level security;
alter table public.home_photos enable row level security;
alter table public.inventory_items enable row level security;
alter table public.home_tasks enable row level security;

revoke all on public.transactions, public.list_items, public.recipes, public.homes, public.home_photos from anon;
grant select, insert, update, delete on public.transactions, public.list_items, public.recipes, public.homes, public.home_photos, public.inventory_items, public.home_tasks to authenticated;

drop policy if exists "users manage own transactions" on public.transactions;
create policy "users manage own transactions" on public.transactions for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own list items" on public.list_items;
create policy "users manage own list items" on public.list_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own inventory" on public.inventory_items;
create policy "users manage own inventory" on public.inventory_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own home tasks" on public.home_tasks;
create policy "users manage own home tasks" on public.home_tasks for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own recipes" on public.recipes;
create policy "users manage own recipes" on public.recipes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own home" on public.homes;
create policy "users manage own home" on public.homes for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own home photos" on public.home_photos;
create policy "users manage own home photos" on public.home_photos for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('home-photos', 'home-photos', false, 12582912, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "users read own home photos" on storage.objects;
create policy "users read own home photos" on storage.objects for select to authenticated
  using (bucket_id = 'home-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "users upload own home photos" on storage.objects;
create policy "users upload own home photos" on storage.objects for insert to authenticated
  with check (bucket_id = 'home-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "users update own home photos" on storage.objects;
create policy "users update own home photos" on storage.objects for update to authenticated
  using (bucket_id = 'home-photos' and (storage.foldername(name))[1] = (select auth.uid())::text)
  with check (bucket_id = 'home-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

drop policy if exists "users delete own home photos" on storage.objects;
create policy "users delete own home photos" on storage.objects for delete to authenticated
  using (bucket_id = 'home-photos' and (storage.foldername(name))[1] = (select auth.uid())::text);

create index if not exists transactions_user_date_idx on public.transactions (user_id, occurred_at desc);
create index if not exists list_items_user_created_idx on public.list_items (user_id, created_at desc);
create index if not exists recipes_user_created_idx on public.recipes (user_id, created_at desc);
create index if not exists home_photos_user_created_idx on public.home_photos (user_id, created_at desc);
create index if not exists inventory_items_user_name_idx on public.inventory_items (user_id, name);
create index if not exists home_tasks_user_due_date_idx on public.home_tasks (user_id, due_date);
create index if not exists list_items_inventory_item_idx on public.list_items (inventory_item_id);
