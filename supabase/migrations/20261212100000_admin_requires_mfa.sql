-- Admin access requires two-step login (prompt §14: "Admin accounts require
-- two-factor authentication").
--
-- Supabase marks a session as aal2 ("authenticator assurance level 2") once the
-- person has also entered a code from their authenticator app. Every admin rule
-- in the database goes through has_admin_role(), so requiring aal2 here means a
-- password-only (or Google-only) session can't read drafts, review or publish,
-- even if someone bypassed the admin website.

create or replace function public.has_admin_role(wanted public.admin_role default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce((select auth.jwt()) ->> 'aal', '') = 'aal2'
    and exists (
      select 1 from public.admin_roles r
      where r.user_id = (select auth.uid())
        and (wanted is null or r.role = wanted)
    );
$$;

-- The admin website asks this to decide what to show. It does NOT need aal2, so
-- the site can tell a signed-in person "set up your authenticator" vs "no access".
create function public.my_admin_roles()
returns setof public.admin_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.admin_roles where user_id = (select auth.uid()) order by role;
$$;

revoke execute on function public.my_admin_roles() from public, anon;
grant execute on function public.my_admin_roles() to authenticated;
