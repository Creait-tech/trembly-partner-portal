# Trembly Bald Host Success Portal — Consolidated Specification

Status: RECEIVING PARTS — do not begin building until "END OF SPECIFICATION — BEGIN ARCHITECTURE REVIEW" is received.

## Application Overview
Full-stack platform for retreat planning, financial modeling, project management, and operational coordination for:
- Retreat hosts
- Trembly Bald coordinators
- Business administrators

## Systems Required
1. Guided retreat host portal
2. Centralized administrative control center
3. Relational database with shared information sources
4. Configurable service, vendor, and pricing catalogs
5. Interactive retreat builder
6. Deterministic mathematical calculation engine
7. Intelligent business rules and dependency engine
8. Retreat profitability simulator
9. Retreat coordination and project management
10. Accommodation and property inventory management
11. Interactive calendar and itinerary management
12. Financial tracking and payment workflows
13. CRM integrations (GoHighLevel)
14. Secure authentication and role-based permissions
15. Resource and training library

## Core Principles
- All systems communicate and retrieve from centralized, authoritative data sources.
- Changing a service price in the admin pricing catalog must propagate to eligible retreat estimates, the retreat builder, and the profitability simulator — no manual updates or code changes.
- Approved quotes and signed contracts must remain protected from catalog changes.
- Design philosophy: "The user should never need to understand the entire system in order to use it. They should simply understand their next step."

## Rules
- Do not simplify, remove, or replace business rules without approval.
- Do not invent missing prices, policies, vendor information, or operational requirements.
- Acknowledge each part with a brief summary.
- Maintain a running requirements checklist.

## Part 1 — Project Overview, UX & Design, Roles, Homepage, Navigation

### 1. Project Overview
- Premium, interactive, full-stack web app: Trembly Bald Host Success Portal.
- Trembly Bald = mountain retreat destination helping retreat leaders design, plan, price, market, coordinate, deliver retreats/group experiences.
- Replaces the Retreat Coordinator Workbook (operational source of truth for questionnaires, accommodation inventory, financial rules, task lists, planning processes, dependencies).
- Transform spreadsheet into intelligent retreat planning platform — simplify UX while retaining operational detail behind the scenes.
- Must combine: guided planning portal, interactive retreat builder, real-time financial calculator, profitability simulator, admin control center, centralized relational DB, business rules & dependency engine, coordination & project management, property/accommodation/equipment management, vendor & experience management, guest enrollment & rooming management, CRM integration, resource & training center.
- Design philosophy: "The user should never need to understand the entire system in order to use it. They should simply understand their next step."
- Build a FUNCTIONING app with persistent data, working calculations, interactive controls, appropriate permissions — NOT a static website or visual demo.

### 2. Visual Identity
- Elevated, welcoming, nature-inspired, premium mountain retreat aesthetic.
- Autumn palette:
  - Deep forest green: #25422F
  - Burnt orange: #B96032
  - Terracotta: #E3A06F
  - Moss green: #A4BE83
  - Golden yellow: #F5D064
  - Warm cream: #F6F0E5
  - Cool neutral gray: #D3D8E0
- Elegant serif headings + clean readable sans-serif body typography.
- Feel: warm, intentional, sophisticated, spacious, supportive, grounded in nature.
- UI patterns: large selectable cards, clear Add/Remove buttons, visual service selections, checkboxes & toggles, simple dropdowns, interactive sliders, progress indicators, expandable sections, large writing areas, helpful tooltips, subtle mountain/woodland imagery, generous whitespace, responsive desktop/tablet/mobile.
- Avoid: generic corporate CRM styling, spreadsheet-like interfaces, excessive technical language, overwhelming dashboards.
- Progressive disclosure: only present info relevant to current activity; supporting details on request.
- Use meaningful text + icons (not color alone) to communicate status.

### 3. User Roles & Permissions
- A. Retreat host: access own authorized retreat workspaces; build/customize retreat; complete guided questionnaires; select dining/activities/additional services; view estimated prices & financial projections; customize ticket prices; use profitability simulator; view assigned tasks & deadlines; create retreat programming; submit requests & approve deliverables; review accommodation availability; track enrollment; review invoices & payment milestones; access tutorials & planning resources; schedule meetings with coordinator. CANNOT access other hosts' events or confidential Trembly Bald operational info.
- B. Trembly Bald retreat coordinator: manage retreat project from onboarding through completion; create new event workspaces; assign hosts & team members; configure contracted packages; review host questionnaires; assign & manage tasks; approve/escalate requests; obtain & enter supplier quotations; manage accommodation availability; coordinate catering/vendors/excursions; manage equipment requests; track financial obligations; monitor enrollment; coordinate guest communications; manage staff-facing run of show; complete readiness & closeout; manage multiple assigned retreats.
- C. Business administrator & leadership: simplified business dashboard showing upcoming retreats, upcoming property reservations, contracted revenue, outstanding host payments, enrollment progress, major operational risks, retreat readiness, decisions requiring approval, upcoming financial milestones, vendor & equipment issues, overall business performance. Admins also manage centralized service catalog, pricing, business rules, package inclusions, property inventory, vendors, user permissions, templates, resources.
- D. Specialized staff permissions: support finance, property operations, guest services, other staff as needed.
- Enforce authorization at SERVER and DATABASE level — hiding nav is NOT sufficient security. Each user may only access records/actions appropriate to role and event.

### 4. Homepage
- Primary workspace. Include: personalized welcome, retreat name, retreat dates, countdown to arrival, assigned coordinator, overall planning progress, current planning stage, visual six-stage retreat roadmap, My next actions, upcoming deadlines, items awaiting approval, enrollment summary, financial snapshot, coordinator meeting info, quick access to relevant workspaces.
- Display ~3–6 relevant tasks at a time. Prioritize overdue tasks, blockers, upcoming deadlines, tasks required for next milestone.
- Prominent "Continue Planning" button → takes user directly to next relevant task/exercise.
- Each user has own role-specific dashboard and saved preferences.

