# Trembly Bald Host Success Portal — Architecture Review

Status: AWAITING APPROVAL — do not begin implementation until approved.

This document consolidates all specification parts (1–12) into a unified product architecture. It confirms that the admin pricing catalogs, interactive retreat builder, financial calculator, profitability simulator, task system, and event calendar all read from **shared authoritative data sources** rather than duplicated information.

---

## 1. Complete Feature Inventory

### Foundation (Release 1)
- Secure authentication + role-based permissions (server + DB enforced)
- Event-scoped access controls (a user only sees events they belong to)
- Administrative control center (11 modules — see §5)
- Central relational database
- Event creation + workspace activation
- Role-specific homepage / dashboard
- Six-stage guided retreat journey shell

### Interactive Retreat Builder (Release 2)
- Step 1: dates, duration, guest counts, property config, verified capacity
- Step 2: dining selection (Signature / Elevated / outside / self-catering)
- Step 3: activities & experiences (categorized cards, expandable follow-ups)
- Step 4: hospitality details (welcome gifts, amenities, dietary, transport)
- Step 5: review summary (save draft / continue / duplicate / submit)
- Persistent live financial summary (sticky desktop / expandable mobile)
- Deterministic calculation engine
- Operational dependency engine (idempotent)
- Coordinator service requests

### Profitability Simulator (Release 3)
- Mode A: build from desired profit → suggested ticket prices
- Mode B: explore profitability at selected ticket prices
- 8 accommodation-based ticket categories (customizable)
- Fixed/variable cost separation
- Break-even modeling (uniform + tiered simulation)
- Scenario create/save/duplicate/rename/compare
- Visual charts (profit vs enrollment, break-even)
- Intelligent rule-based financial guidance
- Scenario submission + approval gate

### Operational Coordination (Release 4)
- Guided host questionnaires (38-question brief, 62-question avatar / 9 exercises)
- Full task management (generated from 150-task master bank)
- Vendor management (directory, credentials, expiry alerts)
- Accommodation management (28 positions, Cabin 9 host, transactional holds)
- Equipment inventory (ratios, shortfall tasks)
- Interactive itinerary builder (auto day generation, conflict detection, guest/staff views)
- Approval gates (13 gates)
- Readiness tracking + closeout workflows
- In-app notifications (no live email/SMS in dev)

### CRM & Payments (Release 5)
- CRM onboarding workflow (lead → opportunity → call → contract → workspace)
- CRM sync (contacts, opportunities, pipelines, calendars, forms)
- Guest registration
- Notification delivery via CRM (after authorized + tested)
- Payment tracking (host milestones 30/30/40 + short-lead; guest installments)
- Secure booking operations (no public checkout until tested)
- Financial reconciliation + host payout approval (tracking only, no auto-transfers)
- Advanced leadership reporting

---

## 2. Proposed Application Sitemap

```
/                                   Role-specific dashboard (home)
/auth                               Sign in / sign up (demo until Cloud enabled)

# Host-facing (scoped to authorized events)
/journey                            Six-stage retreat roadmap
/journey/:stage                     Stage detail (Getting Started → Close Out)
/build                              Build My Retreat (5-step builder)
/build/review                       Review & submit configuration
/design                             Retreat Design (questionnaires + avatar)
/budget                             Budget & Pricing (live financial summary)
/simulator                          Profitability Simulator
/simulator/:scenarioId              Scenario detail / compare
/marketing                          Marketing & Enrollment (ticketed) / RSVP (Gathering)
/guests                             Guests & Rooming
/calendar                           Retreat Calendar (itinerary)
/resources                          Resources & Support

# Coordinator-facing (additional authorized workspaces)
/coord/events                       Event list / create workspace
/coord/events/:id                   Event coordination hub
/coord/tasks                        Task management
/coord/vendors                      Vendor management
/coord/quotes                       Quote entry / approvals
/coord/itinerary                    Staff run-of-show
/coord/approvals                    Approval queue

# Administrator-facing
/admin                              Business dashboard (leadership)
/admin/services                     Service & experience catalog
/admin/pricing                      Pricing bank
/admin/packages                     Package management
/admin/vendors                      Vendor database
/admin/property                     Property & accommodation DB
/admin/equipment                    Equipment & amenities DB
/admin/catering                     Catering DB
/admin/tasks                        Task & workflow template bank
/admin/questionnaires               Questionnaire bank
/admin/policies                     Policies & business rules
/admin/resources                    Resource library
/admin/users                        Users & permissions

# Shared
/meeting                            Schedule meeting with coordinator
/notifications                       Notification center
```

