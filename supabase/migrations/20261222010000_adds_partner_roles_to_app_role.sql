-- One portal for every partner: add the partner roles alongside the existing host/staff roles.
-- (Enum values must be added in their own migration before anything uses them.)
alter type public.app_role add value if not exists 'vendor';
alter type public.app_role add value if not exists 'cohost';
alter type public.app_role add value if not exists 'cleaner';
alter type public.app_role add value if not exists 'affiliate';
