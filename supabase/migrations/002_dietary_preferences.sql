-- Persist each member's optional dietary preferences on their own profile.
-- Receipt matching is a convenience only; users review and can override every suggested split.
alter table public.profiles
  add column if not exists dietary_preferences text[] not null default '{}'::text[];

comment on column public.profiles.dietary_preferences is
  'Optional self-selected dietary preferences used to suggest receipt item exclusions. Not an allergy or food-safety guarantee.';
