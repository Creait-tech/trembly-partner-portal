-- Hosts edit their own retreat, but only the team can change the agreed price, discount, signed date or status.
create or replace function public.protect_event_terms()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is not null and not public.is_staff(auth.uid()) and
     (new.contracted_fee_cents, new.approved_discount_percent, new.contract_signed_date, new.status)
     is distinct from
     (old.contracted_fee_cents, old.approved_discount_percent, old.contract_signed_date, old.status) then
    raise exception 'Only the Trembly Bald team can change the agreed terms';
  end if;
  return new;
end;
$$;
create trigger trg_protect_event_terms before update on public.retreat_events
  for each row execute function public.protect_event_terms();
