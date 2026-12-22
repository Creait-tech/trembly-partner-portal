-- ============================================================
-- Partner portal core: real sign-in (no shared preview admin), invites,
-- partner applications (vendors + co-hosts), directory, requests, messages,
-- guests & rooming, itinerary, payment tracking, cleaning turnovers.
-- ============================================================

-- ---------- 0. Close the preview-admin hole ----------
-- grant_demo_admin() was callable by anyone (even signed out) and made the shared
-- preview account an admin. Remove it and strip any role that account was given.
drop function if exists public.grant_demo_admin();
delete from public.user_roles ur using auth.users u
 where u.id = ur.user_id and u.email = 'demo@tremblybald.preview';

-- ---------- 1. Helpers ----------
create or replace function public.is_staff(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles ur
                 where ur.user_id = _uid and ur.role in ('admin','coordinator'));
$$;

create or replace function public.is_event_member(_event uuid, _uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select public.is_staff(_uid) or exists (
    select 1 from public.event_memberships em where em.event_id = _event and em.user_id = _uid);
$$;

-- Coordinators run events day to day, so they read and update every event like admins do.
drop policy if exists "Staff read all events" on public.retreat_events;
create policy "Staff read all events" on public.retreat_events
  for select to authenticated using (public.is_staff(auth.uid()));
drop policy if exists "Staff update all events" on public.retreat_events;
create policy "Staff update all events" on public.retreat_events
  for update to authenticated using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
drop policy if exists "Staff read all memberships" on public.event_memberships;
create policy "Staff read all memberships" on public.event_memberships
  for select to authenticated using (public.is_staff(auth.uid()));
drop policy if exists "Staff read all roles" on public.user_roles;
create policy "Staff read all roles" on public.user_roles
  for select to authenticated using (public.is_staff(auth.uid()));

-- ---------- 2. Profiles ----------
create table if not exists public.portal_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  full_name text, email text, phone text, business_name text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
alter table public.portal_profiles enable row level security;
create policy "Read own profile or staff" on public.portal_profiles for select to authenticated
  using (auth.uid() = user_id or public.is_staff(auth.uid()));
create policy "Insert own profile" on public.portal_profiles for insert to authenticated
  with check (auth.uid() = user_id);
create policy "Update own profile" on public.portal_profiles for update to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, update on public.portal_profiles to authenticated;
grant all on public.portal_profiles to service_role;
drop trigger if exists trg_profiles_updated on public.portal_profiles;
create trigger trg_profiles_updated before update on public.portal_profiles
  for each row execute function public.set_updated_at();

-- ---------- 3. Invites (the one way a role or an event is handed to a person) ----------
create table if not exists public.invites (
  id uuid primary key default gen_random_uuid(),
  email text not null check (position('@' in email) > 1),
  role public.app_role not null,
  event_id uuid references public.retreat_events(id) on delete cascade,
  note text,
  invited_by uuid default auth.uid() references auth.users(id) on delete set null,
  created_at timestamptz not null default now(),
  claimed_at timestamptz, claimed_by uuid references auth.users(id) on delete set null
);
create unique index if not exists invites_unique_open on public.invites
  (lower(email), role, coalesce(event_id, '00000000-0000-0000-0000-000000000000'::uuid))
  where claimed_at is null;
alter table public.invites enable row level security;
create policy "Staff read invites" on public.invites for select to authenticated
  using (public.is_staff(auth.uid()));
-- Coordinators can invite partners; only an admin can hand out admin or coordinator.
create policy "Staff create invites" on public.invites for insert to authenticated
  with check (public.is_staff(auth.uid())
              and (role not in ('admin','coordinator') or public.has_role(auth.uid(),'admin')));
create policy "Staff delete open invites" on public.invites for delete to authenticated
  using (public.is_staff(auth.uid()) and claimed_at is null
         and (role not in ('admin','coordinator') or public.has_role(auth.uid(),'admin')));
grant select, insert, delete on public.invites to authenticated;
grant all on public.invites to service_role;

-- Called by the app right after sign-in. Only a confirmed email can claim an invite,
-- so nobody can take a role by signing up with someone else's address.
create or replace function public.claim_my_invites()
returns integer language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _email text; _name text; _n integer := 0; r record;
begin
  if _uid is null then return 0; end if;
  select lower(u.email), u.raw_user_meta_data->>'full_name' into _email, _name
    from auth.users u where u.id = _uid and u.email_confirmed_at is not null;
  if _email is null then return 0; end if;

  insert into public.portal_profiles (user_id, email, full_name) values (_uid, _email, _name)
  on conflict (user_id) do update set email = excluded.email;

  for r in select * from public.invites i
            where lower(i.email) = _email and i.claimed_at is null
            for update loop
    insert into public.user_roles (user_id, role) values (_uid, r.role)
      on conflict (user_id, role) do nothing;
    if r.event_id is not null then
      insert into public.event_memberships (event_id, user_id, role) values (r.event_id, _uid, r.role)
        on conflict (event_id, user_id, role) do nothing;
    end if;
    update public.invites set claimed_at = now(), claimed_by = _uid where id = r.id;
    _n := _n + 1;
  end loop;
  return _n;
end;
$$;
revoke all on function public.claim_my_invites() from public, anon;
grant execute on function public.claim_my_invites() to authenticated;

-- Staff remove a role from a person (admin-only for admin/coordinator roles).
create or replace function public.revoke_role(_user uuid, _role public.app_role)
returns void language plpgsql security definer set search_path = public as $$
begin
  if not public.is_staff(auth.uid()) then raise exception 'Not allowed'; end if;
  if _role in ('admin','coordinator') and not public.has_role(auth.uid(),'admin') then
    raise exception 'Only an admin can remove this role';
  end if;
  if _role = 'admin' and _user = auth.uid() then
    raise exception 'You cannot remove your own admin role';
  end if;
  delete from public.user_roles where user_id = _user and role = _role;
end;
$$;
revoke all on function public.revoke_role(uuid, public.app_role) from public, anon;
grant execute on function public.revoke_role(uuid, public.app_role) to authenticated;

-- ---------- 4. Portal settings (links and labels staff can change without code) ----------
create table if not exists public.portal_settings (
  key text primary key, value text, updated_at timestamptz not null default now()
);
alter table public.portal_settings enable row level security;
create policy "Signed-in read settings" on public.portal_settings for select to authenticated using (true);
create policy "Staff write settings" on public.portal_settings for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
grant select, insert, update, delete on public.portal_settings to authenticated;
grant all on public.portal_settings to service_role;
insert into public.portal_settings (key, value) values
  ('affiliate_dashboard_url', ''),
  ('affiliate_signup_url', 'https://tremblybaldresorts.com/refer'),
  ('support_email', ''),
  ('support_phone', '')
on conflict (key) do nothing;

-- ---------- 5. Partner applications (vendors and co-hosts) ----------
create table if not exists public.partner_applications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  kind text not null check (kind in ('vendor','cohost')),
  status text not null default 'draft' check (status in
    ('draft','submitted','under_review','changes_requested','approved','declined','suspended')),
  reference text unique,
  data jsonb not null default '{}'::jsonb,        -- the applicant's working copy (private)
  published jsonb,                                 -- approved public snapshot shown in the directory
  has_pending_changes boolean not null default false,
  current_step integer not null default 1,
  display_name text, primary_category text, categories text[] not null default '{}',
  service_area text, summary text,
  insurance_expires_on date,
  admin_note text,
  submitted_at timestamptz, reviewed_at timestamptz,
  reviewed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now(),
  unique (user_id, kind)
);
alter table public.partner_applications enable row level security;
create policy "Read own application or staff" on public.partner_applications for select to authenticated
  using (auth.uid() = user_id or public.is_staff(auth.uid()));