Navigation is role-aware: hosts never see admin/coord links; coordinators see their authorized events only; admins see the control center. Hiding nav is **not** the security boundary — server + RLS enforce it (see §4, §8).

---

## 3. User Roles & Permissions

| Role | Scope | Key capabilities |
|------|-------|------------------|
| **Retreat host** | Own authorized events only | Build retreat, questionnaires, select services, view host-facing prices, simulator, tasks, enrollment, invoices, resources, schedule meetings. Cannot see other hosts' events or internal costs. |
| **Coordinator** | Assigned events | Create workspaces, assign team, configure packages, review questionnaires, manage tasks/approvals, enter quotes, manage accommodations/vendors/equipment, run-of-show, closeout. |
| **Business admin / leadership** | All events + catalog | Business dashboard, manage all catalogs, pricing, policies, property, vendors, users, templates, resources. |
| **Finance staff** | Financial records | Payment milestones, reconciliation, payout approval. Restricted to financial scope. |
| **Property operations** | Property/equipment | Accommodation availability, equipment inventory, maintenance. |
| **Guest services** | Guest records | Registration, rooming, dietary, accessibility. |

**Enforcement model:**
- `user_roles` table (user_id → role enum). Roles never stored on a profile or decided client-side.
- `event_memberships` table gates per-event access (user_id, event_id, role).
- `has_role(_user_id, _role)` security-definer function used inside RLS policies.
- Server functions for privileged actions use `requireSupabaseAuth` + role check.
- Confidential fields (internal supplier cost, vendor insurance docs, guest medical/payment data, reconciliation) are column-restricted and never returned to host/client queries.

---

## 4. Database Structure & Relationships

Two tiers: **catalog (authoritative, admin-managed)** and **event-specific (snapshots/instances)**.

### Catalog tier (authoritative sources)
- `services` — service catalog (id, name, category, descriptions, images, active, packages, included/separate, pricing_method, participant limits, duration, staffing, equipment, vendor qualifications, approval steps, weather contingency, cancellation, task templates, itinerary reqs, taxes, effective dates, preferred vendors)
- `service_pricing` + `pricing_versions` — pricing rules with effective dates; internal_cost (restricted) vs selling_price; display mode (fixed/starting/range/quote)
- `packages` + `package_inclusions` — package definitions; included/optional/excluded services; required questionnaires/tasks; discounts; approval reqs
- `vendors` + `vendor_offerings` + `vendor_credentials` — directory, offerings, insurance/license expiry
- `properties` + `accommodation_units` — cabins, rooms, categories, occupancy, accessibility, maintenance, availability
- `equipment_inventory` — owned/available qty, condition, storage, reservations
- `catering_menus` + `meal_rates` — meal-type rates, staffing, delivery, minimums, preferred caterers
- `task_templates` — 150 master tasks (phase, stage, applicable packages/services, role, deps, deadline rules)
- `questionnaire_templates` + `question_items` — 38 + 62 + guest/dietary/vendor/transport/feedback
- `policies` / `business_rules` — payment %, deadlines, min duration, daily rates, discounts, cancellation, installments, refund, approval gates, check-in/out times (draft vs approved)
- `resources` — training library, associated to packages/tasks/stages

### Event-specific tier (instances / snapshots)
- `retreat_events` — event name/ID, package, dates, contract, status, stage
- `event_memberships` — per-event user access
- `event_service_selections` — **snapshot** of service + pricing method + selected quantities + price-at-selection (links to service_id AND pricing_version_id)
- `event_financial_line_items` — computed line items (estimated/quoted/approved/signed)
- `quotes` — supplier quotations
- `contracts` — approved scope versions (immutable once signed)
- `change_requests` — prev/proposed scope+price+impact, approval
- `event_tasks` — generated from templates (status, evidence, deadlines, assignee)
- `questionnaire_responses` — answers per event
- `guests` — guest records (dietary/medical restricted)
- `reservations` — accommodation holds/bookings (transactional)
- `itinerary_entries` — schedule blocks (guest + staff views)
- `approvals` — 13 gate approvals
- `host_invoices` + `payment_milestones` + `payment_reconciliation`
- `profitability_scenarios` — saved scenarios (do not overwrite official event)
- `notifications` + `audit_history`

