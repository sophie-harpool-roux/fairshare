-- Persist each member's optional dietary preferences on their own profile.
-- Receipt matching is a convenience only; users review and can override every suggested split.
alter table public.profiles
  add column if not exists dietary_preferences text[] not null default '{}'::text[];

comment on column public.profiles.dietary_preferences is
  'Optional self-selected dietary preferences used to suggest receipt item exclusions. Not an allergy or food-safety guarantee.';

-- Ensure a signed-in user can update only their own profile preferences.
do $$
begin
  if not exists (
    select 1 from pg_policies
    where schemaname = 'public'
      and tablename = 'profiles'
      and policyname = 'Users can update own profile preferences'
  ) then
    create policy "Users can update own profile preferences"
      on public.profiles
      for update
      to authenticated
      using (auth.uid() = id)
      with check (auth.uid() = id);
  end if;
end
$$;
