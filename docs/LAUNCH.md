# Trembly Bald Partner Portal: launch notes

One sign-in for retreat hosts, co-hosts, vendors, the cleaning crew and the team.
Target address: app.tremblybaldresorts.com

## What each person sees

| Who | How they get in | What they see |
| --- | --- | --- |
| Admin (2 people) | Invite row added at launch | Everything, plus Control Center |
| Retreat host | Team invites their email to their retreat | Journey, guests and rooming, calendar, budget and payments, messages, vendors, co-hosts |
| Vendor | Creates an account, applies, team approves | Profile, requests, messages |
| Co-host | Creates an account, applies, team approves | Profile, co-host network, vendors, requests |
| Cleaner | Team invites their email | Cleaning jobs and checklists only |
| Retreat guest | No login | One registration link the host shares |
| Referral partner | Stays in CreaitOS Affiliate Manager | Referrals page links to it |

## Before the first real person signs in

0. **Shared project.** The portal lives beside the retired command center tables, so its own tables that would clash are named `portal_profiles`, `portal_cabins`, `portal_turnovers` and `portal_messages`. Close sign-up access to the old tables before anyone new signs in.
1. **Database.** Apply every file in `supabase/migrations` in order to a fresh Supabase project
   (AI Studio "Cloud" is Supabase). The storage migration creates two buckets:
   `partner-media` (public photos) and `partner-files` (private documents).
2. **Email confirmation ON.** In Supabase Auth settings keep "Confirm email" on. Roles are only
   granted to a confirmed email. With it off, anyone could claim someone else's invite.
3. **Email sending.** Supabase's built-in mailer is rate limited and often lands in spam. Set a
   custom SMTP sender on the resort domain before inviting anyone. Test: create account, sign-in
   link, forgot password. (The older vendor app's sign-in emails never arrived, so test this first.)
4. **Site URL and redirects.** In Auth URL settings set the site URL to the portal address and add
   `<portal address>/auth` as a redirect.
5. **First admins.** No email address lives in the code. Run once in the SQL editor, with the two
   real addresses:
   ```sql
   insert into public.invites (email, role) values
     ('first-admin@example.com', 'admin'),
     ('second-admin@example.com', 'admin');
   ```
   Each admin then creates an account with that email and confirms it.
6. **Settings tab.** In Control Center, Settings: support email, support phone, and the two
   referral links from CreaitOS Affiliate Manager.
7. **Domain.** Point `app` on the resort domain at wherever the app is hosted.

## Day to day

- New retreat booked: Control Center, Retreats, add it. Then Booking & payments: venue option,
  agreed total from the signed quote, "Add the standard schedule", invite the host by email.
- Money is still collected in CreaitOS. The portal shows the schedule and pay links; mark a line
  paid when the payment arrives.
- Vendor or co-host applies: Control Center, Applications. Approve, ask for changes, or decline.
- Cleaning: Cleaning page, pick cabins and a day. Crew tick the checklist and mark done.

## Known gaps

- Invites do not send an email yet. The team sends the portal link by hand.
- Payments, contracts and e-sign stay in CreaitOS. The portal points to the signed agreement for
  cancellation terms.
- The Profitability Simulator still uses the earlier room-type tiers and a 28 guest cap.
- No end-to-end browser test against a live database has been run yet.

## Checks

- `bun run build` then `bunx tsc --noEmit`
- Access tests: `supabase/tests/rls_test.sql` against a database with the migrations applied.
  It ends with "ALL ACCESS TESTS PASSED".