### Key relationships
```
services ──< service_pricing ──< pricing_versions
packages ──< package_inclusions >── services
services ──< event_service_selections >── retreat_events
event_service_selections ──> pricing_versions (snapshot lock)
task_templates ──< event_tasks >── retreat_events
questionnaire_templates ──< questionnaire_responses >── retreat_events
accommodation_units ──< reservations >── retreat_events (transactional, no overlap)
retreat_events ──< host_invoices ──< payment_milestones
retreat_events ──< profitability_scenarios (draft, separate from official config)
```

---

## 5. Centralized Information Sources & Dependent Features

This is the core architectural guarantee — **no duplicated business data**.

| Authoritative source | Dependent features that READ from it |
|----------------------|--------------------------------------|
| `services` + `service_pricing` | Retreat builder cards, financial summary, simulator cost inputs, itinerary blocks, task generation, equipment triggers |
| `packages` + `package_inclusions` | Builder step availability, required questionnaires/tasks, included-vs-charged logic, journey stage gating |
| `catering_menus` + `meal_rates` | Catering calc, itinerary meal generation, simulator variable costs |
| `task_templates` | Event task generation, dashboard next-actions, approval gates |
| `questionnaire_templates` | Journey Stage 2, guest registration, dietary intake |
| `accommodation_units` | Builder capacity check, rooming, simulator inventory cap, itinerary |
| `equipment_inventory` | Equipment requirement calc, shortfall tasks |
| `policies` / `business_rules` | Payment milestones, discounts, deadlines, approval gates |
| `vendors` + `vendor_credentials` | Vendor requests, expiry alerts, approval blockers |

**Propagation rules (spec §8):**
- Admin changes a master price → applies to **new** estimates per effective date.
- Signed contracts / approved quotes / historical records are **protected** (stored as versioned snapshots in event-specific tables).
- Host draft scenarios use current-or-approved pricing without altering signed commitments.
- Approved quote replaces estimated price → all event-specific financial views update from that approved quote (single source: the event_service_selection snapshot).
- Changing a service price in the catalog therefore updates eligible retreat estimates, the builder, and the simulator **without code changes** — because they all query the same `service_pricing` rows.

---

## 6. Financial Calculation Functions & Business Rules

All calculations live as **pure, tested functions** in `src/lib/calculations/` (shared by builder, simulator, and server-side revalidation). Monetary values stored in integer cents; consistent rounding; server revalidation before any approved quote or financial commitment.

### Venue pricing (`calc/venue.ts`)
- `nights = departure − arrival`
- `chargeableDays = nights + 1`
- `estimatedVenueFee = chargeableDays × dailyRate` (default $5,000/day, admin-configurable by package/property/contract)
- `discountedFee = estimatedVenueFee × (1 − approvedDiscount%)`
- Min duration: 2 nights = 3 calendar days
- Signed contracted fee overrides estimate

### Catering (`calc/catering.ts`)
- For N nights: breakfasts=N, regularLunches=N−1, lightLunches=2, dinners=N, totalServices=3N+1
- Covers use **actual diners** (guests + hosts + facilitators + staff + approved extras), per-service attendance allowed
- Per-meal cost = covers × rate; total = meals + staffing/delivery/service/minimums
- Supports total-event quotation alternative
- Reference planning estimates (Signature ≈$8k / $7–9k; Elevated ≈$15k / $13–17k for 4-day/3-night/29 diners) — admin-editable, not hard-coded
- No proportional scaling where fixed/min/tiered charges apply
- No duplicate charge for catering included in package