### 5. Navigation
- Persistent, intuitive navigation.
- Primary host nav: Home, My Retreat Journey, Build My Retreat, Retreat Design, Budget & Pricing, Profitability Simulator, Marketing & Enrollment, Guests & Rooming, Retreat Calendar, Resources & Support.
- Coordinator & admin users receive additional authorized workspaces.
- Avoid showing every administrative feature to every user.

## Part 2 — Administrative Control Center & Data Architecture

### 6. Central Administrative Control Center
- Admin control center where Trembly Bald leadership updates business info WITHOUT editing code. CRITICAL requirement.
- Admin can add, edit, activate, deactivate, categorize, price, manage services, packages, vendors, resources, business rules.
- Info entered auto-becomes available to relevant app areas.

**A. Service & Experience Catalog** — centralized master catalog for every service/experience (Signature Dining, Elevated Dining, shuttle/airport transport, guided kayaking/hiking, yoga, meditation, breathwork, massage therapy, sound healing, creative workshops, other facilitated classes, welcome gifts, custom merchandise, equipment rentals, additional hospitality). Each service record: unique service ID, name, category, public description, internal description, images, active/inactive, available packages, included vs separately charged, pricing method, estimated price, estimated price range, approved selling price, internal supplier cost (restricted to authorized staff), minimum charge, max/min participants, session duration, quantity restrictions, staffing requirements, equipment requirements, required vendor qualifications, required approval steps, weather contingency, cancellation conditions, associated task templates, associated itinerary requirements, applicable taxes/fees, effective pricing dates, assigned/preferred vendors. Admins create new services/categories without code changes. Inactive services no longer appear as new selections but remain in historical records.

**B. Pricing Bank** — centralized pricing DB supporting multiple models: flat fee per event, per person, per session, per hour, per day, per night, per meal, per vehicle, per trip, per item, per unit of equipment, tiered, minimum charge, custom supplier quotation, pricing ranges. For each service define applicable calculation method + quantity driver (yoga per instructor session, kayaking per guest, transport per vehicle/trip, welcome gifts per guest, catering per meal cover or total event quotation). Calculation engine uses stored pricing rules, NOT hard-coded prices. Separate internal cost vs host-facing selling price. Hosts NEVER see confidential supplier costs/venue margins/internal calcs. Admin decides host-facing display: fixed amount, starting price, range, or quote required.

**C. Package Management** — centralized package config: name, description, base pricing, minimum duration, included services, optional services, excluded services, required questionnaires, required tasks, available support, payment collection options, marketing responsibilities, applicable discounts, membership eligibility, package-specific approval requirements. Retreat builder & planning journey auto-adapt to selected package.

**D. Vendor Database** — centralized approved vendor directory: vendor name, business name, contact info, service categories, available locations, pricing structure, quoted rates, minimum charges, capacity, availability, equipment provided/required, business insurance, professional licenses, permits, insurance expiration date, vendor agreement, payment terms, cancellation terms, safety requirements, approval status, performance notes. All commercial vendors need service-appropriate business liability insurance. Additional licensing/coverage/permits/safety docs configurable by service type. Do NOT hard-code unapproved insurance limits. Admin can upload docs + receive alerts before insurance/credentials expire. Vendor approval ≠ available/booked for an event. Confidential vendor docs & internal rates restricted.

**E. Property & Accommodation Database** — centralized DB for cabins, bedrooms, individual accommodation units, bed types, bathroom arrangements, privacy level, accommodation categories, occupancy limits, accessibility info, historic property limitations, room images, maintenance status, property availability, cleaning/turnover requirements, host-reserved accommodations. Central property calendar across all events. Prevent overlapping bookings of same property resources.

**F. Equipment & Amenities Database** — centralized inventory: yoga mats, blocks, blankets, massage tables, speakers, TVs, projectors, hospitality supplies, robes, activity equipment, other venue resources. Store: quantity owned, quantity available, condition, storage location, reservations by event, maintenance requirements, replacement needs, required cleaning/servicing. Service selections trigger equipment requirements (e.g., yoga → calculate mats/blocks via admin-configured participant ratios). Insufficient inventory → coordinator task to source/rent/purchase.

**G. Catering Database** — centralized dining config: dining packages, menu options, breakfast rates, regular lunch rates, light lunch rates, dinner rates, premium meal upgrades, per-person pricing, staffing charges, delivery charges, service fees, dietary accommodation charges, minimum catering charges, preferred caterers, recommended service windows, quote requirements. Different meal types different prices. Support complete event quotation instead of individual meal rates when appropriate. Do NOT assume identical catering costs across menus/guest counts/durations.

**H. Task & Workflow Template Bank** — import & preserve 150 operational tasks from workbook. Each master task template: unique task ID, operational phase, user-facing planning stage, applicable packages, applicable service selections, responsible role, task description, completion requirements, evidence requirements, dependencies, suggested deadline rules, approval requirements, associated workspace, recurrence rules. Admins create/update templates without code changes. On retreat creation, generate event-specific task records from applicable templates. Changes to master templates must NOT silently rewrite completed historical tasks or approved event commitments.

**I. Questionnaire Bank** — centralized question/exercise DB: 38-question host retreat design brief, 62-question avatar development questionnaire, guest registration questions, dietary intake questions, vendor request questions, transportation questions, experience-specific intake questions, retreat feedback questions. Support conditional questions, required/optional responses, examples, guidance, answer types, response validation, review requirements. Admins update questions & create new questionnaires.

**J. Policies & Business Rules** — central config: host payment percentages, payment deadlines, minimum retreat duration, daily venue rates, promotional discounts, approved cancellation policies, membership rules, guest installment eligibility, guest refund policies, vendor approval requirements, meal scheduling rules, equipment allocation rules, approval gates, property check-in/checkout times. Do NOT invent missing business policies. Policies awaiting legal/leadership review marked draft, prevented from use as approved contractual terms.

**K. Resource Library** — admin-managed resource bank: training videos, guides, documents, templates, marketing examples, retreat planning tutorials, avatar exercises, pricing tutorials, FAQs, familiarization day materials. Associate resources with specific packages, tasks, planning stages. Only show available/published resources to hosts.