-- All writes go through the functions below so status can never be set by the applicant.
grant select on public.partner_applications to authenticated;
grant all on public.partner_applications to service_role;
drop trigger if exists trg_partner_applications_updated on public.partner_applications;
create trigger trg_partner_applications_updated before update on public.partner_applications
  for each row execute function public.set_updated_at();

create table if not exists public.partner_application_log (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.partner_applications(id) on delete cascade,
  actor uuid references auth.users(id) on delete set null,
  action text not null, note text, created_at timestamptz not null default now()
);
alter table public.partner_application_log enable row level security;
create policy "Staff read application log" on public.partner_application_log for select to authenticated
  using (public.is_staff(auth.uid()));
grant select on public.partner_application_log to authenticated;
grant all on public.partner_application_log to service_role;

-- Fields that may appear in the directory. Contact details, addresses, tax and
-- insurance details are never published.
create or replace function public.partner_public_snapshot(_data jsonb)
returns jsonb language sql immutable as $$
  select coalesce(jsonb_object_agg(e.key, e.value), '{}'::jsonb)
  from jsonb_each(coalesce(_data, '{}'::jsonb)) e
  where e.key = any (array[
    'business_name','contact_name','primary_category','categories','short_bio','bio','mission',
    'history','years_in_business','services','service_area','travel_radius_miles','travel_fee',
    'notice_days','availability','equipment_notes','website','instagram','facebook',
    'photo_url','portfolio','group_size_min','group_size_max','diets','menus','meal_pricing',
    'staffing','retreat_experience_years','retreat_themes','group_size_range','location',
    'collaboration_preferences','specialties','languages','rate_notes']);
$$;

create or replace function public.save_partner_application(_kind text, _data jsonb, _step integer)
returns public.partner_applications language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _row public.partner_applications;
  _cats text[];
  _exists boolean;
