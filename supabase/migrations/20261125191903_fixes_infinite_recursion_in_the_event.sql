-- Fix 1: event_memberships read policy self-referenced event_memberships, causing
-- infinite recursion whenever any other policy (retreat_events, event_tasks, etc.)
-- queried event_memberships. Drop the recursive EXISTS clause; a user reads a
-- membership row if it is their own row or they are an admin.
drop policy if exists "Members read own memberships" on public.event_memberships;
create policy "Members read own memberships" on public.event_memberships
  for select to authenticated
  using (auth.uid() = user_id or public.has_role(auth.uid(), 'admin'));

-- Fix 2: every event-scoped table policy used `em.event_id = event_id` (or `= id`),
-- which compares a column to itself and is always TRUE — a privilege escalation hole
-- that let any authenticated user read/write every event's data. Recreate each policy
-- so the membership check references the OUTER table's id column explicitly.

-- retreat_events
drop policy if exists "Members read events" on public.retreat_events;
create policy "Members read events" on public.retreat_events
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = retreat_events.id and em.user_id = auth.uid()
    )
  );

drop policy if exists "Members update own events" on public.retreat_events;
create policy "Members update own events" on public.retreat_events
  for update to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = retreat_events.id and em.user_id = auth.uid()
    )
  );

-- event_service_selections
drop policy if exists "Event members read selections" on public.event_service_selections;
create policy "Event members read selections" on public.event_service_selections
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_service_selections.event_id and em.user_id = auth.uid()
    )
  );

drop policy if exists "Event members manage selections" on public.event_service_selections;
create policy "Event members manage selections" on public.event_service_selections
  for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_service_selections.event_id and em.user_id = auth.uid()
    )
  )
  with check (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_service_selections.event_id and em.user_id = auth.uid()
    )
  );

-- event_financial_line_items
drop policy if exists "Event members read line items" on public.event_financial_line_items;
create policy "Event members read line items" on public.event_financial_line_items
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_financial_line_items.event_id and em.user_id = auth.uid()
    )
  );

drop policy if exists "Event members manage line items" on public.event_financial_line_items;
create policy "Event members manage line items" on public.event_financial_line_items
  for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_financial_line_items.event_id and em.user_id = auth.uid()
    )
  )
  with check (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_financial_line_items.event_id and em.user_id = auth.uid()
    )
  );

-- event_tasks
drop policy if exists "Event members read tasks" on public.event_tasks;
create policy "Event members read tasks" on public.event_tasks
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_tasks.event_id and em.user_id = auth.uid()
    )
  );

drop policy if exists "Event members manage tasks" on public.event_tasks;
create policy "Event members manage tasks" on public.event_tasks
  for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_tasks.event_id and em.user_id = auth.uid()
    )
  )
  with check (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = event_tasks.event_id and em.user_id = auth.uid()
    )
  );

-- profitability_scenarios
drop policy if exists "Event members read scenarios" on public.profitability_scenarios;
create policy "Event members read scenarios" on public.profitability_scenarios
  for select to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = profitability_scenarios.event_id and em.user_id = auth.uid()
    )
  );

drop policy if exists "Event members manage scenarios" on public.profitability_scenarios;
create policy "Event members manage scenarios" on public.profitability_scenarios
  for all to authenticated
  using (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = profitability_scenarios.event_id and em.user_id = auth.uid()
    )
  )
  with check (
    public.has_role(auth.uid(), 'admin') or
    exists (
      select 1 from public.event_memberships em
      where em.event_id = profitability_scenarios.event_id and em.user_id = auth.uid()
    )
  );