-- Which venue option a retreat booked (approved rate card), so the budget can show the
-- right nightly rates. The signed total still lives in contracted_fee_cents.
alter table public.retreat_events
  add column if not exists venue_option text not null default 'full_campus'
    check (venue_option in ('full_campus','cabin_collection','lodge'));
-- Host's own planning lines (income and costs) carry a direction.
alter table public.event_financial_line_items
  add column if not exists direction text not null default 'cost' check (direction in ('cost','income'));

-- Every new retreat starts with the task list from the master templates, so the host's
-- journey page is never empty. Safe to run again: existing tasks are left alone.
create or replace function public.generate_event_tasks(_event uuid)
returns integer language plpgsql security definer set search_path = public as $$
declare _n integer;
begin
  if auth.uid() is not null and not public.is_staff(auth.uid()) then
    raise exception 'Not allowed';
  end if;
  insert into public.event_tasks (event_id, template_id, name, stage, responsible_role, description)
  select _event, t.id, t.action, t.stage, t.responsible_role, t.done_when
    from public.task_templates t
   where t.active
     and not exists (select 1 from public.event_tasks et
                     where et.event_id = _event and et.template_id = t.id)
   order by t.sort_key;
  get diagnostics _n = row_count;
  return _n;
end;
$$;
revoke all on function public.generate_event_tasks(uuid) from public, anon;
grant execute on function public.generate_event_tasks(uuid) to authenticated;

create or replace function public.seed_event_tasks()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  insert into public.event_tasks (event_id, template_id, name, stage, responsible_role, description)
  select new.id, t.id, t.action, t.stage, t.responsible_role, t.done_when
    from public.task_templates t where t.active order by t.sort_key;
  return new;
end;
$$;
drop trigger if exists trg_seed_event_tasks on public.retreat_events;
create trigger trg_seed_event_tasks after insert on public.retreat_events
  for each row execute function public.seed_event_tasks();

-- Bring the seeded wording in line with the approved rate card (Dec 15, 2026):
-- nightly rates by venue option, a deposit at booking, the balance 30 days before arrival.
update public.task_templates set
  action = 'Send the venue quote from the approved rate card (nightly rates, cleaning, taxes) with the deposit amount in dollars.',
  done_when = 'Written itemized host quote sent'
 where template_code = 'P0-06';
update public.task_templates set
  action = 'Get the host agreement signed and the deposit paid; the balance is charged 30 days before arrival.',
  done_when = 'Signed agreement and deposit received'
 where template_code = 'P0-07';
update public.task_templates set
  action = 'Confirm approved arrival and departure dates and the venue option; minimum 2 nights.'
 where template_code = 'P2-01';
update public.policies set name = 'Payment schedule',
  terms = 'A deposit of one quarter of the venue total is due at booking. The balance is charged automatically 30 days before arrival.'
 where area = 'host_payments' and name = 'Standard payment schedule';
delete from public.policies where area = 'host_payments' and name = 'Short lead-time booking';
update public.policies set name = 'Venue rates',
  terms = 'Full Campus Buyout: $2,500 per night Sunday to Thursday, $2,850 Friday and Saturday, $1,100 cleaning, 31 guests included, $50 per extra guest per night up to 62. Cabin Collection (nine cabins): $1,450 / $1,550, $650 cleaning. Lodge Buyout: $1,050 / $1,300, $450 cleaning.'
 where area = 'venue' and name = 'Daily rate';
update public.policies set terms = 'Minimum stay is two nights.'
 where area = 'duration' and name = 'Minimum retreat';
update public.policies set status = 'approved',
  terms = 'Cancellation and refund terms are the ones in your signed agreement.'
 where area = 'guest_refund' and name = 'Cancellation terms';
-- Planning packages are optional add-ons to the venue, not the venue price itself.
update public.packages set description = 'Optional planning add-on. ' || description
 where code in ('gathering','experience','signature') and description not like 'Optional planning add-on.%';