begin
  if _uid is null then raise exception 'Sign in first'; end if;
  if _kind not in ('vendor','cohost') then raise exception 'Unknown application type'; end if;
  if pg_column_size(_data) > 200000 then raise exception 'Application is too large'; end if;

  select * into _row from public.partner_applications where user_id = _uid and kind = _kind for update;
  _exists := found;
  if _exists and _row.status in ('declined','suspended') then
    raise exception 'This application is closed. Contact the Trembly Bald team.';
  end if;

  select coalesce(array_agg(x), '{}') into _cats
    from jsonb_array_elements_text(
      case when jsonb_typeof(_data->'categories') = 'array' then _data->'categories' else '[]'::jsonb end) x;

  if not _exists then
    insert into public.partner_applications (user_id, kind, data, current_step, display_name,
      primary_category, categories, service_area, summary, insurance_expires_on)
    values (_uid, _kind, _data, greatest(coalesce(_step,1),1),
      nullif(coalesce(_data->>'business_name', _data->>'contact_name'), ''),
      nullif(_data->>'primary_category',''), _cats, nullif(_data->>'service_area',''),
      nullif(_data->>'short_bio',''), nullif(_data->>'insurance_expires_on','')::date)
    returning * into _row;
    insert into public.partner_application_log (application_id, actor, action) values (_row.id, _uid, 'started');
  else
    update public.partner_applications set
      data = _data,
      current_step = greatest(coalesce(_step, current_step), 1),
      display_name = nullif(coalesce(_data->>'business_name', _data->>'contact_name'), ''),
      primary_category = nullif(_data->>'primary_category',''),
      categories = _cats,
      service_area = nullif(_data->>'service_area',''),
      summary = nullif(_data->>'short_bio',''),
      insurance_expires_on = nullif(_data->>'insurance_expires_on','')::date,
      -- once approved, edits wait for the team before the directory changes
      has_pending_changes = case when status = 'approved' then true else has_pending_changes end
    where id = _row.id returning * into _row;
  end if;
  return _row;
end;
$$;
revoke all on function public.save_partner_application(text, jsonb, integer) from public, anon;
grant execute on function public.save_partner_application(text, jsonb, integer) to authenticated;

create or replace function public.submit_partner_application(_kind text)
returns public.partner_applications language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _row public.partner_applications;
begin
  select * into _row from public.partner_applications where user_id = _uid and kind = _kind for update;
  if not found then raise exception 'Start your application first'; end if;
  if _row.status not in ('draft','changes_requested') then
    raise exception 'This application has already been sent';
  end if;
  if coalesce(_row.display_name,'') = '' then raise exception 'Add your name or business name first'; end if;
  update public.partner_applications set
    status = 'submitted', submitted_at = now(), admin_note = null,
    reference = coalesce(reference,
      case when _kind = 'vendor' then 'TBV-' else 'TBC-' end
      || upper(substr(replace(id::text,'-',''), 1, 6)))
  where id = _row.id returning * into _row;
  insert into public.partner_application_log (application_id, actor, action) values (_row.id, _uid, 'submitted');
  return _row;
end;
$$;
revoke all on function public.submit_partner_application(text) from public, anon;
grant execute on function public.submit_partner_application(text) to authenticated;

-- Staff decisions. Approving publishes the public snapshot and grants the role;
-- declining or suspending takes the role away again.
create or replace function public.review_partner_application(_id uuid, _action text, _note text)
returns public.partner_applications language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _row public.partner_applications;
  _role public.app_role;
begin
  if not public.is_staff(_uid) then raise exception 'Not allowed'; end if;
  select * into _row from public.partner_applications where id = _id for update;
  if not found then raise exception 'Application not found'; end if;
  _role := _row.kind::public.app_role;

  if _action = 'under_review' then
    update public.partner_applications set status = 'under_review' where id = _id;
  elsif _action = 'request_changes' then
    if coalesce(trim(_note),'') = '' then raise exception 'Say what needs to change'; end if;
    update public.partner_applications set status = 'changes_requested', admin_note = _note where id = _id;
  elsif _action in ('approve','reinstate') then
    update public.partner_applications set status = 'approved',
      published = public.partner_public_snapshot(data), has_pending_changes = false,
      admin_note = nullif(trim(coalesce(_note,'')),'') where id = _id;
    insert into public.user_roles (user_id, role) values (_row.user_id, _role)
      on conflict (user_id, role) do nothing;
  elsif _action = 'keep_published' then
    -- reject pending edits but keep the approved listing as it is
    update public.partner_applications set has_pending_changes = false,
      admin_note = nullif(trim(coalesce(_note,'')),'') where id = _id;
  elsif _action in ('decline','suspend') then
    update public.partner_applications set
      status = case when _action = 'decline' then 'declined' else 'suspended' end,
      admin_note = nullif(trim(coalesce(_note,'')),'') where id = _id;
    delete from public.user_roles where user_id = _row.user_id and role = _role;
  else
    raise exception 'Unknown action';
  end if;

  update public.partner_applications set reviewed_at = now(), reviewed_by = _uid where id = _id
    returning * into _row;
  insert into public.partner_application_log (application_id, actor, action, note)
    values (_id, _uid, _action, nullif(trim(coalesce(_note,'')),''));
  return _row;
