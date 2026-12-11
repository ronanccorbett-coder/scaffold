-- LOCAL DEVELOPMENT ONLY. Never run against staging or production.
-- No demo lesson content lives here (prompt §7.3: content/ ships empty).

-- The shop is on locally so it can be built and tested (addendum F.7).
update public.app_config set value = 'true' where key = 'shop_enabled';
