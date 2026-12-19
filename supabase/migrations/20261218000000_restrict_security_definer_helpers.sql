-- Restrict SECURITY DEFINER helper functions to authenticated users.
-- The group-creator function is invoked by its table trigger; clients do not
-- need direct EXECUTE permission on it.
revoke execute on function public.add_group_creator_as_owner() from public, anon;
revoke execute on function public.is_group_member(uuid) from public, anon;
revoke execute on function public.is_expense_group_member(uuid) from public, anon;
grant execute on function public.is_group_member(uuid) to authenticated;
grant execute on function public.is_expense_group_member(uuid) to authenticated;
