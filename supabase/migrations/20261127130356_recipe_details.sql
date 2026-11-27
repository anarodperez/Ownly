alter table public.recipes
  add column if not exists servings integer not null default 2 check (servings > 0),
  add column if not exists food_categories text[] not null default '{}',
  add column if not exists meal_types text[] not null default '{}',
  add column if not exists ingredients jsonb not null default '[]'::jsonb,
  add column if not exists steps jsonb not null default '[]'::jsonb;
