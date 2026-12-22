-- Access-rule tests. Run against a scratch database after the migrations:
--   psql -v ON_ERROR_STOP=1 -f supabase/tests/rls_test.sql
-- Every check raises an exception on failure, so reaching the last line means all passed.
\set QUIET 1
set client_min_messages = warning;

create or replace function pg_temp.as_user(_uid uuid) returns void language plpgsql as $$
begin
  perform set_config('request.jwt.claim.sub', coalesce(_uid::text, ''), false);
  if _uid is null then execute 'set role anon'; else execute 'set role authenticated'; end if;
end $$;
create or replace function pg_temp.ok(_cond boolean, _what text) returns void language plpgsql as $$
begin if _cond is not true then raise exception 'FAILED: %', _what; end if; end $$;
create or replace function pg_temp.denied(_sql text, _what text) returns void language plpgsql as $$
declare _n bigint;
begin
  begin
    execute _sql; get diagnostics _n = row_count;
  exception when others then return;   -- refused outright: good
  end;
  if _n > 0 then raise exception 'FAILED (should be refused): %', _what; end if;
end $$;

-- People
insert into auth.users (id, email, email_confirmed_at, raw_user_meta_data) values
  ('00000000-0000-0000-0000-0000000000a1', 'admin@test.local',  now(), '{"full_name":"Ada Admin"}'),
  ('00000000-0000-0000-0000-0000000000b1', 'host1@test.local',  now(), '{"full_name":"Hana Host"}'),
  ('00000000-0000-0000-0000-0000000000b2', 'host2@test.local',  now(), '{"full_name":"Hugo Host"}'),
  ('00000000-0000-0000-0000-0000000000c1', 'vendor@test.local', now(), '{"full_name":"Vera Vendor"}'),
  ('00000000-0000-0000-0000-0000000000c2', 'vendor2@test.local',now(), '{"full_name":"Vik Vendor"}'),
  ('00000000-0000-0000-0000-0000000000d1', 'cohost@test.local', now(), '{"full_name":"Cora Cohost"}'),
  ('00000000-0000-0000-0000-0000000000e1', 'clean1@test.local', now(), '{"full_name":"Cleo Cleaner"}'),
  ('00000000-0000-0000-0000-0000000000e2', 'clean2@test.local', now(), '{"full_name":"Cal Cleaner"}'),
  ('00000000-0000-0000-0000-0000000000f1', 'nobody@test.local', now(), '{"full_name":"Ned Nobody"}'),
  ('00000000-0000-0000-0000-0000000000f2', 'unconfirmed@test.local', null, '{"full_name":"Una Unconfirmed"}');
insert into public.user_roles (user_id, role) values ('00000000-0000-0000-0000-0000000000a1', 'admin');
insert into public.retreat_events (id, name, arrival_date, departure_date) values
  ('10000000-0000-0000-0000-000000000001', 'Retreat One', '2027-04-09', '2027-04-12'),
  ('10000000-0000-0000-0000-000000000002', 'Retreat Two', '2027-05-01', '2027-05-04');

-- 1. The old open door is gone
select pg_temp.ok(not exists (select 1 from pg_proc where proname = 'grant_demo_admin'), 'grant_demo_admin removed');

-- 2. Invites: only staff create them; only a confirmed matching email claims them
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.invites (email, role, event_id) values
  ('Host1@Test.local', 'host', '10000000-0000-0000-0000-000000000001'),
  ('host2@test.local', 'host', '10000000-0000-0000-0000-000000000002'),
  ('cohost@test.local', 'cohost', '10000000-0000-0000-0000-000000000001'),
  ('clean1@test.local', 'cleaner', null), ('clean2@test.local', 'cleaner', null),
  ('unconfirmed@test.local', 'admin', null);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.denied($$insert into public.invites (email, role) values ('nobody@test.local','admin')$$, 'non-staff creating an invite');
select pg_temp.ok((select count(*) from public.invites) = 0, 'non-staff cannot read invites');
select pg_temp.ok(public.claim_my_invites() = 0, 'no invite, nothing claimed');
select pg_temp.denied($$insert into public.user_roles (user_id, role) values (auth.uid(),'admin')$$, 'self-granting admin');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f2');
select pg_temp.ok(public.claim_my_invites() = 0, 'unconfirmed email cannot claim an admin invite');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok(public.claim_my_invites() = 1, 'host1 claims (case-insensitive email)');
select pg_temp.ok(public.claim_my_invites() = 0, 'claiming twice does nothing');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2'); select public.claim_my_invites();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1'); select public.claim_my_invites();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e1'); select public.claim_my_invites();
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2'); select public.claim_my_invites();

