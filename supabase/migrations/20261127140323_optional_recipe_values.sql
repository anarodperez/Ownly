alter table public.recipes
  alter column minutes drop not null,
  alter column minutes drop default,
  alter column servings drop not null,
  alter column servings drop default;
