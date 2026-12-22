-- ============================================================
-- Trembly Bald Host Success Portal — Release 1 Foundation
-- ============================================================
create extension if not exists "uuid-ossp";

-- ---------- Enums ----------
do $$ begin create type app_role as enum ('host','coordinator','admin','finance','property_ops','guest_services'); exception when duplicate_object then null; end $$;
do $$ begin create type app_stage as enum ('getting_started','design','pricing_experiences','launch_enrollment','prepare','closeout'); exception when duplicate_object then null; end $$;
do $$ begin create type task_status as enum ('not_started','in_progress','waiting','blocked','done','not_applicable'); exception when duplicate_object then null; end $$;
do $$ begin create type approval_status as enum ('draft','submitted','pending','approved','rejected','escalated'); exception when duplicate_object then null; end $$;
do $$ begin create type pricing_method as enum ('flat','per_person','per_session','per_hour','per_day','per_night','per_meal','per_vehicle','per_trip','per_item','per_equipment_unit','tiered','min_charge','custom_quote'); exception when duplicate_object then null; end $$;
do $$ begin create type price_display as enum ('fixed','starting','range','quote_required'); exception when duplicate_object then null; end $$;
do $$ begin create type service_inclusion as enum ('included','optional','excluded','separately_charged'); exception when duplicate_object then null; end $$;
do $$ begin create type policy_status as enum ('draft','approved'); exception when duplicate_object then null; end $$;
do $$ begin create type vendor_approval as enum ('pending','needs_info','approved','declined','expired'); exception when duplicate_object then null; end $$;
do $$ begin create type event_status as enum ('draft','active','contracted','planning','open','closed','archived'); exception when duplicate_object then null; end $$;