-- 3. Hosts see only their own retreat and its guests
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.retreat_events) = 1, 'host1 sees one retreat');
insert into public.guests (event_id, full_name, email) values ('10000000-0000-0000-0000-000000000001', 'Gia Guest', 'gia@test.local');
select pg_temp.denied($$insert into public.guests (event_id, full_name) values ('10000000-0000-0000-0000-000000000002','Sneaky')$$, 'host1 adding a guest to retreat two');
select pg_temp.denied($$update public.retreat_events set contracted_fee_cents = 1$$, 'host changing the agreed price');
select pg_temp.denied($$update public.retreat_events set approved_discount_percent = 50$$, 'host changing the discount');
update public.retreat_events set guest_capacity = 20;
select pg_temp.ok((select guest_capacity from public.retreat_events) = 20, 'host can still edit their own plan');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok((select count(*) from public.guests) = 0, 'host2 cannot see host1 guests');
select pg_temp.denied($$update public.guests set full_name = 'x'$$, 'host2 editing host1 guests');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000d1');
select pg_temp.ok((select count(*) from public.guests) = 1, 'co-host on retreat one sees its guests');

-- 4. Public registration link
select pg_temp.as_user(null);
select pg_temp.denied($$select * from public.guests$$, 'signed-out visitor reading guests');
select pg_temp.denied($$select * from public.retreat_events$$, 'signed-out visitor reading retreats');
select pg_temp.ok(public.registration_info('00000000-0000-0000-0000-000000000000') is null, 'unknown link shows nothing');
select pg_temp.denied($$select public.register_guest((select registration_token from public.retreat_events limit 1), '{"full_name":"A B","email":"a@b.co"}')$$, 'registering while closed');
reset role;
update public.retreat_events set registration_open = true, guest_capacity = 2 where id = '10000000-0000-0000-0000-000000000001';
select registration_token as tok from public.retreat_events where id = '10000000-0000-0000-0000-000000000001' \gset
select pg_temp.as_user(null);
select pg_temp.ok((public.registration_info(:'tok')->>'name') = 'Retreat One', 'link shows the retreat name');
select pg_temp.ok((public.register_guest(:'tok', '{"full_name":"Rae Reg","email":"rae@test.local","dietary":"vegan"}')->>'status') = 'registered', 'guest registers');
select pg_temp.ok((public.register_guest(:'tok', '{"full_name":"Rae Reg","email":"RAE@test.local"}')->>'status') = 'already_registered', 'same email is not added twice');
select pg_temp.ok((public.register_guest(:'tok', '{"full_name":"Wes Wait","email":"wes@test.local"}')->>'status') = 'waitlist', 'over capacity goes to the waitlist');
select pg_temp.denied($$select public.register_guest('00000000-0000-0000-0000-000000000000', '{"full_name":"A B","email":"a@b.co"}')$$, 'registering with a bad link');

-- 5. Partner applications
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select public.save_partner_application('vendor', '{"business_name":"Vera Catering","email":"private@vera.test","phone":"555-0101","primary_category":"Catering","categories":["Catering","Private Chef"],"short_bio":"Farm to table","tax_id":"12-3456789","insurance_expires_on":"2027-06-30"}', 3);
select pg_temp.denied($$update public.partner_applications set status = 'approved'$$, 'vendor approving their own application');
select pg_temp.denied($$select public.review_partner_application((select id from public.partner_applications limit 1), 'approve', null)$$, 'vendor calling the review function');
select pg_temp.ok((public.submit_partner_application('vendor')).status = 'submitted', 'vendor submits');
select pg_temp.ok((select reference from public.partner_applications) like 'TBV-%', 'reference assigned');
select pg_temp.ok(not public.has_role(auth.uid(), 'vendor'), 'no vendor role before approval');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select public.save_partner_application('vendor', '{"business_name":"Vik Photo","primary_category":"Photography"}', 1);
select pg_temp.ok((select count(*) from public.partner_applications) = 1, 'vendors see only their own application');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.partner_applications) = 0, 'hosts cannot read raw applications');
select pg_temp.ok((select count(*) from public.partner_directory('vendor')) = 0, 'unapproved vendors are not listed');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select id as app from public.partner_applications where display_name = 'Vera Catering' \gset
select pg_temp.ok((public.review_partner_application(:'app', 'approve', null)).status = 'approved', 'admin approves');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.partner_directory('vendor')) = 1, 'approved vendor is listed for hosts');
select pg_temp.ok((select published ? 'email' or published ? 'phone' or published ? 'tax_id' from public.partner_directory('vendor')) = false, 'directory hides contact and tax details');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c2');
select pg_temp.ok((select count(*) from public.partner_directory('vendor')) = 0, 'vendors cannot browse other vendors');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000f1');
select pg_temp.ok((select count(*) from public.partner_directory('vendor')) = 0, 'people with no role cannot browse');