end;
$$;
revoke all on function public.review_partner_application(uuid, text, text) from public, anon;
grant execute on function public.review_partner_application(uuid, text, text) to authenticated;

-- Private documents (insurance, licences, W-9). Files live in storage; this is the index.
create table if not exists public.partner_documents (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.partner_applications(id) on delete cascade,
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  doc_type text not null, file_name text not null, storage_path text not null,
  expires_on date, created_at timestamptz not null default now()
);
alter table public.partner_documents enable row level security;
create policy "Owner or staff read documents" on public.partner_documents for select to authenticated
  using (auth.uid() = user_id or public.is_staff(auth.uid()));
create policy "Owner adds documents" on public.partner_documents for insert to authenticated
  with check (auth.uid() = user_id and exists (
    select 1 from public.partner_applications a where a.id = application_id and a.user_id = auth.uid()));
create policy "Owner or staff remove documents" on public.partner_documents for delete to authenticated
  using (auth.uid() = user_id or public.is_staff(auth.uid()));
grant select, insert, delete on public.partner_documents to authenticated;
grant all on public.partner_documents to service_role;

-- ---------- 6. Directory, favourites, requests, messages ----------
create table if not exists public.partner_favorites (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  application_id uuid not null references public.partner_applications(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, application_id)
);
alter table public.partner_favorites enable row level security;
create policy "Own favourites" on public.partner_favorites for all to authenticated
  using (auth.uid() = user_id) with check (auth.uid() = user_id);
grant select, insert, delete on public.partner_favorites to authenticated;
grant all on public.partner_favorites to service_role;

-- Who may browse: hosts, co-hosts and staff. Vendors do not see other vendors.
create or replace function public.can_browse_partners(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = _uid
                 and ur.role in ('admin','coordinator','host','cohost'));
$$;

create or replace function public.partner_directory(_kind text)
returns table (id uuid, kind text, display_name text, primary_category text, categories text[],
               service_area text, summary text, published jsonb, is_favorite boolean)
language sql stable security definer set search_path = public as $$
  select a.id, a.kind,
         coalesce(a.published->>'business_name', a.published->>'contact_name', a.display_name),
         coalesce(a.published->>'primary_category', a.primary_category),
         a.categories, coalesce(a.published->>'service_area', a.service_area),
         coalesce(a.published->>'short_bio', a.summary), a.published,
         exists (select 1 from public.partner_favorites f
                 where f.user_id = auth.uid() and f.application_id = a.id)
  from public.partner_applications a
  where a.kind = _kind and a.status = 'approved' and a.published is not null
    and public.can_browse_partners(auth.uid())
    and a.user_id <> auth.uid()
  order by 3;
$$;
revoke all on function public.partner_directory(text) from public, anon;
grant execute on function public.partner_directory(text) to authenticated;

create table if not exists public.partner_requests (
  id uuid primary key default gen_random_uuid(),
  application_id uuid not null references public.partner_applications(id) on delete cascade,
  from_user uuid not null references auth.users(id) on delete cascade,
  to_user uuid not null references auth.users(id) on delete cascade,
  from_name text, to_name text,
  kind text not null check (kind in ('inquiry','collab')),
  event_id uuid references public.retreat_events(id) on delete set null,
  subject text not null check (char_length(subject) between 1 and 200),
  message text not null check (char_length(message) between 1 and 4000),
  details jsonb not null default '{}'::jsonb,
  status text not null default 'pending' check (status in ('pending','accepted','declined','withdrawn')),
  shared_contact jsonb,          -- filled in only once the request is accepted
  created_at timestamptz not null default now(), responded_at timestamptz
);
alter table public.partner_requests enable row level security;
create policy "Parties or staff read requests" on public.partner_requests for select to authenticated
  using (auth.uid() in (from_user, to_user) or public.is_staff(auth.uid()));
grant select on public.partner_requests to authenticated;
grant all on public.partner_requests to service_role;
create index if not exists partner_requests_to_idx on public.partner_requests (to_user, status);
create index if not exists partner_requests_from_idx on public.partner_requests (from_user, status);

create or replace function public.send_partner_request(
  _application_id uuid, _kind text, _subject text, _message text, _details jsonb, _event_id uuid)
returns public.partner_requests language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _app public.partner_applications;
  _row public.partner_requests;
  _name text;