-- ---------- Roles (define before any policy references has_role) ----------
create table if not exists public.user_roles (
  id uuid primary key default uuid_generate_v4(),
  user_id uuid not null references auth.users(id) on delete cascade,
  role app_role not null,
  created_at timestamptz not null default now(),
  unique (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.has_role(_user_id uuid, _role app_role)
returns boolean language sql security definer set search_path = public as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = _user_id and ur.role = _role);
$$;

create policy "Users read own roles" on public.user_roles for select to authenticated using (auth.uid() = user_id);
create policy "Admins manage all roles" on public.user_roles for all to authenticated using (public.has_role(auth.uid(),'admin')) with check (public.has_role(auth.uid(),'admin'));
grant select on public.user_roles to authenticated;
grant all on public.user_roles to service_role;

-- ---------- Packages ----------
create table if not exists public.packages (
  id uuid primary key default uuid_generate_v4(), code text not null unique, name text not null, description text,
  base_price_cents bigint not null default 0, minimum_duration_nights int not null default 2,
  is_ticketed boolean not null default false, avatar_required boolean not null default false,
  first_screen text, sort_order int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.packages enable row level security;
create policy "Public read packages" on public.packages for select to anon, authenticated using (true);
grant select on public.packages to anon, authenticated; grant all on public.packages to service_role;

-- ---------- Service Categories ----------
create table if not exists public.service_categories (
  id uuid primary key default uuid_generate_v4(), name text not null unique, sort_order int not null default 0, created_at timestamptz not null default now()
);
alter table public.service_categories enable row level security;
create policy "Public read service categories" on public.service_categories for select to anon, authenticated using (true);
grant select on public.service_categories to anon, authenticated; grant all on public.service_categories to service_role;

-- ---------- Services ----------
create table if not exists public.services (
  id uuid primary key default uuid_generate_v4(), name text not null, category_id uuid references public.service_categories(id),
  public_description text, internal_description text, image_url text, active boolean not null default true,
  pricing_method pricing_method not null default 'flat', price_display price_display not null default 'fixed',
  estimated_price_cents bigint, estimated_price_min_cents bigint, estimated_price_max_cents bigint, internal_cost_cents bigint,
  min_charge_cents bigint, max_participants int, min_participants int, session_duration_minutes int,
  quantity_restrictions jsonb, staffing_requirements text, equipment_requirements jsonb,
  required_vendor_qualifications text, required_approval_steps text, weather_contingency text,
  cancellation_conditions text, applicable_taxes jsonb, sort_order int not null default 0,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.services enable row level security;
create policy "Authenticated read services" on public.services for select to authenticated using (true);
create policy "Anon read active services" on public.services for select to anon using (active = true);
grant select on public.services to anon, authenticated; grant all on public.services to service_role;

-- ---------- Service Pricing ----------
create table if not exists public.service_pricing (
  id uuid primary key default uuid_generate_v4(), service_id uuid not null references public.services(id) on delete cascade,
  package_id uuid references public.packages(id), pricing_method pricing_method not null,
  selling_price_cents bigint, internal_cost_cents bigint, min_charge_cents bigint,
  effective_from date not null default now()::date, effective_to date, created_at timestamptz not null default now()
);
alter table public.service_pricing enable row level security;
create policy "Authenticated read service pricing" on public.service_pricing for select to authenticated using (true);
grant select on public.service_pricing to authenticated; grant all on public.service_pricing to service_role;

-- ---------- Package Inclusions ----------
create table if not exists public.package_inclusions (
  id uuid primary key default uuid_generate_v4(), package_id uuid not null references public.packages(id) on delete cascade,
  service_id uuid references public.services(id), inclusion_type service_inclusion not null default 'included',
  required boolean not null default false, sort_order int not null default 0
);
alter table public.package_inclusions enable row level security;
create policy "Public read package inclusions" on public.package_inclusions for select to anon, authenticated using (true);
grant select on public.package_inclusions to anon, authenticated; grant all on public.package_inclusions to service_role;

-- ---------- Accommodation Categories ----------
create table if not exists public.accommodation_categories (
  id uuid primary key default uuid_generate_v4(), code text not null unique, name text not null, description text,
  standard_positions int not null default 0, suggested_price_cents bigint not null default 0,
  sort_order int not null default 0, active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.accommodation_categories enable row level security;
create policy "Public read accommodation categories" on public.accommodation_categories for select to anon, authenticated using (true);
grant select on public.accommodation_categories to anon, authenticated; grant all on public.accommodation_categories to service_role;

-- ---------- Accommodation Units ----------
create table if not exists public.accommodation_units (
  id uuid primary key default uuid_generate_v4(), cabin_number text, room_label text,
  category_id uuid references public.accommodation_categories(id), bed_type text, bathroom text,
  privacy_level text, occupancy_limit int not null default 1, accessibility_info text,
  maintenance_status text not null default 'ready', host_reserved boolean not null default false,
  active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.accommodation_units enable row level security;
create policy "Authenticated read accommodation units" on public.accommodation_units for select to authenticated using (true);
grant select on public.accommodation_units to authenticated; grant all on public.accommodation_units to service_role;

-- ---------- Equipment Inventory ----------
create table if not exists public.equipment_inventory (
  id uuid primary key default uuid_generate_v4(), name text not null, category text,
  quantity_owned int not null default 0, quantity_available int not null default 0,
  condition text not null default 'good', storage_location text, maintenance_requirements text,
  created_at timestamptz not null default now()
);
alter table public.equipment_inventory enable row level security;
create policy "Authenticated read equipment" on public.equipment_inventory for select to authenticated using (true);
grant select on public.equipment_inventory to authenticated; grant all on public.equipment_inventory to service_role;

-- ---------- Catering ----------
create table if not exists public.catering_packages (
  id uuid primary key default uuid_generate_v4(), code text not null unique, name text not null, description text,
  active boolean not null default true, sort_order int not null default 0, created_at timestamptz not null default now()
);
alter table public.catering_packages enable row level security;
create policy "Public read catering packages" on public.catering_packages for select to anon, authenticated using (true);
grant select on public.catering_packages to anon, authenticated; grant all on public.catering_packages to service_role;

create table if not exists public.meal_rates (
  id uuid primary key default uuid_generate_v4(), catering_package_id uuid references public.catering_packages(id) on delete cascade,
  meal_type text not null, rate_cents bigint not null, min_charge_cents bigint,
  staffing_charge_cents bigint, delivery_charge_cents bigint, service_fee_percent numeric,
  created_at timestamptz not null default now()
);
alter table public.meal_rates enable row level security;
create policy "Authenticated read meal rates" on public.meal_rates for select to authenticated using (true);
grant select on public.meal_rates to authenticated; grant all on public.meal_rates to service_role;

-- ---------- Vendors ----------
create table if not exists public.vendors (
  id uuid primary key default uuid_generate_v4(), display_name text not null, business_name text,
  contact_name text, contact_email text, contact_phone text, service_categories text[], service_area text,
  approval_status vendor_approval not null default 'pending', performance_notes text,
  active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.vendors enable row level security;
create policy "Authenticated read vendors" on public.vendors for select to authenticated using (true);
grant select on public.vendors to authenticated; grant all on public.vendors to service_role;

create table if not exists public.vendor_credentials (
  id uuid primary key default uuid_generate_v4(), vendor_id uuid not null references public.vendors(id) on delete cascade,
  credential_type text not null, document_url text, expiration_date date, verified boolean not null default false,
  created_at timestamptz not null default now()
);
alter table public.vendor_credentials enable row level security;
create policy "Staff read vendor credentials" on public.vendor_credentials for select to authenticated using (public.has_role(auth.uid(),'coordinator') or public.has_role(auth.uid(),'admin'));
grant select on public.vendor_credentials to authenticated; grant all on public.vendor_credentials to service_role;

-- ---------- Task Templates ----------
create table if not exists public.task_templates (
  id uuid primary key default uuid_generate_v4(), template_code text not null unique, phase text, stage app_stage,
  route text, responsible_role app_role, action text not null, done_when text, prerequisites text,
  applicability text, journey_stage text, sort_key int not null default 0, active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table public.task_templates enable row level security;
create policy "Authenticated read task templates" on public.task_templates for select to authenticated using (true);
grant select on public.task_templates to authenticated; grant all on public.task_templates to service_role;

-- ---------- Questionnaires ----------
create table if not exists public.questionnaire_templates (
  id uuid primary key default uuid_generate_v4(), code text not null unique, name text not null, description text,
  question_count int not null default 0, package_id uuid references public.packages(id),
  active boolean not null default true, created_at timestamptz not null default now()
);
alter table public.questionnaire_templates enable row level security;
create policy "Authenticated read questionnaire templates" on public.questionnaire_templates for select to authenticated using (true);
grant select on public.questionnaire_templates to authenticated; grant all on public.questionnaire_templates to service_role;

create table if not exists public.question_items (
  id uuid primary key default uuid_generate_v4(), questionnaire_id uuid not null references public.questionnaire_templates(id) on delete cascade,
  question_code text not null, question_text text not null, answer_type text not null default 'text',
  required boolean not null default true, guidance text, example text, sort_order int not null default 0
);
alter table public.question_items enable row level security;
create policy "Authenticated read question items" on public.question_items for select to authenticated using (true);
grant select on public.question_items to authenticated; grant all on public.question_items to service_role;

-- ---------- Policies ----------
create table if not exists public.policies (
  id uuid primary key default uuid_generate_v4(), area text not null, name text not null, terms text,
  status policy_status not null default 'draft', created_at timestamptz not null default now()
);
alter table public.policies enable row level security;
create policy "Authenticated read approved policies" on public.policies for select to authenticated using (status = 'approved' or public.has_role(auth.uid(),'admin'));
grant select on public.policies to authenticated; grant all on public.policies to service_role;

-- ---------- Resources ----------
create table if not exists public.resources (
  id uuid primary key default uuid_generate_v4(), title text not null, type text not null, url text,
  description text, package_id uuid references public.packages(id), stage app_stage,
  published boolean not null default false, sort_order int not null default 0, created_at timestamptz not null default now()
);
alter table public.resources enable row level security;
create policy "Hosts read published resources" on public.resources for select to authenticated using (published = true);
create policy "Admins read all resources" on public.resources for select to authenticated using (public.has_role(auth.uid(),'admin'));
grant select on public.resources to authenticated; grant all on public.resources to service_role;

-- ============================================================
-- EVENT-SPECIFIC TIER (tables first, then RLS so cross-refs resolve)
-- ============================================================
create table if not exists public.retreat_events (
  id uuid primary key default uuid_generate_v4(), name text not null, event_id text, package_id uuid references public.packages(id),
  arrival_date date, departure_date date, contract_signed_date date, status event_status not null default 'draft',
  current_stage app_stage not null default 'getting_started', property_config text,
  paying_guest_count int not null default 0, nonpaying_participants int not null default 0,
  host_count int not null default 1, staff_count int not null default 0,
  approved_discount_percent numeric not null default 0, contracted_fee_cents bigint,
  planning_progress int not null default 0, notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.event_memberships (
  id uuid primary key default uuid_generate_v4(), event_id uuid not null references public.retreat_events(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade, role app_role not null,
  created_at timestamptz not null default now(), unique (event_id, user_id, role)
);

create table if not exists public.event_service_selections (
  id uuid primary key default uuid_generate_v4(), event_id uuid not null references public.retreat_events(id) on delete cascade,
  service_id uuid not null references public.services(id), pricing_method pricing_method not null,
  quantity numeric not null default 1, participants int, sessions int, hours numeric,
  estimated_price_cents bigint, confirmed_price_cents bigint, approval_status approval_status not null default 'draft',
  follow_up jsonb, created_at timestamptz not null default now()
);

create table if not exists public.event_financial_line_items (
  id uuid primary key default uuid_generate_v4(), event_id uuid not null references public.retreat_events(id) on delete cascade,
  selection_id uuid references public.event_service_selections(id) on delete set null,
  category text not null, label text not null, amount_cents bigint not null default 0,
  amount_min_cents bigint, amount_max_cents bigint, is_estimate boolean not null default true, is_unpriced boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists public.event_tasks (
  id uuid primary key default uuid_generate_v4(), event_id uuid not null references public.retreat_events(id) on delete cascade,
  template_id uuid references public.task_templates(id), name text not null, stage app_stage,
  responsible_role app_role not null default 'coordinator', assigned_user_id uuid references auth.users(id),
  description text, suggested_deadline date, actual_deadline date, dependencies text,
  status task_status not null default 'not_started', evidence text, not_applicable_reason text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);

create table if not exists public.profitability_scenarios (
  id uuid primary key default uuid_generate_v4(), event_id uuid not null references public.retreat_events(id) on delete cascade,
  name text not null, desired_profit_cents bigint, expected_attendance int, duration_nights int,
  mode text not null default 'from_profit', ticket_config jsonb,
  fixed_costs_cents bigint not null default 0, variable_costs_cents bigint not null default 0,
  processing_fee_percent numeric not null default 0, projected_revenue_cents bigint, projected_profit_cents bigint,
  profit_margin_percent numeric, break_even_guests int, is_official boolean not null default false,
  approval_status approval_status not null default 'draft', created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default uuid_generate_v4(), user_id uuid not null references auth.users(id) on delete cascade,
  event_id uuid references public.retreat_events(id) on delete cascade, type text not null, title text not null, body text,
  read boolean not null default false, created_at timestamptz not null default now()
);

create table if not exists public.audit_history (
  id uuid primary key default uuid_generate_v4(), user_id uuid references auth.users(id),
  event_id uuid references public.retreat_events(id) on delete cascade, action text not null,
  entity_type text, entity_id uuid, details jsonb, created_at timestamptz not null default now()
);

-- ---------- RLS for event tables ----------
alter table public.retreat_events enable row level security;
alter table public.event_memberships enable row level security;
alter table public.event_service_selections enable row level security;
alter table public.event_financial_line_items enable row level security;
alter table public.event_tasks enable row level security;
alter table public.profitability_scenarios enable row level security;
alter table public.notifications enable row level security;
alter table public.audit_history enable row level security;

-- retreat_events policies
create policy "Members read events" on public.retreat_events for select to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = id and em.user_id = auth.uid())
);
create policy "Coordinators and admins insert events" on public.retreat_events for insert to authenticated with check (
  public.has_role(auth.uid(),'coordinator') or public.has_role(auth.uid(),'admin')
);
create policy "Members update own events" on public.retreat_events for update to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = id and em.user_id = auth.uid())
);
grant select, insert, update on public.retreat_events to authenticated; grant all on public.retreat_events to service_role;

-- event_memberships policies
create policy "Members read own memberships" on public.event_memberships for select to authenticated using (
  auth.uid() = user_id or public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
create policy "Coordinators and admins manage memberships" on public.event_memberships for all to authenticated using (
  public.has_role(auth.uid(),'coordinator') or public.has_role(auth.uid(),'admin')
) with check (public.has_role(auth.uid(),'coordinator') or public.has_role(auth.uid(),'admin'));
grant select, insert, update, delete on public.event_memberships to authenticated; grant all on public.event_memberships to service_role;

-- event_service_selections policies
create policy "Event members read selections" on public.event_service_selections for select to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
create policy "Event members manage selections" on public.event_service_selections for all to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
) with check (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
grant select, insert, update, delete on public.event_service_selections to authenticated; grant all on public.event_service_selections to service_role;

-- event_financial_line_items policies
create policy "Event members read line items" on public.event_financial_line_items for select to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
create policy "Event members manage line items" on public.event_financial_line_items for all to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
) with check (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
grant select, insert, update, delete on public.event_financial_line_items to authenticated; grant all on public.event_financial_line_items to service_role;

-- event_tasks policies
create policy "Event members read tasks" on public.event_tasks for select to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
create policy "Event members manage tasks" on public.event_tasks for all to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
) with check (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
grant select, insert, update, delete on public.event_tasks to authenticated; grant all on public.event_tasks to service_role;

-- profitability_scenarios policies
create policy "Event members read scenarios" on public.profitability_scenarios for select to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
create policy "Event members manage scenarios" on public.profitability_scenarios for all to authenticated using (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
) with check (
  public.has_role(auth.uid(),'admin') or
  exists (select 1 from public.event_memberships em where em.event_id = event_id and em.user_id = auth.uid())
);
grant select, insert, update, delete on public.profitability_scenarios to authenticated; grant all on public.profitability_scenarios to service_role;

-- notifications policies
create policy "Users read own notifications" on public.notifications for select to authenticated using (auth.uid() = user_id);
create policy "Users update own notifications" on public.notifications for update to authenticated using (auth.uid() = user_id);
create policy "Admins manage notifications" on public.notifications for all to authenticated using (public.has_role(auth.uid(),'admin'));
grant select, insert, update on public.notifications to authenticated; grant all on public.notifications to service_role;

-- audit_history policies
create policy "Admins read audit" on public.audit_history for select to authenticated using (public.has_role(auth.uid(),'admin'));
grant select on public.audit_history to authenticated; grant all on public.audit_history to service_role;

-- ---------- updated_at triggers ----------
create or replace function public.set_updated_at() returns trigger language plpgsql as $$ begin new.updated_at := now(); return new; end; $$;
drop trigger if exists trg_packages_updated on public.packages; create trigger trg_packages_updated before update on public.packages for each row execute function public.set_updated_at();
drop trigger if exists trg_services_updated on public.services; create trigger trg_services_updated before update on public.services for each row execute function public.set_updated_at();
drop trigger if exists trg_events_updated on public.retreat_events; create trigger trg_events_updated before update on public.retreat_events for each row execute function public.set_updated_at();
drop trigger if exists trg_tasks_updated on public.event_tasks; create trigger trg_tasks_updated before update on public.event_tasks for each row execute function public.set_updated_at();

-- ============================================================
-- SEED DATA
-- ============================================================
insert into public.packages (code, name, description, base_price_cents, minimum_duration_nights, is_ticketed, avatar_required, first_screen, sort_order)
values
  ('gathering', 'The Gathering', 'Venue rental for family reunions, weddings, private gatherings and group getaways. Catering optional.', 1500000, 2, false, false, 'Plan your gathering', 1),
  ('experience', 'The Retreat Experience', 'Done-with-you retreat planning. Property, hospitality, planning templates, pricing calculator, avatar exercises, coordination support.', 2000000, 2, true, true, 'Build your retreat', 2),
  ('signature', 'The Signature Retreat', 'Premium done-for-you retreat planning including everything in The Retreat Experience plus strategy, website/CRM setup, marketing assistance and guest payment management.', 3500000, 2, true, true, 'Build your signature retreat', 3)
on conflict (code) do nothing;

insert into public.service_categories (name, sort_order) values
  ('Dining', 1), ('Wellness & Relaxation', 2), ('Outdoor Adventures', 3), ('Creative Experiences', 4),
  ('Personal Development', 5), ('Transportation', 6), ('Hospitality Upgrades', 7), ('Special Requests', 8)
on conflict (name) do nothing;

insert into public.services (name, category_id, public_description, pricing_method, price_display, estimated_price_cents, estimated_price_min_cents, estimated_price_max_cents, internal_cost_cents, max_participants, session_duration_minutes, sort_order, active)
select s.name, sc.id, s.descr, s.method::pricing_method, s.display::price_display, s.est, s.est_min, s.est_max, s.cost, s.maxp, s.dur, s.sort, true
from (values
  ('Signature Dining', 'Dining', 'Trembly Bald signature catered dining with all meals, staffing and service included.', 'flat', 'range', 800000, 700000, 900000, 0, null::int, null::int, 1),
  ('Elevated Dining', 'Dining', 'Premium elevated dining package with upgraded menus and service.', 'flat', 'range', 1500000, 1300000, 1700000, 0, null::int, null::int, 2),
  ('Approved Outside Catering', 'Dining', 'Host-provided caterer or private chef subject to approval.', 'custom_quote', 'quote_required', null::bigint, null::bigint, null::bigint, 0, null::int, null::int, 3),
  ('Yoga', 'Wellness & Relaxation', 'Guided yoga sessions with a qualified instructor.', 'per_session', 'starting', 15000, null::bigint, null::bigint, 0, 30, 60, 10),
  ('Meditation', 'Wellness & Relaxation', 'Guided meditation sessions.', 'per_session', 'starting', 12000, null::bigint, null::bigint, 0, 30, 45, 11),
  ('Breathwork', 'Wellness & Relaxation', 'Facilitated breathwork sessions.', 'per_session', 'starting', 15000, null::bigint, null::bigint, 0, 30, 60, 12),
  ('Massage Therapy', 'Wellness & Relaxation', 'Professional massage therapy by appointment.', 'per_person', 'starting', 12000, null::bigint, null::bigint, 0, 1, 60, 13),
  ('Sound Healing', 'Wellness & Relaxation', 'Group sound bath healing session.', 'per_session', 'starting', 20000, null::bigint, null::bigint, 0, 40, 75, 14),
  ('Guided Kayaking', 'Outdoor Adventures', 'Guided kayaking excursion with certified instructors.', 'per_person', 'starting', 8500, null::bigint, null::bigint, 0, 12, 180, 20),
  ('Guided Hiking', 'Outdoor Adventures', 'Guided group hike on local trails.', 'per_person', 'starting', 5000, null::bigint, null::bigint, 0, 20, 180, 21),
  ('Shuttle Transportation', 'Transportation', 'Group shuttle transportation.', 'per_vehicle', 'quote_required', null::bigint, null::bigint, null::bigint, 0, 14, null::int, 30),
  ('Airport Transportation', 'Transportation', 'Airport pickup and drop-off service.', 'per_trip', 'quote_required', null::bigint, null::bigint, null::bigint, 0, 14, null::int, 31),
  ('Standard Welcome Gift', 'Hospitality Upgrades', 'Small welcome bag with chocolate and bath bomb or shower steamer.', 'per_person', 'fixed', 1500, null::bigint, null::bigint, 0, null::int, null::int, 40),
  ('Custom Welcome Gift', 'Hospitality Upgrades', 'Customized welcome gift per guest.', 'per_person', 'quote_required', null::bigint, null::bigint, null::bigint, 0, null::int, null::int, 41),
  ('Branded Cards', 'Hospitality Upgrades', 'Branded welcome cards.', 'per_item', 'fixed', 300, null::bigint, null::bigint, 0, null::int, null::int, 42),
  ('Additional Robes', 'Hospitality Upgrades', 'Extra robe rentals.', 'per_item', 'fixed', 2500, null::bigint, null::bigint, 0, null::int, null::int, 43),
  ('Creative Workshops', 'Creative Experiences', 'Facilitated creative workshops.', 'per_session', 'starting', 18000, null::bigint, null::bigint, 0, 25, 120, 50)
) as s(name, cat, descr, method, display, est, est_min, est_max, cost, maxp, dur, sort)
join public.service_categories sc on sc.name = s.cat
on conflict do nothing;

insert into public.catering_packages (code, name, description, sort_order, active)
values
  ('signature', 'Signature Dining', 'Standard catered dining — all meals, staffing, service and cleanup included.', 1, true),
  ('elevated', 'Elevated Dining', 'Premium dining with upgraded menus and enhanced service.', 2, true)
on conflict (code) do nothing;

insert into public.meal_rates (catering_package_id, meal_type, rate_cents, min_charge_cents)
select cp.id, m.meal, m.rate, m.minc
from public.catering_packages cp
join (values
  ('signature', 'breakfast', 1200, null::bigint), ('signature', 'regular_lunch', 2800, null::bigint),
  ('signature', 'light_lunch', 1600, null::bigint), ('signature', 'dinner', 3400, null::bigint),
  ('elevated', 'breakfast', 2200, null::bigint), ('elevated', 'regular_lunch', 4500, null::bigint),
  ('elevated', 'light_lunch', 3000, null::bigint), ('elevated', 'dinner', 5200, null::bigint)
) as m(pkg, meal, rate, minc) on cp.code = m.pkg;

insert into public.accommodation_categories (code, name, description, standard_positions, suggested_price_cents, sort_order, active)
values
  ('AC-01', 'Shared room · shared bathroom', 'Guest has own bed; shared room and bathroom.', 8, 215000, 1, true),
  ('AC-02', 'Shared room · ensuite bathroom', 'Cabin 7: two shared ensuite bedrooms, two full-size beds per bedroom.', 4, 225000, 2, true),
  ('AC-03', 'Open loft · two-guest cabin', 'Open loft with left/right beds separated by stairs, no bedroom doors. Disclose sightlines and access.', 2, 230000, 3, true),
  ('AC-04', 'Small private bedroom', 'Cabin 7 full-size bed, reduced ceiling height. Disclose and measure clearance.', 1, 230000, 4, true),
  ('AC-05', 'Private bedroom · shared bathroom', 'Enclosed bedroom with shared bath arrangement.', 6, 245000, 5, true),
  ('AC-06', 'Private bedroom · king bed', 'Cabins 7 and 11: private king bedroom with shared bathroom.', 2, 255000, 6, true),
  ('AC-07', 'Private bedroom · ensuite bathroom', 'Private bedroom with dedicated ensuite bathroom.', 2, 275000, 7, true),
  ('AC-08', 'Entire private cabin', 'One guaranteed cabin category; exact cabin assigned later.', 3, 325000, 8, true)
on conflict (code) do nothing;

insert into public.equipment_inventory (name, category, quantity_owned, quantity_available, condition, storage_location)
values
  ('Yoga mats', 'Yoga', 0, 0, 'planned', 'TBD'),
  ('Yoga blocks', 'Yoga', 0, 0, 'planned', 'TBD'),
  ('Yoga blankets', 'Yoga', 0, 0, 'planned', 'TBD'),
  ('Portable massage tables', 'Massage', 2, 2, 'reported owned — verify', 'TBD'),
  ('Projector', 'AV', 1, 1, 'available — verify', 'Main hall'),
  ('Sound system', 'AV', 1, 1, 'available — verify', 'Main hall'),
  ('Robes', 'Hospitality', 0, 0, 'needs inventory', 'TBD')
on conflict do nothing;

insert into public.policies (area, name, terms, status)
values
  ('host_payments', 'Standard payment schedule', '30% at signing, 30% due 90 days before arrival, 40% due 30 days before arrival.', 'approved'),
  ('host_payments', 'Short lead-time booking', 'Signing 31-90 days before arrival: 60% base fee due at signing. Signing 30 days or fewer: 100% due at signing.', 'approved'),
  ('venue', 'Daily rate', 'Standard reference venue rate is $5,000 per chargeable calendar day. Both arrival and departure days are chargeable.', 'approved'),
  ('duration', 'Minimum retreat', 'Minimum standard retreat duration is two nights (three chargeable calendar days).', 'approved'),
  ('catering', 'Meal formula', 'For N nights: breakfasts N, regular lunches N-1, light lunches 2, dinners N, total meal services 3N+1.', 'approved'),
  ('guest_refund', 'Cancellation terms', 'Proposed cancellation and refund terms — pending legal review before use as approved contractual terms.', 'draft')
on conflict do nothing;

insert into public.questionnaire_templates (code, name, description, question_count, active)
values
  ('host_brief', 'Host Retreat Design Brief', 'The 38-question host retreat design brief.', 38, true),
  ('avatar_dev', 'Avatar Development Exercise', 'The 62-question avatar development questionnaire organized into nine guided exercises.', 62, true)
on conflict (code) do nothing;

insert into public.task_templates (template_code, phase, stage, route, responsible_role, action, done_when, prerequisites, applicability, journey_stage, sort_key, active)
select t.code, t.phase, t.stage::app_stage, t.route, t.role::app_role, t.action, t.done_when, t.pre, t.applic, t.jstage, t.sort, true
from (values
  ('AUD-01', 'P0', 'getting_started', 'ALL', 'coordinator', 'Confirm package and whether this is a ticketed retreat or rental-only; appoint the decision-maker.', 'Written routing and contact record', null::text, 'Select package', 'Getting started', 1),
  ('P0-01', 'P0', 'getting_started', 'ALL', 'coordinator', 'Capture event type, goal, expected guests, preferred dates and host experience.', 'Qualified inquiry record', null::text, 'Select package', 'Getting started', 2),
  ('P0-09', 'P0', 'getting_started', 'ALL', 'coordinator', 'Confirm whether event is a ticket-selling retreat or private venue rental; route accordingly.', 'Correct package-specific workflow loaded', 'P0-03', 'Select package', 'Getting started', 3),
  ('P0-06', 'P0', 'getting_started', 'ALL', 'coordinator', 'Quote $5,000 per chargeable calendar day with approved discounts; itemize catering and payment milestones.', 'Written itemized host quote with payment milestones', 'P0-04', 'Select package', 'Getting started', 4),
  ('P0-07', 'P0', 'getting_started', 'ALL', 'coordinator', 'Execute host agreement: 30% at signing, additional 30% T-90, remaining by T-30.', 'Signed contract, upfront payment and milestone schedule', 'P0-06', 'Select package', 'Getting started', 5),
  ('P1-01', 'P1', 'design', 'ALL', 'host', 'Capture event purpose and desired guest experience using the 38-question brief.', 'Approved event intention', 'P0-08', 'Select package', 'Design your retreat', 10),
  ('P1-09', 'P1', 'design', 'RETREATS', 'host', 'Complete the 62-question guided avatar exercise for one primary audience.', 'Completed evidence-tagged core avatar', 'P1-07', 'Select package', 'Design your retreat', 11),
  ('P2-01', 'P2', 'pricing_experiences', 'ALL', 'coordinator', 'Confirm approved arrival/departure dates and campus configuration; minimum 2 nights, charge all calendar days.', 'Dates and venue configuration confirmed', 'P0-07', 'Select package', 'Pricing & experiences', 20),
  ('P2-08', 'P2', 'pricing_experiences', 'ALL', 'coordinator', 'Model 2-night minimum, 3-night recommended or longer; calculate meal count by nights. Requote when dates change.', 'Pricing reflects exact stay duration', 'P2-01', 'Select package', 'Pricing & experiences', 21),
  ('P2-09', 'P2', 'pricing_experiences', 'ALL', 'coordinator', 'Maintain cost/revenue/profit dashboard; revise after each change.', 'Costs, revenue and margin update for all selections', 'P2-08', 'Select package', 'Pricing & experiences', 22),
  ('P4-02', 'P4', 'launch_enrollment', 'RETREATS', 'coordinator', 'Draft registration page/form and checkout in test mode; do not publish or accept live payment.', 'Mobile-ready page in test mode', 'P4-01', 'Select package', 'Launch & enrollment', 30),
  ('P6-01', 'P6', 'prepare', 'ALL', 'host', 'Maintain event attendee/host/staff roster; reconcile against confirmed bookings.', 'Complete guest roster', 'P0-08', 'Select package', 'Prepare for guests', 40),
  ('P10-01', 'P10', 'closeout', 'ALL', 'coordinator', 'After departure, reconcile actual host charges, guest receipts, deductions, vendor bills. Obtain settlement approval before host payout.', 'Signed final settlement', 'P7-02', 'Select package', 'Host & close out', 50)
) as t(code, phase, stage, route, role, action, done_when, pre, applic, jstage, sort)
on conflict (template_code) do nothing;