### 7. Centralized Data Architecture
- Relational DB with unique IDs + appropriate relationships.
- Min data entities: Users, Roles & permissions, Organizations, Retreat events, Event memberships, Package definitions, Package inclusions, Services, Pricing rules & pricing versions, Vendors, Vendor service offerings, Vendor credentials, Property resources, Accommodation units, Equipment inventory, Event service selections, Financial line items, Quotes, Contracts & approved scope versions, Task templates, Event-specific tasks, Questionnaire templates, Questionnaire responses, Guest records, Reservations, Itinerary entries, Approvals, Change requests, Host invoices, Payment milestones, Payment reconciliation records, Profitability scenarios, Resources, Notifications, Audit history.
- Centralized records = authoritative sources. Do NOT duplicate business data across pages. (e.g., yoga price maintained in service pricing DB; retreat builder retrieves it; financial calculator uses same price + quantity; coordinator gets linked tasks; itinerary references same selection. Approved quote replaces estimated price → all event-specific financial views update from approved quote.)

### 8. Pricing Versions & Historical Protection
- Admin changes master price → apply new price to new estimates per effective date.
- Do NOT auto-change signed contracts, approved event quotations, or historical financial records.
- Store event-specific approved prices & quantities as versioned snapshots.
- Hosts create draft scenarios using current or approved pricing without altering signed commitments.
- If event already contracted and host requests modification → generate change request containing: previous scope, proposed scope, previous price, proposed price, cost difference, scheduling impact, supplier impact, approval status, approval date, responsible approver. Apply change to official retreat config only after authorization.

## Part 3 — Retreat Packages & Business Rules

### 9. Package Routing
Three retreat packages, each gating which features/services/planning surfaces apply.

**The Gathering** — for family reunions, weddings, private gatherings, group getaways, venue rentals.
- Include: contracted accommodations, gathering spaces, property amenities, room coordination, cleaning/servicing.
- Catering OPTIONAL.
- Do NOT require: avatar development, ticket-based marketing, guest payment management, profitability planning, public registration infrastructure.
- Provide: private event invitations, RSVP coordination, operational planning where applicable.

**The Retreat Experience** — done-WITH-you retreat planning.
- Include: property & hospitality services, retreat planning templates, interactive pricing calculator, ticket tracker, avatar development exercises, on-demand tutorials (as available), contracted catering arrangements, familiarization day, coordination support.
- Host primarily owns marketing, retreat content, programming.

**The Signature Retreat** — premium, done-FOR-you.
- Include everything in The Retreat Experience PLUS: guided strategy sessions, personalized avatar & offer development, website setup, CRM setup, marketing assistance, guest payment management (when selected).
- Assign appropriate marketing & implementation tasks to Trembly Bald team.
- Do NOT imply guaranteed ticket sales or profitability.

**Cross-package rules:**
- Optional experiences, transportation, excursions & approved extras may be available across packages.
- Use the package + approved contract to determine included vs separately charged services.

## Part 4 — Interactive Retreat Builder & Live Financial Summary

### 10. Build My Retreat Workspace
- Highly interactive retreat configuration — feels like customizing a premium travel experience, not filling out an admin spreadsheet.
- Organize into guided steps.

**Step 1 — Retreat duration & guests:**
- Select preferred/contracted retreat dates; view # days & nights.
- Enter expected paying guest count; enter additional nonpaying participants/hosts/staff where applicable.
- Select property configuration; view verified accommodation capacity.
- Automatically calculate dependent quantities & costs.

**Step 2 — Dining experience:**
- Visual selectable cards: Signature Dining, Elevated Dining, approved outside catering, self-catering (when permitted by selected package).
- Each card shows: images, description, estimated pricing/range, included meal services, availability/quote status, Select button.
- Only ONE primary dining option selectable.
- Selecting Elevated Dining REPLACES Signature Dining (not an additional full dining package).

**Step 3 — Activities & experiences:**
- Categorized selectable experience cards. Categories: wellness & relaxation, outdoor adventures, creative experiences, personal development, transportation, hospitality upgrades, special requests.
- Examples: yoga, breathwork, meditation, massage, guided kayaking, guided hiking, sound healing, creative workshops, shuttle transportation, welcome gift upgrades.
- Each card retrieves from central service catalog; display: service image, description, price/estimated range, duration, participant limits, selection status. Prominent Add/Remove buttons.
- After selecting a service, ask ONLY necessary follow-up questions (expandable forms, not all questions upfront):
  - Yoga: # sessions, # participants, preferred day/time.
  - Kayaking: # guests participating, preferred day, is transportation required.
  - Transportation: pickup/drop-off locations, passenger count, # trips, preferred times.

**Step 4 — Hospitality details:**
- Select or request: standard welcome gifts, customized gifts, branded cards, additional robes/amenities, special dietary arrangements, transportation assistance, other approved hospitality upgrades.
- Proposed standard welcome gift = small welcome bag w/ chocolate + bath bomb or shower steamer, w/ appropriate alternatives.
- Do NOT charge separately for standard items already included in the contracted package.

**Step 5 — Review your retreat:**
- Display complete organized summary: dates, property config, guest count, dining, activities, transportation, hospitality selections, estimated expenses, pending quotations, outstanding decisions, preliminary itinerary.
- Host can: save draft, continue editing, duplicate as scenario, or submit to coordinator for approval.

### 11. Persistent Live Financial Summary
- Continuously updates while host builds retreat.
- Desktop: sticky panel beside builder. Mobile: expandable financial summary at bottom of screen.
- Display: base venue fee, approved discount, dining estimate, selected experiences, transportation, hospitality upgrades, other expenses, estimated total retreat cost, estimated cost per paying guest, suggested ticket price, projected revenue, projected profit, pending quotations.
- Recalculate immediately when any relevant selection/quantity changes.
- Distinguish between: estimated amounts, estimated ranges, requested quotations, confirmed quotations, approved charges, signed contractual commitments, actual payments.
- Unknown costs must NEVER silently become zero. If important pricing info missing, show partial estimated subtotal + clearly identify what hasn't been priced yet.

