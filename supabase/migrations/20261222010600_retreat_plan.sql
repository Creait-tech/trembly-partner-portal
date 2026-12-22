-- What the host picked on Build My Retreat, saved with their retreat.
alter table public.retreat_events add column if not exists plan jsonb;