begin
  if not public.can_browse_partners(_uid) then raise exception 'Not allowed'; end if;
  select * into _app from public.partner_applications where id = _application_id and status = 'approved';
  if not found then raise exception 'This partner is not available'; end if;
  if _app.user_id = _uid then raise exception 'You cannot send a request to yourself'; end if;
  if _event_id is not null and not public.is_event_member(_event_id, _uid) then
    raise exception 'That retreat is not yours';
  end if;
  if (select count(*) from public.partner_requests
       where from_user = _uid and created_at > now() - interval '1 day') >= 25 then
    raise exception 'You have sent a lot of requests today. Try again tomorrow.';
  end if;
  select coalesce(nullif(p.business_name,''), nullif(p.full_name,''), 'A Trembly Bald host')
    into _name from public.portal_profiles p where p.user_id = _uid;
  insert into public.partner_requests (application_id, from_user, to_user, from_name, to_name,
      kind, event_id, subject, message, details)
  values (_application_id, _uid, _app.user_id, coalesce(_name, 'A Trembly Bald host'),
      _app.display_name, case when _kind = 'collab' then 'collab' else 'inquiry' end, _event_id,
      _subject, _message, coalesce(_details, '{}'::jsonb))
  returning * into _row;
  insert into public.notifications (user_id, event_id, type, title, body)
    values (_app.user_id, null, 'partner_request', 'New request: ' || _subject, left(_message, 300));
  return _row;
end;
$$;
revoke all on function public.send_partner_request(uuid, text, text, text, jsonb, uuid) from public, anon;
grant execute on function public.send_partner_request(uuid, text, text, text, jsonb, uuid) to authenticated;

-- The partner answers. Contact details are exchanged only when they accept.
create or replace function public.respond_partner_request(_id uuid, _accept boolean)
returns public.partner_requests language plpgsql security definer set search_path = public as $$
declare
  _uid uuid := auth.uid();
  _row public.partner_requests;
  _contact jsonb;
begin
  select * into _row from public.partner_requests where id = _id for update;
  if not found or _row.to_user <> _uid then raise exception 'Request not found'; end if;
  if _row.status <> 'pending' then raise exception 'This request was already answered'; end if;
  if _accept then
    select jsonb_build_object(
      'partner', jsonb_build_object('name', a.display_name, 'email', coalesce(a.data->>'email', pt.email),
                                    'phone', coalesce(a.data->>'phone', pt.phone)),
      'requester', jsonb_build_object('name', _row.from_name, 'email', pf.email, 'phone', pf.phone))
    into _contact
    from public.partner_applications a
    left join public.portal_profiles pt on pt.user_id = a.user_id
    left join public.portal_profiles pf on pf.user_id = _row.from_user
    where a.id = _row.application_id;
  end if;
  update public.partner_requests set
    status = case when _accept then 'accepted' else 'declined' end,
    shared_contact = _contact, responded_at = now()
  where id = _id returning * into _row;
  insert into public.notifications (user_id, event_id, type, title, body)
    values (_row.from_user, null, 'partner_request',
      coalesce(_row.to_name,'A partner') || case when _accept then ' accepted your request' else ' declined your request' end,
      _row.subject);
  return _row;
end;
$$;
revoke all on function public.respond_partner_request(uuid, boolean) from public, anon;
grant execute on function public.respond_partner_request(uuid, boolean) to authenticated;

create or replace function public.withdraw_partner_request(_id uuid)
returns void language plpgsql security definer set search_path = public as $$
begin
  update public.partner_requests set status = 'withdrawn', responded_at = now()
   where id = _id and from_user = auth.uid() and status = 'pending';
  if not found then raise exception 'Request not found'; end if;
end;
$$;
revoke all on function public.withdraw_partner_request(uuid) from public, anon;
grant execute on function public.withdraw_partner_request(uuid) to authenticated;

-- Messages belong either to a retreat (host <-> Trembly Bald team) or to an accepted request.
create table if not exists public.portal_messages (
  id uuid primary key default gen_random_uuid(),
  event_id uuid references public.retreat_events(id) on delete cascade,
  request_id uuid references public.partner_requests(id) on delete cascade,
  sender uuid not null default auth.uid() references auth.users(id) on delete cascade,
  sender_name text,
  body text not null check (char_length(body) between 1 and 4000),
  created_at timestamptz not null default now(),
  check ((event_id is not null)::int + (request_id is not null)::int = 1)
);
create index if not exists messages_event_idx on public.portal_messages (event_id, created_at);
create index if not exists messages_request_idx on public.portal_messages (request_id, created_at);
alter table public.portal_messages enable row level security;