### Service pricing (`calc/services.ts`)
- Dispatch by pricing_method: flat / per-person / per-session / per-hour / per-day / per-night / per-meal / per-vehicle / per-trip / per-item / per-equipment-unit / tiered / min-charge / custom-quote
- Per-person services recalc on participant change; flat-fee unchanged unless sessions/instructors change
- Transportation: trips × vehicles from passenger count + verified vehicle capacity + routing
- Unknown/quote-required → never zero; partial subtotal + explicit "unpriced" flag

### Profitability (`calc/profitability.ts`)
- Fixed vs variable cost separation
- `totalExpenses = fixed + variable + fees`
- `profit = grossRevenue − totalExpenses`; `margin = profit / grossRevenue`
- Uniform: `requiredAvgTicket = (costsBeforeFees + desiredProfit) / (guests × (1 − fee%))`; no valid price if guests=0
- Tiered: preserve relative category differences unless overridden
- Break-even (uniform): `contribution = netTicketPerGuest − variableCostPerGuest`; `breakEvenGuests = ceil(fixed / contribution)`
- Tiered/variable/min/stepped: simulate feasible ticket-sale combos, recalc full model; never show break-even > capacity; disclose sales mix
- 8 accommodation categories (customizable prices, capped at verified inventory)

### Payment milestones (`calc/payments.ts`)
- Standard: 30% signing, 30% @ 90 days before arrival, 40% @ 30 days before arrival
- Short lead: signing 31–90 days out → 60% at signing; ≤30 days out → 100% at signing
- All obligations settled by 30 days before arrival (subject to earlier supplier deadlines)
- Later approved additions funded separately
- Example: $16,000 base → $4,800 / $4,800 / $6,400

---

## 7. Operational Dependencies & Automation Logic

The dependency engine (`src/lib/dependencies/`) runs idempotently — repeated selections/clicks never duplicate tasks, expenses, or itinerary entries (unique linked records + upsert keys).

| Trigger | Consequences |
|---------|--------------|
| Duration change | Recalc chargeable days, venue, meal quantities, itinerary, deadlines; flag impacted service commitments |
| Guest-count change | Recalc meal covers, per-person costs, welcome gifts, equipment; check accommodation/transport/activity capacity; update profitability |
| Yoga selected | Service selection + cost; ask sessions/participants; instructor task; insurance verification; equipment calc; itinerary block; approval request |
| Kayaking selected | Participant pricing; vendor request; capacity check; safety + weather tasks; transport needs; itinerary block |
| Transport selected | Passenger/routing info; vehicle calc; coordination tasks; budget update; schedule entries |
| Service removed | Remove uncommitted draft expense; update forecast; review tasks/schedule; **preserve history**; require approval before cancelling confirmed services |
| Retreat created | Generate event tasks from applicable templates (package + service + date rules) |

Approval gates (13): signed contract+initial payment, property availability, retreat vision+offer, verified accommodation capacity, approved budget, approved vendor selections, approved catering, guest registration launch, host payment milestones, final itinerary, guest readiness, safety readiness, property inspection, final financial reconciliation. A service cannot be marked confirmed until its requirements are satisfied; blockers direct the responsible person to the next action.

---

## 8. Proposed Integration Architecture

- **Auth / DB / Storage / RLS**: Cloud (managed backend). Server functions use `requireSupabaseAuth`; admin actions use `supabaseAdmin` only for verified webhooks/maintenance. No third-party DB/auth.
- **Server logic**: `createServerFn` for app-internal logic; server routes under `src/routes/api/` for webhooks/public endpoints (signature-verified, Zod-validated).
- **Calculation engine**: pure functions in `src/lib/calculations/`, shared client+server; server revalidates before financial commitments.
- **CRM (GoHighLevel)**: integration points prepared (contacts, opportunities, pipelines, calendars, scheduling, forms, email/SMS, payments, webhooks, onboarding automations). Credentials stored server-side via secret management; never in browser code. **Marked "requires configuration" until configured + tested.** No live email/SMS in dev.
- **Payments**: connected integration present (payments enabled, zero products configured). Host-facing selections update estimates + generate approval requests — **never auto-charge**. Live transactions disabled until workflow configured/reviewed/tested. Payout = tracking/approval only (no auto-transfers, no profit-sharing).
- **Notifications**: in-app system now; CRM-delivered reminders only after authorization + testing.