-- 6. Requests and messages
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select (public.send_partner_request(:'app', 'inquiry', 'Catering for April', 'Can you cater 20 guests?', '{"guests":20}', '10000000-0000-0000-0000-000000000001')).id as req \gset
select pg_temp.ok((select shared_contact is null from public.partner_requests), 'no contact details before acceptance');
select pg_temp.denied(format($$insert into public.portal_messages (request_id, body) values (%L, 'hi')$$, :'req'), 'messaging before acceptance');
select pg_temp.denied($$select public.send_partner_request((select id from public.partner_applications limit 1), 'inquiry', 's', 'm', '{}', '10000000-0000-0000-0000-000000000002')$$, 'attaching someone else''s retreat');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok((select count(*) from public.partner_requests) = 0, 'other hosts cannot see the request');
select pg_temp.denied(format($$select public.respond_partner_request(%L, true)$$, :'req'), 'a stranger answering the request');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.ok((public.respond_partner_request(:'req', true)).status = 'accepted', 'vendor accepts');
select pg_temp.ok((select shared_contact->'partner'->>'email' from public.partner_requests) = 'private@vera.test', 'contact shared after acceptance');
insert into public.portal_messages (request_id, body) values (:'req', 'Happy to help');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.portal_messages) = 1, 'host reads the vendor message');
insert into public.portal_messages (event_id, body) values ('10000000-0000-0000-0000-000000000001', 'Question for the team');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok((select count(*) from public.portal_messages) = 0, 'other hosts read no messages');
select pg_temp.denied($$insert into public.portal_messages (event_id, body) values ('10000000-0000-0000-0000-000000000001', 'x')$$, 'posting in another retreat''s thread');

-- 7. Suspension removes access
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
select public.review_partner_application(:'app', 'suspend', 'Insurance lapsed');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.partner_directory('vendor')) = 0, 'suspended vendor leaves the directory');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000c1');
select pg_temp.ok(not public.has_role(auth.uid(), 'vendor'), 'suspended vendor loses the role');

-- 8. Cleaning
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.portal_turnovers (cabin_id, service_date, assigned_to)
  select id, '2027-04-12', '00000000-0000-0000-0000-0000000000e1' from public.portal_cabins where name = 'Red Top';
insert into public.portal_turnovers (cabin_id, service_date) select id, '2027-04-12' from public.portal_cabins where name = 'Amos';
select pg_temp.ok((select jsonb_array_length(checklist) from public.portal_turnovers limit 1) = 10, 'new job gets the checklist');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000e2');
select pg_temp.ok((select count(*) from public.portal_turnovers) = 1, 'cleaner sees open jobs but not another cleaner''s');
update public.portal_turnovers set assigned_to = auth.uid(), status = 'in_progress' where assigned_to is null;
select pg_temp.ok((select count(*) from public.portal_turnovers where assigned_to = auth.uid()) = 1, 'cleaner takes an open job');
select pg_temp.denied($$insert into public.portal_turnovers (cabin_id, service_date) select id, '2027-05-01' from public.portal_cabins limit 1$$, 'cleaner creating jobs');
select pg_temp.denied($$select * from public.guests$$, 'cleaner reading guests');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.portal_turnovers) = 0, 'hosts do not see cleaning jobs');

-- 9. Payment milestones are read-only for hosts
select pg_temp.as_user('00000000-0000-0000-0000-0000000000a1');
insert into public.payment_milestones (event_id, label, amount_cents) values ('10000000-0000-0000-0000-000000000001', 'Deposit', 170000);
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b1');
select pg_temp.ok((select count(*) from public.payment_milestones) = 1, 'host sees own milestones');
select pg_temp.denied($$update public.payment_milestones set status = 'paid'$$, 'host marking a payment paid');
select pg_temp.as_user('00000000-0000-0000-0000-0000000000b2');
select pg_temp.ok((select count(*) from public.payment_milestones) = 0, 'other host sees none');

reset role;
select 'ALL ACCESS TESTS PASSED' as result;