create or replace function public.can_use_thread(_event uuid, _request uuid, _uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select case
    when _event is not null then public.is_event_member(_event, _uid)
    when _request is not null then exists (
      select 1 from public.partner_requests r
      where r.id = _request and r.status = 'accepted' and _uid in (r.from_user, r.to_user))
    else false end;
$$;
create policy "Thread members read messages" on public.portal_messages for select to authenticated
  using (public.can_use_thread(event_id, request_id, auth.uid())
         or (request_id is not null and public.is_staff(auth.uid())));
create policy "Thread members send messages" on public.portal_messages for insert to authenticated
  with check (sender = auth.uid() and public.can_use_thread(event_id, request_id, auth.uid()));
grant select, insert on public.portal_messages to authenticated;
grant all on public.portal_messages to service_role;

-- ---------- 7. Cabins (simple inventory for rooming and cleaning) ----------
create table if not exists public.portal_cabins (
  id uuid primary key default gen_random_uuid(),
  number integer, name text not null unique,
  bedrooms integer not null default 1, beds integer not null default 1,
  max_guests integer not null default 2, sleeps_guests boolean not null default true,
  notes text, active boolean not null default true, sort_order integer not null default 0
);
alter table public.portal_cabins enable row level security;
create policy "Signed-in read cabins" on public.portal_cabins for select to authenticated using (true);
create policy "Staff manage cabins" on public.portal_cabins for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
grant select, insert, update, delete on public.portal_cabins to authenticated;
grant all on public.portal_cabins to service_role;
-- Same inventory the website and the profit calculator use: 22 bedrooms, 31 beds, 62 max.
insert into public.portal_cabins (number, name, bedrooms, beds, max_guests, sleeps_guests, sort_order) values
  (1,  'Red Top',          1, 1, 2,  true, 1),
  (3,  'Curahee',          2, 3, 6,  true, 2),
  (4,  'Stagecoach Inn',   3, 4, 8,  true, 3),
  (5,  'Stephens Summit',  2, 2, 4,  true, 4),
  (7,  'The Lodge',        8, 13, 26, true, 5),
  (8,  'Toccoa Peak',      1, 1, 2,  true, 6),
  (9,  'Livingston',       1, 1, 2,  true, 7),
  (10, 'North Springs',    1, 2, 4,  true, 8),
  (11, 'Amos',             2, 3, 6,  true, 9),
  (12, 'Red Boiling',      1, 1, 2,  true, 10),
  (6,  'The Chapel',       0, 0, 0,  false, 11)
on conflict (name) do nothing;

-- ---------- 8. Guests & rooming ----------
alter table public.retreat_events
  add column if not exists registration_token uuid not null default gen_random_uuid(),
  add column if not exists registration_open boolean not null default false,
  add column if not exists registration_note text,
  add column if not exists guest_capacity integer;
create unique index if not exists retreat_events_registration_token_idx
  on public.retreat_events (registration_token);

create table if not exists public.guests (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.retreat_events(id) on delete cascade,
  full_name text not null check (char_length(full_name) between 1 and 200),
  email text, phone text,
  guest_type text not null default 'guest' check (guest_type in ('guest','host','staff','facilitator')),
  status text not null default 'registered' check (status in ('registered','confirmed','waitlist','cancelled')),
  source text not null default 'host' check (source in ('host','registration')),
  dietary text, allergies text, accessibility text, roommate_request text,
  emergency_contact_name text, emergency_contact_phone text, arrival_notes text,
  accommodation_category_id uuid references public.accommodation_categories(id) on delete set null,
  cabin_id uuid references public.portal_cabins(id) on delete set null,
  room_label text,
  waiver_signed boolean not null default false,
  payment_status text not null default 'unpaid' check (payment_status in ('unpaid','deposit','paid','comped','refunded')),
  ticket_price_cents bigint, amount_paid_cents bigint not null default 0,
  notes text,
  created_at timestamptz not null default now(), updated_at timestamptz not null default now()
);
create index if not exists guests_event_idx on public.guests (event_id);
alter table public.guests enable row level security;
create policy "Event members manage guests" on public.guests for all to authenticated
  using (public.is_event_member(event_id, auth.uid()) or public.has_role(auth.uid(),'guest_services'))
  with check (public.is_event_member(event_id, auth.uid()) or public.has_role(auth.uid(),'guest_services'));
grant select, insert, update, delete on public.guests to authenticated;
grant all on public.guests to service_role;
drop trigger if exists trg_guests_updated on public.guests;
create trigger trg_guests_updated before update on public.guests
  for each row execute function public.set_updated_at();

-- Guests never get a login. The host shares one link; these two functions are all a
-- visitor can reach, and they expose only what the registration page needs.
create or replace function public.registration_info(_token uuid)
returns jsonb language sql stable security definer set search_path = public as $$
  select jsonb_build_object(
    'name', e.name, 'arrival_date', e.arrival_date, 'departure_date', e.departure_date,
    'open', e.registration_open, 'note', e.registration_note,
    'full', e.guest_capacity is not null and (
      select count(*) from public.guests g
       where g.event_id = e.id and g.guest_type = 'guest' and g.status <> 'cancelled') >= e.guest_capacity,
    'room_types', (
      select coalesce(jsonb_agg(jsonb_build_object('id', c.id, 'name', c.name, 'description', c.description)
                                order by c.sort_order), '[]'::jsonb)
      from public.accommodation_categories c where c.active))
  from public.retreat_events e where e.registration_token = _token;
$$;
revoke all on function public.registration_info(uuid) from public;
grant execute on function public.registration_info(uuid) to anon, authenticated;

create or replace function public.register_guest(_token uuid, _payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  _event public.retreat_events;
  _count integer; _status text := 'registered'; _name text; _email text; _cat uuid;
begin
  select * into _event from public.retreat_events where registration_token = _token;
  if not found then raise exception 'This registration link is not valid'; end if;
  if not _event.registration_open then raise exception 'Registration is closed for this retreat'; end if;

  _name := trim(coalesce(_payload->>'full_name',''));
  _email := lower(trim(coalesce(_payload->>'email','')));
  if char_length(_name) < 2 or char_length(_name) > 200 then raise exception 'Please enter your full name'; end if;
  if position('@' in _email) < 2 or char_length(_email) > 320 then raise exception 'Please enter a valid email'; end if;
  if pg_column_size(_payload) > 20000 then raise exception 'That is too much text'; end if;

  if exists (select 1 from public.guests g where g.event_id = _event.id
             and lower(g.email) = _email and g.status <> 'cancelled') then
    return jsonb_build_object('status', 'already_registered');
  end if;

  select count(*) into _count from public.guests g
   where g.event_id = _event.id and g.guest_type = 'guest' and g.status <> 'cancelled';
  if _count >= 500 then raise exception 'Registration is closed for this retreat'; end if;
  if _event.guest_capacity is not null and _count >= _event.guest_capacity then _status := 'waitlist'; end if;

  select c.id into _cat from public.accommodation_categories c
   where c.active and c.id::text = _payload->>'accommodation_category_id';

  insert into public.guests (event_id, full_name, email, phone, status, source, dietary, allergies,
    accessibility, roommate_request, emergency_contact_name, emergency_contact_phone, arrival_notes,
    accommodation_category_id, waiver_signed)
  values (_event.id, _name, _email, left(_payload->>'phone', 40), _status, 'registration',
    left(_payload->>'dietary', 1000), left(_payload->>'allergies', 1000),
    left(_payload->>'accessibility', 1000), left(_payload->>'roommate_request', 500),
    left(_payload->>'emergency_contact_name', 200), left(_payload->>'emergency_contact_phone', 40),
    left(_payload->>'arrival_notes', 1000), _cat, false);
  return jsonb_build_object('status', _status);
end;
$$;
revoke all on function public.register_guest(uuid, jsonb) from public;
grant execute on function public.register_guest(uuid, jsonb) to anon, authenticated;

-- ---------- 9. Itinerary, design answers, payment tracking ----------
create table if not exists public.itinerary_entries (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.retreat_events(id) on delete cascade,
  day date not null, start_time time, end_time time,
  title text not null check (char_length(title) between 1 and 200),
  kind text not null default 'session' check (kind in ('arrival','departure','meal','session','activity','free','other')),
  location text, notes text,
  visible_to_guests boolean not null default true,
  created_at timestamptz not null default now()
);
create index if not exists itinerary_event_idx on public.itinerary_entries (event_id, day, start_time);
alter table public.itinerary_entries enable row level security;
create policy "Event members manage itinerary" on public.itinerary_entries for all to authenticated
  using (public.is_event_member(event_id, auth.uid())) with check (public.is_event_member(event_id, auth.uid()));
grant select, insert, update, delete on public.itinerary_entries to authenticated;
grant all on public.itinerary_entries to service_role;

create table if not exists public.event_answers (
  event_id uuid not null references public.retreat_events(id) on delete cascade,
  question_key text not null, answer text,
  updated_by uuid default auth.uid() references auth.users(id) on delete set null,
  updated_at timestamptz not null default now(),
  primary key (event_id, question_key)
);
alter table public.event_answers enable row level security;
create policy "Event members manage answers" on public.event_answers for all to authenticated
  using (public.is_event_member(event_id, auth.uid())) with check (public.is_event_member(event_id, auth.uid()));
grant select, insert, update, delete on public.event_answers to authenticated;
grant all on public.event_answers to service_role;

-- Money is collected in CreaitOS. This table only shows the host what is due and what is paid.
create table if not exists public.payment_milestones (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.retreat_events(id) on delete cascade,
  label text not null, amount_cents bigint not null default 0, due_date date,
  status text not null default 'due' check (status in ('due','paid','waived')),
  paid_at timestamptz, pay_url text, sort_order integer not null default 0,
  created_at timestamptz not null default now()
);
alter table public.payment_milestones enable row level security;
create policy "Event members read milestones" on public.payment_milestones for select to authenticated
  using (public.is_event_member(event_id, auth.uid()) or public.has_role(auth.uid(),'finance'));
create policy "Staff manage milestones" on public.payment_milestones for all to authenticated
  using (public.is_staff(auth.uid()) or public.has_role(auth.uid(),'finance'))
  with check (public.is_staff(auth.uid()) or public.has_role(auth.uid(),'finance'));
grant select, insert, update, delete on public.payment_milestones to authenticated;
grant all on public.payment_milestones to service_role;

-- ---------- 10. Cleaning ----------
create table if not exists public.cleaning_checklist_items (
  id uuid primary key default gen_random_uuid(),
  label text not null, sort_order integer not null default 0, active boolean not null default true
);
alter table public.cleaning_checklist_items enable row level security;
create policy "Signed-in read checklist" on public.cleaning_checklist_items for select to authenticated using (true);
create policy "Staff manage checklist" on public.cleaning_checklist_items for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
grant select, insert, update, delete on public.cleaning_checklist_items to authenticated;
grant all on public.cleaning_checklist_items to service_role;
insert into public.cleaning_checklist_items (label, sort_order)
select v.label, v.sort from (values
  ('Strip beds and start laundry', 1), ('Make every bed with fresh linens', 2),
  ('Clean and disinfect bathrooms', 3), ('Restock towels, toilet paper and soap', 4),
  ('Wipe kitchen surfaces, sink and appliances', 5), ('Empty fridge and all trash', 6),
  ('Dust, sweep and mop floors', 7), ('Check fireplace, porch and outdoor seating', 8),
  ('Check lights, heat or air, and smoke detector', 9), ('Lock up and report anything broken or missing', 10)
) as v(label, sort)
where not exists (select 1 from public.cleaning_checklist_items);

create table if not exists public.portal_turnovers (
  id uuid primary key default gen_random_uuid(),
  cabin_id uuid not null references public.portal_cabins(id) on delete cascade,
  service_date date not null, ready_by time,
  event_id uuid references public.retreat_events(id) on delete set null,
  assigned_to uuid references auth.users(id) on delete set null,
  status text not null default 'scheduled' check (status in ('scheduled','in_progress','done','issue')),
  checklist jsonb not null default '[]'::jsonb,   -- [{label, done}]
  notes text, completed_at timestamptz,
  completed_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create index if not exists turnovers_date_idx on public.portal_turnovers (service_date);
alter table public.portal_turnovers enable row level security;

create or replace function public.is_cleaning_crew(_uid uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles ur where ur.user_id = _uid
                 and ur.role in ('cleaner','property_ops'));
$$;
create policy "Staff manage turnovers" on public.portal_turnovers for all to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
-- Crew see jobs given to them and open jobs nobody has taken yet.
create policy "Crew read turnovers" on public.portal_turnovers for select to authenticated
  using (public.is_cleaning_crew(auth.uid()) and (assigned_to = auth.uid() or assigned_to is null));
create policy "Crew update own turnovers" on public.portal_turnovers for update to authenticated
  using (public.is_cleaning_crew(auth.uid()) and (assigned_to = auth.uid() or assigned_to is null))
  with check (public.is_cleaning_crew(auth.uid()) and assigned_to = auth.uid());
grant select, insert, update, delete on public.portal_turnovers to authenticated;
grant all on public.portal_turnovers to service_role;

-- New jobs start with the current checklist.
create or replace function public.fill_turnover_checklist()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.checklist is null or new.checklist = '[]'::jsonb then
    select coalesce(jsonb_agg(jsonb_build_object('label', c.label, 'done', false) order by c.sort_order), '[]'::jsonb)
      into new.checklist from public.cleaning_checklist_items c where c.active;
  end if;
  return new;
end;
$$;
drop trigger if exists trg_turnover_checklist on public.portal_turnovers;
create trigger trg_turnover_checklist before insert on public.portal_turnovers
  for each row execute function public.fill_turnover_checklist();

create table if not exists public.cleaning_reports (
  id uuid primary key default gen_random_uuid(),
  turnover_id uuid references public.portal_turnovers(id) on delete set null,
  cabin_id uuid references public.portal_cabins(id) on delete set null,
  reported_by uuid not null default auth.uid() references auth.users(id) on delete cascade,
  kind text not null default 'damage' check (kind in ('damage','supplies','other')),
  note text not null check (char_length(note) between 1 and 2000),
  photo_path text,
  status text not null default 'open' check (status in ('open','resolved')),
  created_at timestamptz not null default now()
);
alter table public.cleaning_reports enable row level security;
create policy "Reporter or staff read reports" on public.cleaning_reports for select to authenticated
  using (reported_by = auth.uid() or public.is_staff(auth.uid()));
create policy "Crew file reports" on public.cleaning_reports for insert to authenticated
  with check (reported_by = auth.uid() and (public.is_cleaning_crew(auth.uid()) or public.is_staff(auth.uid())));
create policy "Staff resolve reports" on public.cleaning_reports for update to authenticated
  using (public.is_staff(auth.uid())) with check (public.is_staff(auth.uid()));
grant select, insert, update on public.cleaning_reports to authenticated;
grant all on public.cleaning_reports to service_role;