---

## 9. Phased Development Roadmap

Aligned to spec §33. Architecture first, then working modules in releases. Each release is independently usable; future modules are not marked functional before implementation.

- **Release 1 — Foundation**: auth, roles, event access controls, admin control center, central DB, service catalog, pricing bank, package management, event creation, homepage, six-stage journey shell. Catalogs established first so everything reads from one source.
- **Release 2 — Interactive retreat builder**: dates/duration, attendance, visual dining/activity cards, quantity controls, live financial summary, deterministic calc engine, dependency engine, persistent drafts, coordinator service requests.
- **Release 3 — Profitability simulator**: accommodation ticket pricing, fixed/variable costs, profit targets, suggested prices, break-even, scenarios, charts, submission/approval.
- **Release 4 — Operational coordination**: questionnaires + avatar exercises, full task management, vendors, accommodations, equipment, itinerary builder, approval workflows, readiness, closeout.
- **Release 5 — CRM & payments**: CRM onboarding/sync, guest registration, notifications, payment tracking, secure booking, reconciliation, leadership reporting.

---

## 10. Unresolved Decisions & Missing Requirements

**Critical — must resolve before/early in build:**

1. **Cloud backend — RESOLVED: enabled.** Managed database, email/password auth, storage, and RLS are now active. Real persistence, server-side authorization, and DB-level permissions are available as planned.

2. **Retreat Coordinator Workbook — RESOLVED: both workbooks extracted.** All 40 sheets of the Retreat Launch Blueprint and all 13 sheets of the Retreat Coordinator Workbook were read successfully and saved to `docs/workbook-data/` (53 CSV files). Verified contents include:
   - The 150 operational task templates (Workbook `02 Tasks`, 150 rows) + Blueprint `Detailed Steps` (P0–P10 phase steps with owner/timing/deps/money impact)
   - The 38-question host design brief (Workbook `03 Host Brief`, 38 `Q##` rows)
   - The 62-question avatar questionnaire (Workbook `04 Avatar`, 62 `AV-##` rows across 9 exercises)
   - 11 internal operational phases (Blueprint `Phase Map` P0–P10 with stages, workstreams, exit criteria, overlaps)
   - Accommodation inventory (Blueprint `Physical Room Audit`, `Guest Accommodation Tiers`, `Booking Inventory Model`)
   - Equipment readiness, vendor onboarding/compliance/event requests
   - Catering rules (`Meals & Pricing Logic`, `Dining & Cost Rules`, `Dining Budget Benchmarks`)
   - Pricing definitions, package routing rules, package inclusions
   - Host payment workflows, payments/refunds policies, refund scenario planner, host cancellation draft
   - Retreat design intake, guest dietary intake, guest payment planner, rooming workflow, booking UX spec
   - Avatar output blueprint, avatar portal flow, portal interactions
   - Event run of show, venue safety checklist, budget worksheet, decisions-to-approve, audit findings, companion build spec
   These are now the authoritative source content for seeding catalogs, tasks, questionnaires, and policies.

3. **Elevated Dining "replaces" Signature Dining** — confirmed by user clarification + Blueprint `Dining & Cost Rules`: Elevated is a **full replacement** of the dining line, never additive. Switching Signature→Elevated replaces the entire dining estimate. Planning estimates (4-day/3-night, 29 diners): Signature ~$8,000 (range $7,000–$9,000), Elevated ~$15,000 (range $13,000–$17,000) — admin-editable planning allowances, not fixed prices. Catering recalculates immediately on duration/diner changes using the 3N+1 meal formula and admin-configured per-meal rates, minimums, staffing, and package rules — never a fixed price, never proportional scaling. Catering included in a signed package is not double-charged; only approved incremental upgrades are billed separately. Draft estimates update live; committed/approved amounts require change-request approval.

4. **CRM (GoHighLevel) credentials/endpoints** — not yet configured. Integration will be scaffolded and marked "requires configuration" until you provide + test credentials. No premature "functional" claims.