## Payment Workflow Requirements (from payment experience question)
- Custom event-specific payment experience (NOT a traditional online store/checkout).
- Host selects services/experiences, views dynamically calculated pricing, builds retreat config, submits for coordinator approval BEFORE making additional financial commitments.
- Selections update estimated budget & generate approval requests — they do NOT auto-charge the host.
- Payment amounts pull from centralized pricing database, approved retreat configurations, signed contracts.
- Host payment schedule: 30% at signing, 30% due 90 days before arrival, 40% due 30 days before arrival.
- Support: customized retreat quotations/invoices, host payments per schedule, additional approved service charges, outstanding balance tracking.
- Guest ticket payments + configurable installment plans when Trembly Bald manages guest payments.
- Independent payment collection when host manages own ticket sales.
- Financial reconciliation & host payout approval after retreat concludes.
- Use GoHighLevel supported payment/invoicing integrations where appropriate. Do NOT enable live transactions until the payment workflow has been configured, reviewed & tested. Additional payment requirements to come in subsequent parts.

## Part 5 — Mathematics & Business Rules Engine

### 12. Central Calculation Engine
- Centralized, deterministic financial & operational calculation engine.
- Do NOT rely on an LLM to guess/perform routine business math. Use reusable, tested calculation functions.
- Store monetary values in integer cents or appropriate decimal-precision types. Use consistent rounding rules.
- Revalidate calculations on the SERVER before issuing an approved quote or accepting a financial commitment.

### 13. Venue Pricing Calculations
- Standard reference venue rate = $5,000 per CALENDAR DAY. Charge per DAY, not per night.
- Both arrival & departure days are chargeable (guests arrive early, depart later).
- Nights = departure date − arrival date.
- Chargeable calendar days = nights + 1.
- Estimated venue fee = chargeable calendar days × applicable daily rate.
- Discounted venue fee = estimated venue fee × (1 − approved discount %).
- Minimum standard retreat duration = 2 nights = 3 calendar days.
- Examples: 2 nights = 3 days = $15,000; 3 nights = 4 days = $20,000; 4 nights = 5 days = $25,000.
- Admins configure actual rates by package, property configuration, approved contract.
- Signed contracted fee ALWAYS takes precedence over preliminary estimate.
- Promotional discounts configurable by admin; hosts cannot freely change discounts on approved quotes.

### 14. Automatic Catering Calculations
- For a standard fully catered retreat with N nights:
  - Breakfasts = N
  - Regular lunches = N − 1
  - Light lunches = 2
  - Dinners = N
  - Total meal services = 3N + 1
- Table (N nights → days / breakfasts / regular lunches / light lunches / dinners / total services):
  - 2 → 3 / 2 / 1 / 2 / 2 / 7
  - 3 → 4 / 3 / 2 / 2 / 3 / 10
  - 4 → 5 / 4 / 3 / 2 / 4 / 13
  - 5 → 6 / 5 / 4 / 2 / 5 / 16
  - 6 → 7 / 6 / 5 / 2 / 6 / 19
- Auto-generate these meals in the itinerary when the applicable catering package is selected.
- Calculate meal covers using ACTUAL DINERS, not only paying guests. Diners may include: paying guests, retreat hosts, facilitators, staff receiving meals, approved additional participants.
- Example: 3-night retreat, 28 paying guests + 1 host = 29 diners → 290 meal covers if all attend all 10 services.
- Allow different attendance counts per individual meal service.
- Per-meal-type rates: breakfast cost = breakfast covers × breakfast rate; regular lunch = covers × rate; light lunch = covers × rate; dinner = covers × rate.
- Total catering cost = meal costs + applicable staffing, delivery, service & other approved charges.
- Support an approved TOTAL catering quotation as an alternative pricing method.
- Initial dining planning estimates (4-day / 3-night / 29 diners): Signature Dining ≈ $8,000 (planning range $7,000–$9,000); Elevated Dining ≈ $15,000 (planning range $13,000–$17,000). Preliminary planning allowances, NOT confirmed vendor prices; admins must be able to update them.
- Do NOT proportionally scale every catering cost if actual pricing has fixed charges, minimums, staffing tiers, or supplier-specific conditions.
- Prevent duplicate charges for catering already included in the contracted package.

