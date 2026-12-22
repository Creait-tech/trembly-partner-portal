-- ============================================================
-- Admin CRUD policies for catalog tables
-- Adds INSERT/UPDATE/DELETE scoped to admins (has_role 'admin')
-- for every catalog table managed by the Admin Control Center.
-- Existing SELECT policies and grants are preserved.
-- ============================================================

-- helper: create a standard admin-write policy triplet if missing
do $$
declare
  t text;
  tables text[] := array[
    'packages','service_categories','services','service_pricing','package_inclusions',
    'accommodation_categories','accommodation_units','equipment_inventory',
    'catering_packages','meal_rates','vendors','vendor_credentials',
    'task_templates','questionnaire_templates','question_items','policies','resources'
  ];
begin
  foreach t in array tables loop
    execute format($f$
      create policy "Admins insert %s" on public.%I for insert to authenticated
        with check (public.has_role(auth.uid(),'admin'));
    $f$, t, t);
    execute format($f$
      create policy "Admins update %s" on public.%I for update to authenticated
        using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
    $f$, t, t);
    execute format($f$
      create policy "Admins delete %s" on public.%I for delete to authenticated
        using (public.has_role(auth.uid(),'admin'));
    $f$, t, t);
  end loop;
exception when duplicate_object then null;
end $$;

-- Ensure grants include write for authenticated (admin-gated by policy)
grant select, insert, update, delete on
  public.packages, public.service_categories, public.services, public.service_pricing,
  public.package_inclusions, public.accommodation_categories, public.accommodation_units,
  public.equipment_inventory, public.catering_packages, public.meal_rates,
  public.vendors, public.vendor_credentials, public.task_templates,
  public.questionnaire_templates, public.question_items, public.policies, public.resources
to authenticated;

-- service_role already has ALL on these tables from the foundation migration.