5. **CRM platform decision (clarified)** — GoHighLevel is the sole CRM platform; no duplicate CRM will be built and no separate CRM provider will be connected. Two workflows: (a) Trembly Bald's internal CRM integration for leads/hosts/contacts/opportunities/appointments/onboarding via GoHighLevel native integrations or documented API; (b) Signature Retreat client CRM setup (dedicated sub-account or appropriately isolated setup: pipelines, contacts, registration forms, calendars, email/SMS workflows, website integration, payment collection where contracted) as an operational deliverable of The Signature Retreat package — not a new CRM application. Portal operational database stays separate from CRM contact records with secure links between them; multi-host guest data isolation; no automatic sub-account creation or payment-system connections without administrator approval; unconfigured pieces marked "Requires Configuration" with precise requirements; no API tokens or private credentials in chat — secure integration settings / server-side secrets only; non-CRM portal features continue building independently of any active CRM connection.

4. **CRM (GoHighLevel) credentials/endpoints** — not yet configured. Integration will be scaffolded and marked "requires configuration" until you provide + test credentials. No premature "functional" claims.

5. **Payments** — integration connected but zero products configured. No live transactions until the payment workflow is configured, reviewed, and tested. Host selections generate approval requests, never charges.

**Lower-priority / admin-configurable later:**
- Specialized staff role granularity (finance / property ops / guest services) — framework supports it; exact permission matrix admin-configurable.
- Specific cancellation/refund/membership/installment policies — admin enters via Policies module; draft vs approved gating enforced.

---

## 11. Testing & Acceptance Plan

Fictional, clearly-labeled demo data. Automated + manual checks against spec §34.

**Pricing & calculations**
- 3 nights → 4 chargeable days; 4 nights → 5 chargeable days
- 4 days × $5,000 = $20,000 venue; 20% discount → $16,000
- $16,000 → $4,800 / $4,800 / $6,400 installments
- 3 nights → 10 meal services; 4 nights → 13 meal services
- 28 guests + 1 host → 290 covers (3-night fully catered)
- Switching dining replaces (not adds)
- Per-person services recalc on participant change; flat-fee unchanged unless qty/conditions change
- Unknown quotes ≠ zero; included services not charged twice

**Administrator controls**
- New service appears in new builders; rate change updates eligible new estimates; master price change ≠ signed contract change; deactivation removes from new selections but preserves history; internal costs hidden from hosts; expired insurance → warning/blocker

**Operational dependencies**
- Yoga → instructor/equipment/approval tasks; kayaking → vendor/capacity/safety/scheduling; date change → recalc deadlines + impacted commitments; repeated clicks → no duplicates; removing confirmed service → change approval; itinerary reflects approved selections

**Profitability simulator**
- Ticket-sales change → revenue + variable costs update; ticket-price change → profit updates; fixed costs don't drop when guest count drops; break-even respects capacity; unattainable target flagged; multiple scenarios saved/compared; scenario changes don't alter approved retreat

**UX & security**
- Data persists after refresh + re-sign-in; role-appropriate dashboards; hosts can't access unauthorized events; Gathering skips ticketed workflows; completion requires evidence; sensitive records restricted; mobile + desktop function; admin controls perform advertised actions

---

## Shared-Data Confirmation

The admin pricing catalogs, interactive retreat builder, financial calculator, profitability simulator, task system, and event calendar **all read from the same authoritative catalog tables** (`services`, `service_pricing`, `packages`, `catering_menus`, `task_templates`, `accommodation_units`, `policies`). Event-specific tables hold **versioned snapshots** so signed contracts and approved quotes are protected when catalog prices change. There is no duplicated business data across pages. Changing a service price in the admin catalog propagates to eligible estimates, the builder, and the simulator without code changes — by design.

## Environment Limitations Affecting Requested Functionality

1. ~~Cloud not enabled~~ — **resolved: Cloud is now enabled** (managed DB, auth, storage, RLS active).
2. **Workbook contents absent** — 150 tasks, 38+62 questions, inventory, policies not supplied; framework can be built but cannot be populated with real content without your input.
3. **CRM credentials absent** — integration scaffolded, not functional until configured + tested.
4. **Payments unconfigured** — no live transactions until workflow reviewed/tested.
