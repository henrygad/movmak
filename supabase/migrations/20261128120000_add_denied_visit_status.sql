-- Keep the enum change in its own migration so later migrations can safely use it.
alter type public.visit_status add value if not exists 'denied';