### 15. Service Pricing Calculations
- Retrieve each selected service's pricing method from the central pricing bank.
- Flat-fee: cost = approved flat fee.
- Per-person: cost = participating attendees × applicable per-person rate.
- Per-session: cost = # sessions × session rate.
- Per-hour: cost = # hours × hourly rate.
- Per-item: cost = selected quantity × unit rate.
- Transportation: calculate trips, vehicles & charges using passenger count, verified vehicle capacity, routing requirements, and the approved pricing method. Support minimum charges, pricing tiers, participant capacities, taxes, additional approved fees.
- Different services react differently to guest-count changes (per-person kayaking changes; flat-fee yoga doesn't unless more sessions/instructors needed).

### 16. Dependency & Automation Engine
- Every selection triggers the appropriate financial & operational consequences. Idempotent operations so repeated selections/retries/clicks do not duplicate tasks, expenses, or itinerary entries.
- Duration change → recalc chargeable days, venue estimates, meal quantities, preliminary itinerary, suggested deadlines; identify existing service commitments affected.
- Guest-count change → recalc meal covers, per-person service costs, welcome gift quantities, equipment requirements; check accommodation capacity, transportation requirements, activity participant limits; update profitability projections.
- Yoga selected → create event service selection; calc estimated cost; ask session qty + participant count; create instructor coordination task; create insurance verification requirements; calc equipment requirements; create proposed itinerary block; request approval.
- Guided kayaking selected → calc participant-based pricing; create excursion vendor request; check participant capacity; generate safety + weather contingency tasks; identify transportation requirements; create proposed itinerary block.
- Transportation selected → collect passenger + routing info; calc estimated vehicle requirements; create transportation coordination tasks; update budget; create proposed schedule entries.
- Service removed → remove uncommitted draft expense; update relevant forecast; review associated tasks & schedule entries; PRESERVE historical records; require approval before cancelling confirmed services/financial commitments.

## Part 6 — Retreat Profitability Simulator

### 17. Profitability Simulator Workspace
- Dedicated financial planning simulator — among the most valuable features. Hosts experiment with configs, attendance, ticket prices, service selections WITHOUT changing their official approved retreat.
- Mode A — Build from a desired profit: host enters desired profit, expected attendance, retreat duration, accommodation config, dining selection, activities, marketing expenses, other costs, expected processing fees. App calculates required revenue & suggests appropriate ticket prices.
- Mode B — Explore profitability at selected ticket prices: host enters desired ticket prices, expected occupancy by accommodation category, selected experiences, fixed & variable costs, processing fees. App calculates projected revenue, expenses, profit, profit margin & break-even enrollment.

### 18. Accommodation-Based Ticket Revenue
- 8 suggested accommodation categories for the standard full-campus config (standard positions / suggested price):
  - Shared room, shared bathroom — 8 — $2,150
  - Shared room, ensuite — 4 — $2,250
  - Open loft sleeping space — 2 — $2,300
  - Small private room — 1 — $2,300
  - Private room, shared bathroom — 6 — $2,450
  - Private king bedroom — 2 — $2,550
  - Private room, ensuite — 2 — $2,750
  - Entire private cabin — 3 — $3,250
- Recommended starting prices, NOT mandatory ticket prices; host can customize each category.
- Category revenue = ticket price × expected tickets sold. Total gross ticket revenue = sum of category revenues.
- Do NOT allow projected sales in any category to exceed verified event inventory.

### 19. Profitability Mathematics
- Distinguish fixed vs variable costs.
- Fixed: contracted venue fee, flat-fee facilitators, fixed transportation, fixed marketing, other fixed event charges.
- Variable: catering, per-person excursions, welcome gifts, per-guest supplies, percentage-based payment processing fees.
- Total expenses = fixed costs + variable costs + applicable fees.
- Projected profit = gross ticket revenue − total expenses. Projected profit margin = projected profit ÷ gross ticket revenue.
- Uniform ticket-price model: Required avg ticket price = (projected costs before % processing fees + desired profit) ÷ [expected paying guests × (1 − % processing fee)]. Do not calculate a valid ticket price when expected attendance is zero.
- Tiered accommodation pricing: suggest a ticket-price adjustment that preserves relative differences between categories unless host requests otherwise.
- Break-even (simplified uniform-price): Contribution per paying guest = net ticket revenue per guest − incremental variable cost per guest. Break-even guests = fixed costs ÷ contribution per guest, rounded up to next whole guest.
- For tiered ticket prices, variable catering rates, minimum vendor charges, or stepped staffing costs: calculate break-even by simulating feasible ticket-sale combinations & recalculating the complete cost model. Do NOT display an achievable break-even point that exceeds verified capacity. Disclose the assumed accommodation sales mix.

### 20. Scenario Comparison
- Hosts create, save, duplicate, rename & compare multiple profitability scenarios (e.g., original concept, budget-conscious, premium, conservative enrollment, expected enrollment, sold-out).
- Side-by-side comparison: guest count, duration, dining selection, experiences, avg ticket price, gross revenue, fixed costs, variable costs, total expenses, projected profit, profit margin, break-even attendance, remaining capacity, unpriced services.
- Adjust assumptions via sliders, buttons, editable inputs; immediate recalculation. Visual charts show profit at different enrollment levels & break-even point.
- Compare estimated, quoted & approved pricing assumptions. Do NOT overwrite official retreat when a scenario changes.
- "Submit Scenario for Coordinator Review" button. Approval required before applying a scenario to the official event configuration.

### 21. Intelligent Financial Guidance
- Rule-based financial guidance using calculated data. Examples:
  - Current configuration requires more ticket sales than verified inventory allows.
  - Desired profit achievable if modeled tickets sell.
  - Increasing avg ticket price by $X would reach target under selected assumptions.
  - Switching dining packages would reduce estimated cost by $X.
  - A service has not yet been quoted.
  - High fixed costs relative to expected enrollment.
  - Projected profit does not include a currently unpriced excursion.
- Suggestions grounded in actual calculations. Do NOT promise ticket sales, profit, or guaranteed business outcomes.

## Part 7 — The Guided Retreat Journey

### 22. Six-Stage Planning Experience
Map the existing 11 operational phases into six simple user-facing stages.

**Stage 1 — Getting Started:** Collect event name & ID, host info, assigned coordinator, selected package, property config, arrival/departure dates, contract signing date, approved quote, deposit status, contract & policy version, initial service preferences. Auto-reuse this info throughout the app.

**Stage 2 — Design Your Retreat:** Complete 38-question host brief. For ticketed retreats, complete 62-question avatar development exercise organized into nine guided exercises: (1) Avatar focus, (2) Real-life context, (3) Identity psychology, (4) Pain points & real frustrations, (5) Micro-moments, (6) Interests & experience psychology, (7) Purchasing psychology, (8) Offer alignment, (9) Research & validation. Present questions in small groups with guidance, examples, large response areas, save & continue, coordinator feedback, completion indicators. Distinguish genuine audience evidence from hypotheses. Do NOT invent customer research/testimonial evidence. Include retreat vision, desired outcomes, atmosphere, moodboard, programming, guest experience preferences.

**Stage 3 — Pricing & Experiences:** Connect interactive retreat builder, budget calculator, service catalog, preliminary itinerary, profitability simulator. Require approval of final offer, pricing, capacity & selected services.

**Stage 4 — Launch & Enrollment:** Retreat offer development, approved audience profile, accommodation prices, website & registration prep, marketing assets, email sequences, social media planning, content calendar, registration testing, payment setup, guest policies, launch approval, enrollment tracking, minimum enrollment review. Do NOT approve public registration until inventory/financial/policy/checkout requirements complete. For Gathering events, replace with invitation & RSVP workflows.

**Stage 5 — Prepare for Your Guests:** Guest registration, room assignments, roommate requests, dietary intake status, accessibility request status, outstanding payments, final catering counts, vendor confirmations, equipment readiness, transportation, hospitality supplies, welcome gifts, arrival communications, final itinerary approval, staff assignments, safety & emergency readiness, final financial approvals.

**Stage 6 — Host & Close Out:** Property walkthrough, staff-facing run of show, guest check-in, daily event coordination, guest checkout, property inspection, cleaning & restocking, guest feedback, financial reconciliation, host payout approval, post-event debrief, improvement actions. Archive completed events WITHOUT deleting historical information.

## Part 8 — Accommodations & Event Logistics

### 23. Accommodation Management
- Use workbook's cabin-level & room-level inventory.
- Standard full-campus config = 28 sellable guest accommodation positions, Cabin 9 reserved for host.
- Only enable inventory verified for the specific event.
- Track: available positions, temporary holds, hold expiration, confirmed reservations, assigned guests, roommate requests, cancelled reservations, blocked accommodations, event-specific verified capacity.
- Each standard reservation consumes one accommodation position.
- Do NOT auto-enable bed-sharing, Murphy beds, or additional occupancy — handle as case-by-case coordinator-approved exceptions.
- Disclose open loft sleeping, shared bathrooms, reduced ceiling height where applicable.
- Server-side transactional inventory controls to prevent double-booking.
- Do NOT enable public simultaneous checkout until inventory & payment integration tested.

### 24. Interactive Itinerary Builder
- Visual calendar auto-generates correct number of retreat days.
- Arrival-day check-in 9:00–11:00 AM. Departure-day checkout 1:00 PM.
- Include: applicable meal services, selected experiences, host programming, workshops, excursions, free time, transportation, opening & closing activities.
- Standard recommended meal windows: Breakfast 7:30–9:00 AM, Lunch 12:00–1:00 PM, Dinner 6:00–7:00 PM.
- Breakfast NOT provided on arrival day under standard catered schedule. Dinner NOT provided on departure day. Arrival & departure lunches are light lunches.
- Hosts may request meal-time adjustments (~30 min) or custom requests; changes require coordinator & relevant supplier approval.
- Drag-and-drop / intuitive activity scheduling.
- Detect: overlapping activities, scheduling conflicts, space conflicts, equipment conflicts, vendor availability conflicts, activities outside event dates, meal/departure conflicts, insufficient setup/transition time.
- Separate guest-facing & staff-facing itinerary views. Staff-facing run of show includes operational responsibilities, equipment, vendor arrival, setup, transitions, contingency plans.

## Part 9 — Financial Operations

### 25. Host Payment Milestones
- Standard contracted schedule: 30% at signing; additional 30% due 90 days before arrival; remaining 40% due 30 days before arrival.
- Shorter lead-time: signing 31–90 days before arrival → 60% base fee due at signing; signing ≤30 days before arrival → 100% of contracted charges due at signing.
- All agreed host obligations settled by 30 days before arrival, subject to earlier supplier deadlines.
- Later approved additions funded separately.
- Auto-calculate milestones from approved contract amount + event dates. Display outstanding balances, upcoming due dates, received payments, payment status.

### 26. Guest Payment Collection
- Two methods: (1) host manages guest payments independently; (2) Trembly Bald manages guest payments through contracted CRM + payment workflow.
- Initial host payment must be paid directly by the host.
- Subsequent eligible cleared guest receipts may offset host obligations ONLY when contractually authorized; host remains responsible for any shortfall.
- Do NOT treat projected ticket revenue or unpaid guest balances as available funds.
- Payment management included in The Signature Retreat without additional admin fee. Actual processor fees apply. Independent collection does not reduce package price.
- Configurable guest installment schedules, eligibility, balance deadlines per approved policies.
- Do NOT publish unapproved refund/cancellation terms.

### 27. Host Payout & Reconciliation
- When TB manages guest payments: NO host payouts before event concludes.
- Track: cleared guest receipts, host direct payments, authorized offsets, outstanding venue charges, approved supplier expenses, processing fees, refunds, documented damages, other authorized deductions, required reserves.
- Reconcile each transaction once. Prevent double deduction of previously settled venue/vendor charges.
- Require finance approval before final host settlement.
- Initially implement payout tracking/calculation/approval (NOT automatic money transfers).
- Profit-sharing is NOT part of current business model.

## Part 10 — Project Management & Operational Intelligence

### 28. Event-Specific Tasks
- Generate event-specific task plan from master task bank using package selections, service selections, event dates, conditional rules.
- Each task: plain-English name, responsible role, assigned person, planning stage, description, suggested deadline, actual deadline, dependencies, status, completion requirements, evidence, review/approval, linked event record, direct link to relevant workspace.
- Statuses: Not Started, In Progress, Waiting, Blocked, Done, Not Applicable.
- Do NOT count tasks complete unless required evidence/deliverables exist. Require a reason when an applicable task marked Not Applicable.
- Allow phases to overlap. Auto-generate recurring checkpoints + supplier-specific deadlines where applicable.

### 29. Approval Gates
- Approval requirements for: signed contract + initial payment, property availability, retreat vision & offer, verified accommodation capacity, approved budget, approved vendor selections, approved catering arrangements, guest registration launch, host payment milestones, final itinerary, guest readiness, safety readiness, property inspection, final financial reconciliation.
- Prevent a requested service being marked confirmed until requirements satisfied.
- Display blockers clearly + direct responsible person to next action.

### 30. Communication & Notifications
- In-app notification system supporting: upcoming task deadlines, overdue tasks, approval requests, coordinator feedback, missing questionnaire responses, vendor document expiration, pending quotations, upcoming host payments, enrollment checkpoints, final readiness milestones, schedule changes.
- Reminders configurable through appropriate CRM integrations AFTER authorized + tested.
- Do NOT send live emails/SMS during development.

## Part 11 — CRM Integration & Technical Requirements

### 31. CRM Integration
- Use supported backend capabilities where available. Prepare integration points for: contacts, opportunities, pipelines, calendars, appointment scheduling, forms, email campaigns, SMS workflows, payment records, approved webhooks, event onboarding automations.
- Intended workflow: retreat lead enters CRM → sales opportunity created → lead schedules discovery call → contract + initial payment completed → authorized coordinator creates/activates retreat workspace → host receives secure access → event-specific tasks & questionnaires generated → host begins guided planning journey.
- Use supported, documented API endpoints. Store credentials securely on server via secret management. Do NOT expose private API keys in browser code.
- Do NOT claim an integration is functional before configured + tested. If a required integration is unavailable, clearly identify it as requiring configuration.

### 32. Security & Data Privacy
- Implement: secure authentication, event-specific access controls, server-side authorization, role-based permissions, secure file storage, audit logs, version history, validation of financial/operational inputs, appropriate backup + export.
- Restrict access to: internal venue margins, confidential supplier pricing, vendor insurance documents, sensitive guest dietary/medical info, emergency contact records, guest payment transaction details, incident reports, damage assessments, private financial reconciliation records.
- Do NOT store raw card info. Use supported payment providers for processing. Do NOT expose confidential info via client-side queries, hidden pages, or unauthorized API requests.

## Part 12 — Development & Testing

### 33. Build Sequence
Complete architecture first, then implement working modules in manageable releases.
- **Release 1 — Foundation:** Authentication, user roles, event access controls, administrative control center, central database, service catalog, pricing bank, package management, event creation, homepage, six-stage retreat journey. (Admin data sources established early so rest of app retrieves from consistent source.)
- **Release 2 — Interactive retreat builder:** Date/duration selection, attendance config, visual dining/activity selection cards, quantity controls, real-time financial summary, deterministic calculation engine, operational dependency engine, persistent draft configs, coordinator service requests.
- **Release 3 — Profitability simulator:** Accommodation-based ticket pricing, fixed/variable cost calcs, profit targets, suggested ticket prices, break-even modeling, attendance scenarios, scenario comparisons, financial charts, scenario submission + approval.
- **Release 4 — Operational coordination:** Guided host questionnaires, avatar exercises, full task management, vendor management, accommodation management, equipment inventory, calendar builder, approval workflows, readiness tracking, closeout workflows.
- **Release 5 — CRM & payment integrations:** CRM onboarding, CRM sync, guest registration, notifications, payment tracking, secure booking operations, financial reconciliation, advanced leadership reporting.
- Do NOT mark future modules as functional before implemented.

### 34. Acceptance Tests
Use clearly labeled fictional demonstration data. Minimum test scenarios:
- **Pricing & calculations:** 3 nights → 4 chargeable days; 4 nights → 5 chargeable days; 4 chargeable days × $5,000 = $20,000 venue fee; 20% discount → $16,000 base fee; $16,000 → installments $4,800/$4,800/$6,400; 3 nights → 10 meal services; 4 nights → 13 meal services; 28 guests + 1 host → 290 meal covers (3-night fully catered); switching dining replaces previous; per-person services recalc on participant change; flat-fee services unchanged unless qty/conditions change; unknown quotes ≠ zero; included services not charged twice.
- **Administrator controls:** adding service makes it available to new builders; updating rate changes eligible new estimates; updating master price ≠ change signed contract; deactivating service removes from new selections but preserves history; internal supplier costs inaccessible to hosts; expired insurance → warning/blocker.
- **Operational dependencies:** adding yoga → instructor/equipment/approval tasks; adding kayaking → vendor/capacity/safety/scheduling requirements; changing event dates → recalc deadlines + identify impacted commitments; repeated clicks → no duplicate records; removing confirmed service → change approval required; itinerary auto-reflects approved selections.
- **Profitability simulator:** changing projected ticket sales → updates revenue + variable costs; changing ticket prices → updates projected profit; fixed costs don't incorrectly decrease when guest count decreases; break-even respects capacity; unattainable profit target identified; multiple scenarios saved + compared; scenario changes ≠ alter approved retreat.
- **UX & security:** data persists after refresh + sign back in; different roles see appropriate dashboards; hosts can't access unauthorized events; Gathering events skip unnecessary ticketed-retreat workflows; completion progress requires evidence; sensitive records restricted; mobile + desktop function; admin controls/buttons perform advertised actions.

### 35. Final Instruction
- App should feel like an intelligent retreat planning partner.
- Host can select experiences, build retreat, understand financial implications, experiment with profitability, work through planning journey without understanding spreadsheets/complicated operational systems.
- Admins maintain business pricing, services, property inventory, vendors, workflows, rules from one centralized control center.
- Coordinator automatically receives info, tasks, approvals necessary to deliver the experience the host designed.
- Prioritize: functional mathematics, accurate data relationships, reliable dependencies, persistent records, secure permissions, exceptional usability.
- Build a real working Retreat Success Operating System, not simply a beautiful website.

## Requirements Checklist
- [x] Part 1 received: Project overview, visual identity, roles & permissions, homepage, navigation
- [x] Part 2 received: Admin control center (11 modules), centralized data architecture, pricing versions & historical protection
- [x] Part 3 received: Package routing (3 packages — The Gathering, The Retreat Experience, The Signature Retreat), cross-package rules
- [x] Part 4 received: Interactive retreat builder (5 steps), persistent live financial summary, payment workflow requirements
- [x] Part 5 received: Central calculation engine, venue pricing, catering calculations, service pricing, dependency & automation engine
- [x] Part 6 received: Profitability simulator (2 modes), accommodation-based ticket revenue (8 categories), profitability math (fixed/variable, break-even, tiered), scenario comparison, intelligent financial guidance
- [x] Part 7 received: Six-stage guided retreat journey (Getting Started → Design → Pricing & Experiences → Launch & Enrollment → Prepare → Host & Close Out), 38-question brief, 62-question avatar (9 exercises)
- [x] Part 8 received: Accommodation management (28 positions, Cabin 9 host), interactive itinerary builder (meal windows, conflict detection, guest/staff views)
- [x] Part 9 received: Host payment milestones (30/30/40 + short-lead rules), guest payment collection (2 methods), host payout & reconciliation (tracking/approval, no auto-transfers, no profit-sharing)
- [x] Part 10 received: Event-specific tasks (statuses, evidence, dependencies), approval gates (13 gates), communication & notifications (in-app, no live email/SMS in dev)
- [x] Part 11 received: CRM integration (workflow, secure credentials, no premature claims), security & data privacy (restrictions, no raw card data)
- [x] Part 12 received: Build sequence (5 releases), acceptance tests (pricing/admin/dependencies/simulator/UX-security), final instruction
- [ ] Architecture review & implementation plan (awaiting "END OF SPECIFICATION — BEGIN ARCHITECTURE REVIEW")
- [ ] Build (awaiting approval)

## Open Questions / Conflicts
- Workbook referenced as "operational source of truth" but not yet provided in-text — still awaiting the 150 operational tasks, 38-question design brief, 62-question avatar questionnaire, and detailed workbook content (business policies beyond venue/catering, cancellation terms, vendor rates, equipment counts, accommodation inventory). Do NOT invent these.
- "Visual six-stage retreat roadmap" (Part 1 homepage) — NOW ENUMERATED in Part 7 (Stages 1–6). Resolved.
- CRM integration specifics — Part 11 provides intended workflow + integration points; actual API endpoints/credentials require configuration + testing. Do NOT claim functional before tested.
- Specialized staff permission definitions (finance, property ops, guest services) — Part 11 confirms role-based permissions + restrictions; granular role definitions still admin-configurable.
- Actual service prices, vendor rates, accommodation inventory, equipment counts — NOT to be invented; use admin-configurable values + reference values provided ($5,000/day venue, Signature/Elevated dining ranges, 8 accommodation category starting prices, 28 sellable positions).
- Specific business policies (cancellation terms, refund policies, membership rules, installment eligibility, vendor approval requirements) — awaiting workbook or admin config. Host payment schedule (30/30/40 + short-lead rules) now fully specified in Part 9.
- Payment integration: Payments connected but ZERO products configured; live transactions must NOT be enabled until payment workflow configured/reviewed/tested. Host-facing selection updates estimates + generates approval requests, never auto-charge. Payout = tracking/approval only initially (no auto-transfers).
- Elevated Dining "replaces" Signature Dining (not additive) — confirm how that affects pricing (replace base, or differential pricing). Awaiting clarification or workbook rule.
- Accommodation categories: 8 "standard positions" sum to 28 — CONFIRMED in Part 8: standard full-campus = 28 sellable guest positions, Cabin 9 reserved for host. Resolved.
- 11 operational phases mapped to 6 user-facing stages (Part 7) — the 11 internal phases themselves not enumerated; awaiting workbook detail if needed for coordinator-facing views.
- Itinerary meal rules: breakfast not on arrival day, dinner not on departure day, arrival/departure lunches are light lunches — specified.
- Cloud backend: NOT yet enabled. App needs persistent data, auth, file storage, secure permissions. Recommend enabling Cloud (More → Cloud) before/at architecture review; until then, build with local demo data so preview works. Do NOT hand-roll a backend.
- Build sequence: 5 releases defined (Part 12). Architecture review should propose implementation plan aligned to these releases.

## Clarification: Signature vs. Elevated Dining & Automatic Catering Recalculation (received after spec)

**Mutual exclusivity:** Signature Dining and Elevated Dining are two mutually exclusive dining packages. Switching from Signature to Elevated *completely replaces* the Signature estimate with the Elevated estimate — never adds both. (Confirms spec §10 Step 2 and Blueprint `Dining & Cost Rules`.)

**Planning estimates (not fixed prices), for a 4-day/3-night retreat with 29 diners:**
- Signature Dining: ~$8,000 total (planning range $7,000–$9,000)
- Elevated Dining: ~$15,000 total (planning range $13,000–$17,000)

**Automatic recalculation:** Catering costs must recalculate immediately whenever retreat duration or diner count changes. The engine considers:
1. Number of retreat days and nights
2. Number of guests receiving meals
3. Additional diners (hosts, facilitators, staff)
4. Number and type of meal services
5. The selected dining package
6. Actual meal rates, minimum charges, staffing costs, and other pricing rules from the admin catering database

**Standard fully-catered meal formula (N nights):**
- Breakfasts = N
- Regular lunches = N − 1
- Light lunches = 2
- Dinners = N
- Total meal services = 3N + 1
- Examples: 3 nights = 10 services; 4 nights = 13; 5 nights = 16
- 29 diners × 10 services (4-day retreat) = 290 meal covers

**Recalculation propagation:** Duration/diner changes must immediately update meal counts → estimated catering cost → overall retreat expenses → cost per guest → projected profit → profitability simulator. Downward changes subject to supplier minimums and fixed costs.

**Pricing source:** All catering pricing pulled from the admin-managed catering database. Admins can change meal rates, staffing charges, supplier minimums, and other expenses without code changes. No simple fixed catering price; no proportional scaling assumption — apply the actual configured pricing structure per dining package.

**No double-charge:** If catering is included in the signed retreat package, do not double-charge it. Only calculate separately approved incremental upgrades.

**Draft vs. committed:** All changes update draft estimates immediately. Changes affecting an already-approved quote or contracted supplier booking require review and approval before changing committed amounts.

## Clarification: CRM Platform and Integration Scope (received after spec)

**Platform decision:** GoHighLevel is the CRM platform. Do NOT build a duplicate CRM from scratch and do NOT connect a separate CRM provider.

**Two CRM workflows:**

1. **Trembly Bald's internal CRM** — integrate the portal with the existing GoHighLevel CRM to manage retreat leads, booked hosts, contacts, opportunities, appointments, onboarding and relevant communications. Use GoHighLevel's native integrations where available; where API authentication is required, identify the necessary permissions and configuration.

2. **CRM setup for Signature Retreat hosts** — for clients who purchase The Signature Retreat, Trembly Bald helps set up and configure the client's retreat marketing and guest management systems within GoHighLevel (possibly a dedicated sub-account or appropriately isolated CRM setup, per client needs and account structure). This includes pipelines, contacts, registration forms, calendars, email/SMS workflows, website integration and payment collection where contracted. This is an operational deliverable of The Signature Retreat package, NOT a new CRM application.

**Rules:**
- Keep the retreat planning portal's operational database separate from CRM contact records where appropriate, with secure links between them.
- Support multiple retreat hosts without mixing their guest data.
- Do not automatically create sub-accounts or connect payment systems without administrator approval.
- If credentials or permissions are needed, mark the integration as "Requires Configuration" and explain precisely what is required.
- Do not paste API tokens or private credentials into chat — use secure integration settings or server-side secrets.
- Continue building portal features that do not depend on an active CRM connection.
