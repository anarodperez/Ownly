alter table public.list_items
  add column if not exists inventory_item_id uuid,
  add column if not exists purchase_quantity numeric(10, 2) not null default 1;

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

alter table public.list_items
  add constraint list_items_inventory_item_id_fkey
  foreign key (inventory_item_id) references public.inventory_items(id) on delete set null;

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

alter table public.inventory_items enable row level security;
alter table public.home_tasks enable row level security;

grant select, insert, update, delete on public.inventory_items, public.home_tasks to authenticated;

drop policy if exists "users manage own inventory" on public.inventory_items;
create policy "users manage own inventory" on public.inventory_items for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "users manage own home tasks" on public.home_tasks;
create policy "users manage own home tasks" on public.home_tasks for all to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create index if not exists inventory_items_user_name_idx on public.inventory_items (user_id, name);
create index if not exists home_tasks_user_due_date_idx on public.home_tasks (user_id, due_date);
create index if not exists list_items_inventory_item_idx on public.list_items (inventory_item_id);
