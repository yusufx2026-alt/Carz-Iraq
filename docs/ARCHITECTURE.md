# Carz Iraq — Architecture

This document records the architectural decisions behind Carz Iraq and, just as importantly, the reasoning behind them. It is the single reference for "why does this project look the way it does" -- read it before adding a feature.

## 1. What this phase is, and isn't

Carz Iraq's brief was delivered as a long sequence of prompts describing, cumulatively, a complete two-application platform: a React Native/Expo mobile app (Customer + Dealer) and an Electron desktop app (Super Admin), sharing one Supabase backend, with full marketplace features (search, filters, favorites, comparison, realtime messaging, appointment booking, dealer inventory management, notifications, dealer/showroom verification, vehicle moderation) on top.

That is substantially more than one sitting can responsibly implement end-to-end -- especially against a project with no live Supabase credentials to test real data flows against. Building all of it quickly would mean shipping a large volume of unreviewed, unvalidated code. This repository instead delivers, in successive scoped rounds, what was explicitly asked for at each point: first **a complete, correct, tested foundation** for the mobile app that every later feature phase can build on cleanly, plus **one fully-wired vertical slice** (the customer home feed) proving the whole stack actually works end to end, not just in theory; then, once the brief's later prompts explicitly requested it, **the Electron Super Admin foundation** plus five fully-wired features built on top of it in turn -- **User Management**, **Dealer/Showroom Management**, **Vehicle Moderation**, **Reports & Moderation**, and **Appointment Management** -- each verified to the same bar before the next began.

Concretely, this repository delivers:

- A complete, normalized PostgreSQL schema (27 tables) with Row Level Security on every table, validated by applying every migration to a real Postgres instance and running a scripted set of positive/negative authorization tests against it (see §16).
- The full navigation skeleton for both mobile role areas (Customer, Dealer) plus a lightweight mobile Admin surface -- every screen exists and is reachable and correctly guarded, most rendering an honest "not built yet" placeholder rather than fabricated content.
- The complete mobile design system / UI primitive library (19 components), theme system (light/dark, red accent, semantic tokens), and localization architecture (English/Arabic, RTL/LTR), all real and reusable, not sketches.
- Auth end-to-end: registration, login, logout, password reset, email verification, session persistence, role-based routing -- wired to real Supabase Auth calls (not mocked), and load-bearing tested via the compiled web build (see §16).
- A separate Electron + React + TypeScript Super Admin desktop application (`admin/`, its own package with its own toolchain -- see §2) with a real security-conscious foundation (contextIsolation, no Node integration, safeStorage-backed session persistence) and five fully-wired features: platform-wide **User Management** (statistics, search/filter/sort/pagination, per-role detail views, suspend/reactivate with a required audit-logged reason), **Dealer/Showroom Management** (verification statistics, search/filter/sort/pagination, a dealer detail view covering showrooms/branches/staff/vehicle and appointment counts/activity, and approve/reject/suspend/reactivate workflows for both dealers and individual showrooms), **Vehicle Moderation** (listing statistics, search/filter/sort/pagination across nine status values, a listing detail view with specs/gallery/dealer-showroom-branch relationships/review history, and approve/reject/suspend/restore/archive workflows), **Reports & Moderation** (a seven-state triage lifecycle with priority, assignment, required-note resolve/reject/escalate, internal admin-only notes, and a polymorphic reported-entity preview that links into the Vehicle/Dealer/User screens above rather than duplicating them), and **Appointment Management** (a full scheduling-oversight state machine layered onto the appointment system the mobile app's foundation already shipped -- list/calendar views, exact-timestamp double-booking conflict detection, and confirm/decline/complete/reschedule/cancel/mark-no-show actions, each backed by a real server-side transition rule, not a client-side check) -- every mutating action across all five audit-logged and notification-triggered, and the whole app verified by an actual headless launch of the packaged build, not just a successful compile (see §16).
- A documented, honest map (§17) of everything requested but not yet built, and why.

What is deliberately **not** built yet, in either client: full customer search/filter/sort UI, dealer inventory CRUD with image upload, realtime chat UI, appointment booking UI, platform notifications UI, and the customer/dealer-facing _reporting submission screens_ (a "Report" action on vehicle/dealer/showroom/message screens -- §17 explains why this one specifically was deferred alongside the rest, not built partially). The Electron app has no remaining major phase from the brief; the small residual gaps that exist (e.g. dealer verification _document_ review) are recorded in §17. The backend design supports all of the mobile-side items above without further schema changes (that was one of the explicit goals), but their UI is future work.

## 2. Two-client backend architecture

```
                    Supabase (single backend)
                    Auth · PostgreSQL · Storage · Realtime
                              │
              ┌───────────────┴────────────────┐
              │                                 │
     React Native + Expo                     Electron + React + TS
     Customer + Dealer                       Super Admin (admin/)
     (repo root: app/, src/)                 (own package.json, own toolchain)
```

Both clients talk to the same Supabase project through the public anon key and are authorized identically: a JWT identifying the signed-in user, checked against role/ownership by **Row Level Security policies that live in the database**, not in either client. This is the property that made adding the second client safe once it was time to: nothing about Electron's arrival required touching the schema, RLS policies, or the mobile app, because authorization was never client-specific to begin with. A dealer role reading `cars` is authorized the same way whether the request comes from the RN app or an Electron session using the same Supabase JS client -- and `admin/src/types/database.types.ts` is a byte-for-byte copy of the mobile app's, so both clients see the same schema.

### The Electron app (`admin/`)

Lives at the repo root alongside the mobile app as a second, fully independent Node package -- its own `package.json`, `node_modules`, TypeScript project (composite `tsconfig.json` referencing `tsconfig.app.json`/`tsconfig.node.json`), and build tooling (Vite + `vite-plugin-electron`, not Expo/Metro). The root `tsconfig.json` and `eslint.config.js` both explicitly `exclude`/`ignore` `admin/` -- it is never compiled or linted under the mobile app's Expo/React-Native-flavored configs, and vice versa. Nothing here is a monorepo tool (no npm workspaces, Turborepo, Nx); two independently-buildable sibling folders was simpler and sufficient at this scale.

**Process architecture** (`admin/electron/`):

```
main.ts (Node, full privileges)
   │  owns: BrowserWindow, safeStorage-encrypted session file
   │
   ├── IPC (contextBridge, narrow named methods only)
   │
preload.ts (bridge -- contextIsolation: true)
   │
renderer (React 19 + Vite, contextIsolation: true, nodeIntegration: false, sandbox: true)
   │  owns: all UI, Supabase client, TanStack Query, routing
```

`electron/preload.ts` exposes exactly one global, `window.carzIraqAdmin`, with four methods total (`secureStorage.getItem/setItem/removeItem`, `app.getVersion`) -- no `fs`, `child_process`, `shell`, or raw `ipcRenderer` ever reaches the renderer. Session persistence uses Electron's `safeStorage` API (OS keychain encryption -- Keychain/DPAPI/libsecret) via IPC to the main process, the desktop equivalent of the mobile app's `expo-secure-store`-backed `LargeSecureStore`: a renderer's `localStorage` is plain unencrypted disk, not an acceptable place to keep a Supabase refresh token for a privileged account. As with the mobile app, no service-role key exists anywhere in `admin/` -- the renderer authorizes purely as whichever user actually signed in, through the same anon-key + RLS boundary.

**Access is gated to `SUPER_ADMIN` specifically**, not `ADMIN` (`src/constants/roles.ts`'s `isSuperAdminRole()`), matching Prompt 05's "the Electron application is exclusively for SUPER_ADMIN." A correctly-authenticated `ADMIN`/`DEALER_OWNER`/`CUSTOMER` session is denied at a dedicated `AccessDeniedPage` (never shown any admin screen, not even briefly) with a sign-out action, mirroring the mobile app's `Stack.Protected` guard pattern one level up: `RootGate` in `admin/src/App.tsx` is the single navigation decision point, exactly like the mobile app's root layout.

**What's built:** the foundation (secure Electron shell, Supabase client, auth/session, sidebar+header layout, a reusable Admin design-system subset -- Button/Input/Select/Textarea/Card/Badge/Dialog+ConfirmDialog/DataTable+Pagination/Toast/EmptyState/ErrorState/Skeleton, all on the same red-accent CSS-variable tokens as the mobile app, ported to plain Tailwind CSS since NativeWind is React-Native-specific), a real Dashboard with live aggregate counts, the full **User Management** module (Prompt 17): statistics, debounced search, role/status filters, sortable/paginated table, per-role detail view (customer/dealer/staff/admin sections), and suspend/reactivate with a required reason, a confirmation dialog, and an audit trail; the full **Dealer & Showroom Management** module (Prompt 18): verification statistics, debounced search (business name + owner name/email), verification-status filter, sortable/paginated table, and a dealer detail view showing every showroom, branch (with active/inactive toggle), staff member (reusing the Users module's suspend/reactivate against that staff member's own profile, since a staff account's status IS its profile status -- no separate code path), vehicle/appointment status breakdowns, and a merged audit-log activity feed, with approve/reject/suspend/reactivate for both dealers and individual showrooms; the full **Vehicle Moderation** module (Prompt 19): listing statistics across all nine `listing_status` values, debounced search (title/VIN/exact ID), status/brand/body-type/fuel-type/transmission filters plus price and year ranges, an 8-option sort, a selectable page size, and a listing detail view showing specifications (resolved through the linked `car_variants`/`models` row when present, car-level overrides otherwise), pricing, an image gallery, the dealer/showroom/branch relationship (linking back into the existing Dealer detail view rather than duplicating it), and a review-history feed -- with approve/reject/suspend/restore/archive workflows for listings; the full **Reports & Moderation** module (Prompt 20): statistics across status/priority/unassigned counts, debounced search (report ID/reporter/description), status/priority/target-type/reason/assigned-admin/date-range filters, a priority-then-oldest triage queue ordering, and a report detail view with a polymorphic reported-entity preview (vehicle/dealer/showroom/user link into their existing management screens rather than duplicating them; message/appointment/review render inline, having no dedicated admin screen yet) -- with assignment, a seven-state status workflow (start review/investigate/resolve/reject/escalate/reopen, each transition server-validated and a resolution note required for resolve/reject/escalate), admin-only internal investigation notes, and a merged audit-log history feed; and the full **Appointment Management** module (Prompt 21): statistics across all seven `appointment_status` values plus a live scheduling-conflict count, debounced search (customer name/email/notes/exact ID), status/type/date-range filters, a list view and a month-calendar view (per-day counts, conflict highlighting, click-through to that day's list), and an appointment detail view showing the customer/showroom/dealer/branch/vehicle relationships (linking into the existing User/Dealer/Vehicle screens), a scheduling-conflict warning linking to the other conflicting appointment(s), and confirm/decline/complete/reschedule/cancel/mark-no-show admin actions -- each backed by the real `validate_appointment_status_transition()` state machine (`docs/DATABASE.md` §5), not a client-side check, including its non-bypassable rules (a no-show can't be marked before its scheduled time; a cancellation always requires a reason). Every action across all five modules is confirmed via dialog where destructive or state-changing (a reason is required for reject/suspend/resolve/escalate/cancel), and audit-logged and notification-triggered (`notify_on_dealer_verification_change()`/`notify_on_showroom_status_change()`/`notify_on_car_status_change()`/`notify_on_report_created()`/`notify_on_report_status_change()`/`notify_on_report_assignment()`/`notify_on_appointment_status_change()`, §9 of `docs/DATABASE.md`). Every other sidebar destination (Notifications, Settings) is a reachable, honestly-labeled "coming soon" placeholder, the same convention the mobile app uses for its unbuilt screens.

**What's not built:** every Admin phase explicitly scoped by the brief's numbered prompts (User Management, Dealer/Showroom Management, Vehicle Moderation, Reports & Moderation, Appointment Management) is complete. The smaller residual gaps that remain -- including the customer/dealer-facing report _submission_ screens, which Prompt 20 itself asked for alongside the Admin triage system, and the customer/dealer-facing appointment _booking_ screens the Admin oversight module in turn manages -- are recorded in §17, not silently dropped.

**Role model note:** early prompts specified five roles (`SUPER_ADMIN`, `ADMIN`, `DEALER_OWNER`, `DEALER_STAFF`, `CUSTOMER`); a later prompt framed the model around four, mapping `SUPER_ADMIN` to the desktop app and the rest to mobile. Both are honored: the database keeps all five (`ADMIN` is a genuine intermediate moderation tier -- listing/report review -- distinct from `SUPER_ADMIN`'s platform-level authority over billing plans, users, and system settings), and the client-routing question ("which app do you land in") is answered by role: `ADMIN` and `SUPER_ADMIN` both still use the mobile app's lightweight `(admin)` moderation surface (§4) for on-the-go review, and `SUPER_ADMIN` additionally gets the Electron app for full platform administration. Nothing about this was hard to wire up when the second client actually arrived -- it was an enum, a routing function (`roleToAppArea` in the mobile app's `src/constants/roles.ts`), and one role check (`isSuperAdminRole` in `admin/src/constants/roles.ts`).

## 3. Project structure

```
app/                 Expo Router routes -- see §4
src/
├── components/
│   ├── ui/            Design-system primitives (Button, Input, Card, Dialog, ...)
│   ├── common/         Screen-level composites (Screen, LoadingState, QueryBoundary, ...)
│   └── cars/            Domain components not generic enough for ui/ (CarCard)
├── features/          One folder per domain; React Query hooks that call services/
├── services/            *.service.ts -- the ONLY files that import `supabase` for data access
├── lib/
│   ├── supabase/         The one Supabase client + secure session storage adapter
│   ├── query/             QueryClient + the query-key factory
│   └── storage/           Storage bucket URL resolution helpers
├── stores/              Zustand: auth session, locale, theme, search filters, toasts
├── schemas/              Zod schemas, one per form, exported alongside their inferred type
├── types/                database.types.ts (schema mirror) + one file per domain re-exporting from it
├── constants/            Enums mirrored from the DB, design tokens, app-wide constants
├── hooks/                useAuth-adjacent hooks, theme/locale sync
├── i18n/                 en/ar resources + RTL sync logic
├── config/               env.ts -- validated environment access
└── utils/                cn(), currency formatting, error normalization
```

**Why a `services/` layer separate from `features/`:** `services/*.service.ts` functions are plain async functions that take/return domain types and are the only code that imports `supabase` directly. `features/*/useX.ts` wraps them in `useQuery`/`useMutation`. This means: (a) no component ever imports `supabase` directly -- data access is swappable/testable independently of React; (b) the same service function could be reused from a non-React context (an Edge Function, a script) without change. This mirrors the "keep business logic outside UI components" and "centralize validation schemas" requirements running through every phase of the spec.

Route files (`app/**`) are intentionally thin: they compose `features/` hooks and `components/`, never call `services/` or `supabase` directly.

## 4. Navigation architecture

Expo Router (file-based) with four top-level route groups: `(auth)`, `(customer)`, `(dealer)`, `(admin)`, each with its own nested layout. Tab navigators (`(tabs)/`) are nested inside `(customer)` and `(dealer)` for the primary 5-item bottom nav each role gets; `(admin)` is a flat Stack (no tabs) since it's a secondary, moderation-focused surface, not a primary daily-use area.

```
app/
├── _layout.tsx        Root: providers, Stack.Protected role gating (below)
├── index.tsx           Picks *which* protected group an authenticated user lands in
├── (auth)/              login, register, forgot-password, verify-email
├── (customer)/(tabs)/   home, search, favorites, messages, profile
│   ├── cars/[id], showrooms/[id], compare, appointments/, settings/
├── (dealer)/(tabs)/     dashboard, inventory, messages, appointments, profile
│   ├── cars/create, cars/[id], cars/[id]/edit, showroom/, analytics/, settings/
└── (admin)/             dashboard (hub), users, dealers, showrooms, cars, reports,
                          appointments, settings (flat, no tabs)
```

### Root gating: `Stack.Protected`

`app/_layout.tsx` gates each role group with Expo Router's `Stack.Protected`:

```tsx
<Stack.Protected guard={!isAuthenticated}>
  <Stack.Screen name="(auth)" />
</Stack.Protected>
<Stack.Protected guard={isAuthenticated && appArea === 'customer'}>
  <Stack.Screen name="(customer)" />
</Stack.Protected>
// ...same for (dealer), (admin)
```

This was a deliberate revision from an earlier draft that put a manual `if (!isAuthenticated) return <Redirect ... />` check independently in _every_ group's `_layout.tsx`. That pattern compiles and looks reasonable, but **caused a real, reproducible infinite redirect loop** when validated (see §16) -- two independent layouts each re-deriving "am I allowed here" from the same auth state, each issuing its own `<Redirect>`, can race. `Stack.Protected` centralizes the decision in one place and is expo-router's own mechanism for exactly this pattern; group layouts are now plain (no auth logic). `app/index.tsx` still exists because `Stack.Protected` only answers "can you see this group," not "which of several valid groups should an authenticated user be sent to" -- that role→destination mapping stays in one function, `roleToAppArea()`.

**This is a UX convenience, not the security boundary.** Even if every guard here were deleted, a dealer session still could not read another showroom's data, because Supabase RLS enforces that at the database level regardless of which screen the client thinks it's showing (§6, §7).

### Route naming and deep linking

Route segments use plain nouns (`cars`, `showrooms`, `appointments`, `conversations`, `settings`), matching the "predictable route naming" requirement. The app scheme (`carziraq://`) plus Expo Router's automatic linking config means every dynamic route (`cars/[id]`, `showrooms/[id]`) is already deep-link-addressable; no additional linking configuration was needed.

### What's scaffolded vs. built

Every screen in the tree above exists, is correctly role-guarded, and is either a real, data-wired screen or an explicit `PlaceholderScreen` (icon + title + "will be built in a later phase" -- never fabricated content). Real, end-to-end-wired screens: login, register, forgot-password, verify-email, the customer home feed (list of published cars from Supabase), car detail, settings (language/theme), and both customer/dealer profile screens (with working logout). Routes named in later prompts but not yet in this tree (`conversations/[id]`, `notifications`, `appointments/[id]`, `settings/language`, `settings/currency`, `settings/account`, dealer `showroom/edit`, `showroom/branches`, `staff/`) are recorded here as the next additions to the same pattern, not built speculatively ahead of their features.

## 5. Authentication & session architecture

Supabase Auth, email/password, is the only identity provider. The architecture supports adding OAuth providers later without restructuring: `src/services/auth.service.ts` wraps every `supabase.auth.*` call, so a new provider is new functions in one file plus new UI, not a new session model.

```
src/lib/supabase/client.ts        One client for the whole app (never created ad hoc)
src/lib/supabase/secure-store.ts  LargeSecureStore: encrypted session persistence (below)
src/stores/authStore.ts           Zustand: the raw session (client state)
src/features/auth/useProfile.ts   TanStack Query: the `profiles` row (server state)
src/features/auth/useAuth.ts      Combines both into { isLoading, isAuthenticated, role, ... }
src/features/auth/useInitializeAuth.ts  Mounted once in the root layout: restores + subscribes
```

**Why session (Zustand) and profile (TanStack Query) are deliberately different stores:** the session is push-driven client state (Supabase tells us when it changes via `onAuthStateChange`); the profile is server data with its own cache/staleness/refetch semantics. Folding the profile into Zustand would mean hand-rolling cache invalidation TanStack Query already does correctly, and would violate the repeatedly-stated "don't duplicate server state in Zustand" requirement.

**Session persistence (`LargeSecureStore`):** Supabase's session blob (access + refresh token + user) routinely exceeds `expo-secure-store`'s ~2KB per-value limit. The adapter keeps the encrypted blob in `AsyncStorage` (no size limit) with the AES-256 key itself in `SecureStore` (well under the limit) -- this is the pattern Supabase's own Expo guide documents, not a custom scheme. Passwords are never stored client-side at any point; only the post-auth session token pair is persisted, encrypted at rest.

**Loading-state discipline:** `useAuth().isLoading` is true until _both_ the initial `getSession()` call has resolved _and_, if a session exists, the profile has loaded -- so role-based redirects never fire on a still-unknown role, and no protected screen is reachable before the auth decision completes (`app/index.tsx` renders a loading screen, never a flash of the wrong dashboard).

**Profile creation and role assignment happen in the database, not the client.** `handle_new_user()` (a trigger on `auth.users` insert) creates the `profiles` row automatically; it reads an optional `role` out of signup metadata but only ever honors `CUSTOMER` or `DEALER_OWNER` -- `ADMIN`/`SUPER_ADMIN` cannot be requested at signup no matter what the client sends, because the trigger's own logic rejects anything else back to `CUSTOMER`. A second trigger, `prevent_role_self_escalation()`, blocks any later `UPDATE` that changes `role` unless the actor already is an admin -- so even if a client-side bug tried to `UPDATE profiles SET role = 'ADMIN'` on the user's own row (which RLS otherwise permits for self-updates), the database rejects it. The initial `SUPER_ADMIN` account is provisioned by direct database access (a migration, the SQL editor, or a trusted server context) -- there is intentionally no "become super admin" path through the app at all. See `supabase/migrations/20260816090200_roles_and_profiles.sql`.

**Account status.** `profiles.status` (`ACTIVE | PENDING | SUSPENDED | DEACTIVATED`) is centrally enforced the same way: a user may self-deactivate (`ACTIVE → DEACTIVATED`), but every other transition -- including undoing a suspension -- requires an admin, enforced by `prevent_profile_status_abuse()`, the same trigger pattern as role escalation.

## 6. Role & authorization architecture

Five roles (`SUPER_ADMIN`, `ADMIN`, `DEALER_OWNER`, `DEALER_STAFF`, `CUSTOMER`), stored as a Postgres enum, with a companion `roles` lookup table holding localized display metadata (admin UIs can list roles without hardcoding labels). See §2 for the two-client mapping.

Authorization is enforced in layers, and **only the last layer is trusted**:

```
Frontend UI (hide what a role can't use)      -- UX only
      ↓
Navigation guards (Stack.Protected)            -- UX only
      ↓
Supabase RLS policies                          -- the real boundary
      ↓
Database constraints / triggers                -- the last line of defense
```

Every table has RLS enabled with an explicit policy set (see `docs/DATABASE.md` §6 for the full matrix); there is no table a client can read or write without an applicable policy. Ownership is never taken from a client-supplied ID: policies re-derive it from `auth.uid()` through actual foreign-key relationships. For example, "does this dealer own this showroom" is answered by a policy joining `showrooms → dealers` on `dealers.owner_id = auth.uid()`, not by trusting a `dealer_id` the client sent. The reusable predicates this relies on (`is_admin()`, `is_showroom_member()`, `manages_showroom()`, ...) live in `supabase/migrations/20260816090900_rls_helpers.sql` and are `SECURITY DEFINER` with a locked `search_path` -- see that file's header comment for why (avoiding RLS-checking-RLS recursion and search-path hijacking).

Dealer staff are **not** simply "a dealer" -- `showroom_staff` membership is checked per-showroom, and staff never inherit owner-only actions (branch/staff management, showroom deletion) purely by having the `DEALER_STAFF` role; `manages_showroom()` requires either dealer ownership or an `ACTIVE` `MANAGER`-level staff row.

## 7. Supabase integration strategy

- **Auth:** email/password now; the client-side surface (`auth.service.ts`) is provider-agnostic enough to add OAuth later without touching callers.
- **Database:** see `docs/DATABASE.md`. One schema, `public`, no per-tenant schemas (unnecessary complexity for this scale).
- **Storage:** four public-read buckets (`avatars`, `showroom-images`, `car-images`, `car-videos`), each with a `{owning_id}/{filename}` path convention and RLS-equivalent storage policies checking ownership through the _same_ helper predicates used for table RLS (`is_showroom_member()`, etc.) -- see `supabase/migrations/20260816091100_storage.sql`. Public-read was a deliberate choice: listing photos and avatars are meant to be seen by anyone browsing the marketplace, so a signed-URL scheme would add friction without adding real privacy.
- **Realtime:** deliberately not used yet. It's reserved for chat messages and notifications (both explicitly called out across the prompts as the right use cases), scoped per-conversation/per-user when built, not a blanket subscription. "Do not use realtime unnecessarily" was explicit and is honored by not adding a subscription with no consumer yet.
- **Edge Functions:** none exist yet because nothing in the current scope needs server-side-only logic that RLS can't express. The natural first candidates once building the relevant features are: payment-webhook verification (`payments` are RLS-locked to read-only for clients precisely because writing them needs a trusted server context), and privileged notification fan-out. Documented, not built ahead of need.
- **Service-role key:** never referenced anywhere in this repository. Only `EXPO_PUBLIC_SUPABASE_URL` and `EXPO_PUBLIC_SUPABASE_ANON_KEY` exist as environment variables (see `.env.example`'s header comment for why the anon key is safe to ship and the service key never is).

## 8. Database

Full reference: [`docs/DATABASE.md`](DATABASE.md). Summary: 27 tables across identity, dealer/showroom, vehicle catalog, customer activity, messaging, appointments, notifications/reports, billing, and audit logging, all normalized (no "everything in one JSON column"), all UUID-keyed, all RLS-protected, validated against a real Postgres 16 instance (§16) rather than merely written and hoped-correct.

## 9. Shared component strategy (design system)

19 primitives in `src/components/ui/` (Button, Input, TextArea, Select, Checkbox, Switch, Card, Badge, Avatar, Dialog, Modal, BottomSheet, Tabs, Separator, Skeleton, Spinner, EmptyState, Alert, Toast), all built on React Native core + NativeWind + `class-variance-authority` for variants -- **zero additional UI libraries**. Select and BottomSheet (native platforms have no `<select>`) are backed by the Modal primitive rather than a third-party sheet library; Toast is a Zustand-backed store + one root-mounted renderer rather than a notification library. This was a deliberate build-vs-install call: every one of these is small enough to own outright, and owning them means they share the same tokens, the same RTL behavior, and the same accessibility patterns by construction, not by convention across separate packages.

Composite, screen-shaped patterns live in `src/components/common/`: `Screen` (safe-area + background wrapper every route uses), `LoadingState`/`ErrorState`/`EmptyState`/`RetryButton`, and `QueryBoundary` -- a single component that takes any TanStack Query result and renders the correct one of loading/error/empty/success, so "every data-driven screen supports loading/success/empty/error/retry" is enforced by using the component, not re-implemented per screen.

Domain components that aren't generic enough for `ui/` (a `CarCard`, eventually `ShowroomCard`, spec/feature-list renderers) live in their own `src/components/<domain>/` folder, reusable across every screen that needs that card (home feed, search results, favorites, dealer inventory, admin moderation) -- one implementation, not five.

## 10. Theme strategy

CSS-variable-driven semantic tokens (`global.css` defines `--primary`, `--background`, `--foreground`, `--card`, `--muted`, `--border`, `--destructive`, `--success`, `--warning`, `--info`, ... as RGB triplets; `tailwind.config.js` maps them to `bg-primary`, `text-muted-foreground`, etc. via `rgb(var(--x) / <alpha-value>)`, which also makes opacity modifiers like `bg-primary/10` work correctly). This is the same mechanism shadcn/ui uses on web, adapted to NativeWind. A component writes `className="bg-card text-foreground"` once; it never writes `dark:` variants for color, because the _token_ changes value between light and dark, not the utility class.

**Red is a deliberately scoped accent**, not a coat of paint: it's the value of `--primary` and is used only where the spec calls for it (primary buttons, active nav/tab state, selected filters, links, favorite-active state). One color-related nuance worth recording: `--destructive` (delete/reject actions) is a _different_, cooler red (rose, `#BE123C`/`#F43F5E`) from `--primary`'s warmer red (`#DC2626`/`#EF4444`) -- both are legitimately "red," but a brand this red-forward needs its danger color visually distinguishable from its primary-action color, or a "Delete listing" button and a "Book appointment" button look identical. See the comment at the top of `global.css`.

Dark mode is `darkMode: 'class'` (manually controlled, not the OS-following `media` strategy) so the user can override the OS choice, matching the explicit "Support System / Light / Dark" requirement. The chosen preference persists in `themeStore` (Zustand + AsyncStorage) and is pushed into NativeWind's own runtime color scheme by `useThemeSync()` on every app start -- NativeWind doesn't persist a manual override across restarts on its own, so this store is the actual source of truth. A small number of native props can't consume CSS variables at all (an SVG icon's `color` prop, `ActivityIndicator`'s `color`, `Switch`'s `trackColor`) -- for exactly those, `src/constants/theme-colors.ts` is a hand-kept JS mirror of the same tokens, read through `useThemeColor()`. Everywhere else, className is the only styling mechanism.

Deferred, deliberately: custom typography (a real font family via `expo-font`). System fonts (San Francisco / Roboto) are used for now; adding a font is a self-contained follow-up that didn't need to gate the rest of the foundation.

## 11. Localization strategy

i18next + react-i18next, two full resource files (`src/i18n/en/common.ts`, `src/i18n/ar/common.ts`, ~145 keys each, kept in parity by `npm run i18n:check`, which fails the build if either file has a key the other doesn't). No user-facing string is hardcoded in a component; every one goes through `t('namespace.key')`. Resources are plain typed TS objects (not JSON), which gives `t()` autocomplete and compile-time key checking via `src/i18n/i18next.d.ts`'s module augmentation.

RTL is genuinely wired, not cosmetic:

- `syncRtlDirection()` (`src/i18n/rtl.ts`) calls `I18nManager.allowRTL`/`forceRTL` and reloads the app (`expo-updates`) when the selected language's direction doesn't match the current layout direction -- React Native cannot re-flow an already-mounted tree from LTR to RTL without a fresh JS load.
- `useLocaleSync()` runs this once at startup against the _persisted_ language choice, so a user who chose Arabic on a previous session gets correct RTL from cold start, not just after manually switching languages again.
- Most components need no RTL-specific code at all: React Native's Yoga layout engine mirrors `flexDirection: 'row'` and physical `margin/padding-left/right` automatically once `I18nManager.isRTL` is true. The convention for the cases that do need explicit control is to prefer logical Tailwind utilities (`ms-*`/`me-*`/`ps-*`/`pe-*`/`text-start`/`text-end`) over physical ones (`ml-*`/`mr-*`/`text-left`).

Architecture supports adding Kurdish Sorani (or any language) by adding one entry to `SUPPORTED_LANGUAGES`/`LANGUAGE_META` and one new resource file -- no other file changes, per the explicit "don't restructure to add a language later" requirement.

## 12. State management & data-fetching strategy

**Zustand is for client state that doesn't belong to the server:** the auth session snapshot, locale/theme preference, ephemeral search-filter selection, and the toast queue. **TanStack Query is for everything that comes from Supabase:** profile, cars, showrooms, and (as each feature is built) favorites, appointments, conversations, notifications. Nothing is duplicated between the two -- this was checked deliberately at each store (see §5 for why session/profile are split the way they are).

Query key conventions are centralized in `src/lib/query/keys.ts` (a factory, e.g. `queryKeys.cars.list(filters)`, `queryKeys.cars.detail(id)`) specifically so cache invalidation after a mutation can target "every cars list query, regardless of filters" reliably, rather than every hook inventing its own array shape.

## 13. Validation strategy

Zod schemas in `src/schemas/`, one file per form (`auth`, `profile`, `dealer`, `showroom`, `car`, `appointment`, `report`), each exporting both the schema and its inferred TS type, wired to forms via `@hookform/resolvers/zod`. This is the first line of validation; the database's own `CHECK` constraints and `NOT NULL`s are the second, independent of whether the client validated correctly (`price_amount >= 0`, `rating BETWEEN 1 AND 5`, enum-typed status columns, etc. -- see `docs/DATABASE.md` §5).

## 14. Error-handling strategy

`src/utils/errors.ts` defines one `AppError` shape (`code` + a safe, human `message` + the original error preserved only in `cause` for logging) and `toAppError()`, which normalizes anything thrown -- a Postgrest error, an Auth error, a Storage error, a bare network failure -- into it. Postgres error codes get specific, friendly messages where it's safe to be specific (`23505` unique violation → "That value is already in use"; `42501` → "You don't have permission to do that") and a generic message otherwise; the raw technical error is never shown to a user, only logged in `__DEV__`.

`QueryBoundary` (§9) is the single place loading/error/empty/success wiring is written; `ErrorBoundary` (a class component mounted once at the root) is the separate last-resort net for render-time crashes that never go through a query function at all -- these solve different problems and neither substitutes for the other.

## 15. Security summary

- RLS on every table, enforced at the database, not the client (§6).
- No privileged secret ever appears in client code, an env var shipped to the client, or committed to the repo -- see `.env.example`'s header.
- Session tokens are encrypted at rest on-device (§5); passwords are never stored client-side.
- Role and account-status changes are guarded by database triggers independent of RLS's row-level checks, specifically to close the "I can update my own row, so I can update my own role" gap RLS alone doesn't close (§5).
- The vehicle listing lifecycle (`DRAFT → PENDING_REVIEW → APPROVED/REJECTED → PUBLISHED → RESERVED → SOLD → ARCHIVED`) is enforced by a trigger validating the _transition itself_ against an explicit allow-list, on top of RLS validating _who_ may attempt it -- a dealer cannot self-approve a listing by any client-side manipulation, verified directly (§16 below).
- Every administrative action that changes state (dealer verification, showroom approval, listing approve/reject, report resolution, role/status changes) writes an immutable row to `audit_logs`, itself admin-read-only and insertable only through `SECURITY DEFINER` functions, never a direct client insert.

## 16. Verification performed

Everything in this repository was validated, not just written:

- **Every SQL migration** was applied, in order, to a real local Postgres 16 instance (with a minimal stand-in for Supabase's `auth`/`storage` schemas and roles) -- not just checked for syntax by eye.
- **A scripted positive/negative authorization test** simulated a customer, a dealer, and an admin as distinct authenticated Postgres sessions (via `SET ROLE authenticated; SET request.jwt.claim.sub = '<uuid>'`) and confirmed: a customer cannot self-promote to admin; a dealer cannot self-approve their own listing; a customer cannot see another showroom's `PENDING_REVIEW` listing; the same listing becomes visible the moment it's published; favoriting/messaging correctly update denormalized counters via trigger; a dealer can read a conversation with a customer but not that customer's unrelated favorites; an invalid status transition (`PUBLISHED → DRAFT`) is rejected; an anonymous (unauthenticated) session can read a published listing. This caught one real bug before it shipped: the role/status/verification "self-escalation guard" triggers, as first written, blocked _any_ context with no `auth.uid()` -- including the trusted direct-database context needed to ever bootstrap the first admin. Fixed by treating a `NULL auth.uid()` (only possible for direct database access, never for an authenticated end-user request) as trusted.
- **`npx tsc --noEmit`, ESLint, and Prettier all pass with zero errors** across the whole codebase.
- **A full production web export (`expo export --platform web`) was built and served**, and driven with a headless browser to confirm the app actually renders -- not just compiles. This caught a second real bug: the original per-route-group manual `<Redirect>` guards (§4) produced a genuine infinite navigation loop, reproduced and confirmed via a real Expo dev server (ruling out a test-harness artifact) before being fixed by switching to `Stack.Protected`. The corrected build was re-verified the same way and settles cleanly.
- Native platforms (iOS/Android, the actual target) were **not** verified on a live device/simulator in this environment -- there is no device or simulator available here. Everything checked above (schema, RLS, compilation, bundling, and the redirect-loop fix, which is pure JS routing logic, not web-specific) applies equally to native. What's specifically unverified on-device: real touch interactions, on-device dark-mode switching, and native-only APIs (SecureStore, haptics) behaving as expected outside a browser shim.
- **The two migrations added for the Electron app** (`profiles.status_reason`, the denormalized `profiles.email` + its `handle_new_user()`/`sync_profile_email()` triggers) were re-validated the same way as the original schema: applied to a fresh Postgres instance alongside every prior migration (27 tables, RLS still enabled on all of them), then exercised directly -- an admin session suspending another profile with a reason correctly stamps `status_reason` and writes it into the `audit_logs` metadata; inserting an `auth.users` row populates `profiles.email` via the signup trigger, and updating `auth.users.email` afterward correctly propagates through the sync trigger.
- **The dealer/showroom notification migration** (`20260816091500_dealer_showroom_notifications.sql`, adding `notify_on_dealer_verification_change()` and `notify_on_showroom_status_change()`) was validated the same way: applied on top of every prior migration on a fresh Postgres instance, then exercised directly -- an admin session approving a dealer's verification correctly wrote both an `audit_logs` row and a `notifications` row (type `VERIFICATION`) addressed to the dealer's `owner_id`; approving a showroom correctly wrote both an `audit_logs` row and a `notifications` row (type `SYSTEM`) addressed to the owner resolved via the showroom's `dealer_id`, mirroring the pre-existing `notify_on_car_status_change()` pattern.
- **The vehicle-suspension migration** (`20260816091600_car_suspension.sql`, adding the `SUSPENDED` value to `listing_status` and extending `validate_car_status_transition()`/`notify_on_car_status_change()`) was validated with a 13-assertion scripted smoke test on a fresh Postgres instance with every prior migration applied: a dealer attempting to suspend or restore their own listing directly is rejected by the trigger (the same admin-only carve-out `PENDING_REVIEW → APPROVED`/`REJECTED` already has); an admin suspending a `PUBLISHED` listing with a reason succeeds, writes an `audit_logs` row (`car.status_changed`, `from: PUBLISHED, to: SUSPENDED`) and a `notifications` row (`LISTING_STATUS`, "Listing suspended"); the suspended listing correctly drops out of `cars_select`'s public-visibility allow-list for both an authenticated customer and an anonymous session (0 rows) while remaining visible to its own showroom member and to admin (1 row each) -- with no RLS policy change required, since the allow-list already excludes any status it doesn't explicitly name; restoring back to `PUBLISHED` succeeds, clears `rejection_reason`, and produces distinct audit/notification rows ("Listing restored", not conflated with an ordinary post-approval publish); and admin can also archive a listing directly, exercising a transition edge that already existed before this migration.
- **The reports-moderation migration** (`20260816091700_reports_moderation.sql`, renaming/extending the three original `report_*` enums, adding `report_priority`/`priority`/`assigned_to`/`updated_at`, the `report_notes` table, the duplicate-prevention index, and six new/widened trigger functions) was validated with a 17-assertion scripted smoke test on a fresh Postgres instance with every prior migration applied: a non-admin reporter attempting to change a report's status is blocked by RLS; an admin attempting an out-of-order transition (`OPEN → RESOLVED`, skipping the pipeline) is blocked by the trigger even though they're otherwise authorized; resolving/rejecting/escalating without a `resolution_notes` value is blocked; escalating forces `priority` to `CRITICAL` regardless of what's sent and produces both a `report.status_changed` and a `report.priority_changed` audit row; assigning a report writes an audit row and notifies the assignee; an internal note is invisible to the reporter (RLS, 0 rows) but visible to admins (1 row); a second identical report from the same reporter on the same target+reason is rejected by the partial unique index while the first is still open, but succeeds once the first resolves; and the full `OPEN → UNDER_REVIEW → INVESTIGATING → ESCALATED → RESOLVED → REOPENED → UNDER_REVIEW` path all transitions cleanly with the reporter correctly notified at each reporter-facing step (never with `resolution_notes` or the acting admin's identity).
- **The appointment-oversight migration** (`20260816091800_appointment_oversight.sql`, adding `RESCHEDULED`/`NO_SHOW` to `appointment_status`, `CONSULTATION` to `appointment_type`, the `original_scheduled_for`/`cancelled_by`/`customer_cancel_reason`/`dealer_cancel_reason`/`admin_cancel_reason` columns, and the four new/widened trigger functions) was validated with a 23-assertion scripted smoke test on a fresh Postgres instance with every prior migration applied: an unrelated customer can neither see nor update another customer's appointment (RLS unchanged by the migration); `original_scheduled_for` is stamped on insert and proven immutable across a later reschedule; rescheduling without actually changing `scheduled_for` is rejected; a no-show is rejected for a future-dated `CONFIRMED` appointment even for an admin caller (the one absolute, non-bypassable rule) but accepted once the same appointment's time is in the past; cancelling without any of the three reason columns set is rejected; a customer attempting to set `admin_cancel_reason` or `dealer_cancel_reason` on their own cancellation is rejected, and a dealer attempting to set `customer_cancel_reason` is rejected, while an admin setting `admin_cancel_reason` succeeds; a single reschedule update produces both an `appointment.status_changed` and an `appointment.rescheduled` audit row; the customer is notified on `CONFIRMED`/`CANCELLED`/`NO_SHOW`; and the showroom owner is notified of a customer-initiated cancellation/reschedule but _not_ double-notified of their own.
- **`admin/`'s `tsc -b --noEmit`, ESLint, and Prettier all pass with zero errors**, and `npm run build` (renderer + Electron main + preload, all through Vite) succeeds -- re-verified after the Dealer/Showroom Management (Prompt 18), Vehicle Moderation (Prompt 19), Reports & Moderation (Prompt 20), and Appointment Management (Prompt 21) modules were each added. Beyond compiling, **the packaged build was actually launched** -- `electron --no-sandbox .` under a headless Xvfb display, driven over the Chrome DevTools Protocol (the same mechanism Playwright uses) to confirm zero console/page errors and capture a real screenshot of the rendered login screen (design tokens, i18n strings, and the security-conscious IPC bridge all functioning correctly end to end), not just a successful `vite build`. The authenticated app area (Dashboard, Users list/detail, Dealers list/detail, Vehicles list/detail, Reports list/detail, Appointments list/calendar/detail, Arabic/RTL toggle, every module's mutations against real data) could not be exercised the same way -- doing so needs a live Supabase project with real seeded accounts, which this environment doesn't have, the same limitation noted for the mobile app's Supabase-backed screens.
- **The mobile app's new `createReport()` service** (`src/services/reports.service.ts`) was typechecked and linted alongside `src/types/database.types.ts`/`src/constants/statuses.ts`'s widened report enums; it has no UI caller yet (§17), so it could not be exercised beyond that -- the same limitation noted throughout for code that's real and typed but not yet wired to a screen.

## 17. What's requested but not yet built

Recorded honestly rather than silently dropped. All of these are additive to the current foundation -- none require schema or architecture changes to start.

- **Electron Super Admin: Dealer verification documents** -- the built Dealer/Showroom Management module (§2) covers verification _status_ workflows (approve/reject/suspend/reactivate with reason and audit history), but reviewing uploaded verification _documents_ (business license, tax certificate, etc.) is not built, because no such documents exist anywhere in the schema or storage yet. That would need a new private (non-public-read) storage bucket -- none of the current four buckets are suitable, since all are deliberately public-read (§10 of `docs/DATABASE.md`) -- plus a `dealer_documents`-shaped table and its own RLS.
- **Electron Super Admin: Vehicle image moderation flags** -- the built Vehicle Moderation module (§2) covers status workflows and a full gallery view, but there's no structured taxonomy for _why_ a specific image failed review (missing/low-quality/duplicate/wrong-vehicle/inappropriate); an admin rejects or suspends a listing with a free-text reason (the same `rejection_reason` field REJECTED already uses), which covers the real requirement without a new `image_flags`-shaped table this phase didn't need.
- **Electron Super Admin: Report evidence/attachments** -- Prompt 20 §37-38 frames this as explicitly optional ("prepare... if implemented"); no attachment upload, private storage bucket, or signed-URL viewing path exists. Same reasoning as dealer verification documents above: it would need a new private (non-public-read) bucket, since all four existing buckets are deliberately public-read.
- **Electron Super Admin: Admin-facing report alert fan-out** -- the built Reports & Moderation module (§2) notifies the _assigned_ admin when a report is assigned to them (one clear recipient), but does not fan a notification out to every admin when a Critical/High-priority report is first created. That needs an "iterate every `ADMIN`/`SUPER_ADMIN` profile" pattern this schema doesn't use anywhere else; the Dashboard's Reports section (open/high-priority/critical/unassigned counts, each linking to the matching filtered queue) already surfaces the same information passively, without a push-notification storm on every new report.
- **Customer/Dealer: report submission screens** -- the "Report" action from a vehicle/dealer/showroom/message screen (Prompt 20 §6-10), its reason/description form, and the post-submission confirmation. The database side is real, complete, and validated the same way as everything else in this repository (§16): the `reports`/`report_notes` schema, RLS, the report lifecycle trigger, and the duplicate-prevention index all exist, and `src/services/reports.service.ts`'s `createReport()` -- paired with the pre-existing `src/schemas/report.schema.ts` Zod validation -- is real, typed, and ready to call. What's missing is the screens themselves: for Message and Showroom reports specifically, a "Report" button depends on the customer-facing chat and showroom-detail screens it would live on, which are themselves still placeholders (see Realtime chat UI and dealer inventory management below) -- building a report entry point ahead of the screen it reports _from_ isn't a real feature yet.
- **Full customer discovery UI** -- search input with debouncing/suggestions, the filter bottom sheet (brand/model/price/year/mileage/condition/body/fuel/transmission/color/location/showroom), sort options, pagination/infinite scroll. The service layer (`cars.service.ts`) already supports filtered, sorted, paginated queries against real indexes (`docs/DATABASE.md` §7); only the UI is missing.
- **Favorites & comparison UI** -- the `favorites`, `comparisons`, `comparison_items` tables and their RLS exist and were exercised in testing (§16); the screens are placeholders. A listing moving to `SUSPENDED`/`SOLD`/`ARCHIVED` never deletes a `favorites` or `comparison_items` row referencing it (no cascade or trigger touches either table on a `cars.status` change) -- that data-layer guarantee already holds, but _displaying_ the resulting status inside a Favorites/Comparison screen depends on those screens existing.
- **Realtime chat UI** -- `conversations`/`messages` (with `message_type`, edit/delete-for-sender, read receipts) exist and are RLS-protected; the Realtime subscription and chat screen are not built. A listing's `conversations` row survives every status change the same way (`car_id` is a **set null** foreign key, and a published car is never hard-deleted -- only `DRAFT` rows can be, per `cars_delete` RLS, §6 of `docs/DATABASE.md`).
- **Appointment booking UI** -- `appointments` exists with RLS and, as of Prompt 21, a full server-side state-machine trigger (`docs/DATABASE.md` §5); branch/time-slot selection, availability calculation, and the customer/dealer-facing confirm/reject/reschedule flow are still not built. The Electron Super Admin's Appointment Management module (§2) oversees whatever appointments exist in the table today, exactly the same relationship Reports & Moderation has to the still-unbuilt report submission screens above -- it doesn't require booking UI to exist first, but there is no live customer-generated appointment data flowing through it yet in a real deployment, only what's created directly against the schema. Preventing a _new_ booking against a listing that's no longer available is booking-time validation that belongs in this not-yet-built flow, not in Vehicle Moderation; existing appointment rows are unaffected by a listing's status changing, for the same no-cascade reason as favorites/conversations above.
- **Dealer inventory management** -- listing creation/edit forms, image upload with reordering/primary-image selection, showroom/branch/staff management screens. The storage buckets, RLS, and lifecycle trigger are ready; the multi-step forms are not built.
- **Notifications UI** -- the `notifications` table, server-side (trigger-driven) creation, and RLS are built and exercised in testing; the notification center screen and push-token architecture are not built.
- **Platform analytics, subscriptions/payments UI** -- the underlying tables (`subscription_plans`, `subscriptions`, `payments`) exist; no UI, no payment gateway integration (explicitly out of scope until a gateway is chosen).

## 18. College-project notes

Every requirement in the "college project requirements" section of the brief -- requirements analysis, database design, auth, authorization, CRUD groundwork, search-readiness, file storage, realtime-readiness, notifications-readiness, validation, security, responsive/RTL UI, localization, error handling, and a maintainable architecture -- is represented in this foundation either as working code or as a documented, schema-ready plan. The one deliberate omission relative to "enterprise" scope is a formal automated test suite (unit/integration tests with a runner like Jest); the SQL-level authorization tests in §16 exist and were genuinely run, but as a one-off validation script rather than a committed, repeatable test suite -- adding one (`jest-expo` is already compatible with this Expo SDK) is a natural next step once feature screens exist to test.
