-- Newer Supabase projects (like staging) don't give the service role access to
-- new tables automatically; the local CLI still does. Grant it, explicitly and
-- only, what server-side tools need: setting up admin accounts (roles and
-- reviewer names), used by scripts/content/publish-test-unit.ts.
--
-- The service-role key never ships in the app (CLAUDE.md). It lives only in the
-- git-ignored root .env and in server environments.
grant select, insert, update on public.admin_roles to service_role;
grant select, insert, update on public.admin_profiles to service_role;
