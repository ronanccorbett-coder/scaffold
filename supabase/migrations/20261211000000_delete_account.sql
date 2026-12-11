-- Phase 2: Delete account (prompt §4.6; Apple guideline 5.1.1(v)).
-- Deletes the caller's own login. Everything else they own (profile, streak,
-- XP) goes with it through `on delete cascade`, in the same transaction.
-- Audit entries survive with the user set to null (foundations migration).
--
-- security definer: clients can't touch auth.users directly, so this runs with
-- the owner's rights, but it can only ever delete the caller (auth.uid()).

create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  me uuid := (select auth.uid());
begin
  if me is null then
    raise exception 'Not signed in' using errcode = '28000';
  end if;
  delete from auth.users where id = me;
end;
$$;

comment on function public.delete_my_account() is 'Permanently deletes the signed-in user and all their data.';

revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
