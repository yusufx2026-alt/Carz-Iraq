# Carz Iraq -- Super Admin (desktop)

The Super Admin console for Carz Iraq: an Electron + React + TypeScript desktop app for platform-wide administration, sharing the same Supabase backend as the mobile app (`../`) but built and run as a completely separate package.

> **Status: foundation + User Management + Dealer/Showroom Management + Vehicle Moderation + Reports & Moderation + Appointment Management + Notification Center/Activity/Audit + Analytics & Reporting + Platform Settings & Configuration.** The secure Electron shell, auth, layout, and design system are built and verified. Eight features are fully wired: platform-wide user management (search/filter/sort/paginate, per-role detail, suspend/reactivate); dealer/showroom management (verification statistics, search/filter/sort/paginate, a dealer detail view with showrooms/branches/staff/vehicle and appointment counts/activity, and approve/reject/suspend/reactivate for both dealers and showrooms); vehicle moderation (listing statistics across all nine `listing_status` values, search/filter/sort/paginate, a listing detail view with specs/gallery/dealer-showroom-branch links/review history, and approve/reject/suspend/restore/archive); reports & moderation (statistics, search/filter/sort against a priority-then-oldest triage queue, a report detail view with a polymorphic reported-entity preview, assignment, a seven-state status workflow, and admin-only internal notes); appointment management (statistics including a live scheduling-conflict count, search/filter/sort, a list view and a month-calendar view, an appointment detail view with a scheduling-conflict warning, and confirm/decline/complete/reschedule/cancel/mark-no-show actions backed by a real server-side state machine); a notification center, activity feed, and audit page (a Realtime-driven header badge and shared unread-count query, tabbed/filterable/searchable notifications with mark-read/mark-all-read and deep links, Super-Admin-only EN/AR system announcements with audience targeting, and a platform-wide activity feed alongside a curated, immutable security-audit page -- both reading the same underlying history table, not a second one); analytics & reporting (a page-wide Today/Yesterday/Last 7/30/90 Days/This Year/Custom Range date picker driving a clickable KPI row, a Requires Attention panel, a Marketplace Health rollup, and eight per-domain sections -- Users, Dealers, Showrooms, Vehicles, Appointments, Car Requests, Reports, Admin Activity -- each backed by its own `SECURITY DEFINER` database function doing every aggregation server-side, rendered through six hand-rolled SVG/CSS chart primitives rather than a new charting dependency, with every rate shown as "not enough data" instead of a fabricated percentage whenever there isn't enough to compute one); and platform settings & configuration (67 typed settings across 10 categories at real `/settings/:category` routes, grouped per-category saves applied atomically with optimistic-concurrency conflict detection, Reset to Default, a Realtime-driven cross-session-consistent cache, and a Change History link into the existing Audit page -- 12 of those settings are genuine server-side enforcement points a direct API call cannot bypass, and every other setting's own description honestly states that it isn't wired into a check yet, so the UI never claims more than the database actually does). Every Admin phase explicitly scoped by the brief's numbered prompts is now built; smaller residual gaps (e.g. dealer verification document review, report evidence attachments, the customer/dealer-facing report and appointment-booking submission screens, a scheduled job to auto-fire a "Schedule"-mode system announcement, CSV/PDF/Excel export from the Analytics page, and a settings-export button) are recorded in [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) §17. The mobile app's Car Request & Dealer Response System (also this round, mobile-only per its own brief) needs no Admin-side code to show up here: its `car_request.*`/`car_request_response.*` activity flows into the Activity feed above automatically, under a new `CAR_REQUEST` category -- a dedicated Admin management page for it was explicitly out of scope this phase. See that document's §2 for the full picture, including why this app is gated to the `SUPER_ADMIN` role specifically.

## Technology stack

| Layer              | Choice                                                                                 |
| ------------------ | -------------------------------------------------------------------------------------- |
| Shell              | Electron (secure: `contextIsolation: true`, `nodeIntegration: false`, `sandbox: true`) |
| Renderer           | React 19 + TypeScript, Vite (`vite-plugin-electron`)                                   |
| Styling            | Plain Tailwind CSS v3, same design tokens as the mobile app's `global.css`             |
| Forms & validation | React Hook Form + Zod                                                                  |
| Server state       | TanStack Query                                                                         |
| Client state       | Zustand                                                                                |
| Routing            | React Router (`HashRouter` -- safe under Electron's `file://` production load)         |
| Backend            | The same Supabase project as the mobile app (PostgreSQL, Auth, RLS)                    |
| Localization       | i18next / react-i18next (English, Arabic; RTL/LTR)                                     |

## Prerequisites

- Node.js 20+ and npm
- The same Supabase project the mobile app uses (Project Settings -> API for the URL + anon key)

## Getting started

```bash
cd admin
npm install
cp .env.example .env      # then fill in the same Supabase project URL + anon key as the mobile app
npm run dev                # starts the Vite dev server + Electron together
```

Sign-in requires an existing `profiles` row with `role = 'SUPER_ADMIN'` -- there is no self-registration for this app (see `../docs/ARCHITECTURE.md`'s "Super Admin Creation" note). Provision the first Super Admin directly against the database (e.g. `update public.profiles set role = 'SUPER_ADMIN' where id = '<your-auth-user-id>';` from a trusted context, which `prevent_role_self_escalation()` allows since it isn't an end-user request).

### Environment variables

Only `VITE_*` variables are used -- Vite's equivalent of the mobile app's `EXPO_PUBLIC_*` convention (see `.env.example`'s header for why the anon key is safe to ship and the service_role key never is).

```
VITE_SUPABASE_URL=https://your-project-ref.supabase.co
VITE_SUPABASE_ANON_KEY=your-anon-key
```

## Development commands

| Command                           | Purpose                                                                                         |
| --------------------------------- | ----------------------------------------------------------------------------------------------- |
| `npm run dev`                     | Start Vite + Electron for local development                                                     |
| `npm run build`                   | `tsc -b` then `vite build` -- produces `dist/` (renderer) and `dist-electron/` (main + preload) |
| `npm run preview`                 | Preview the built renderer in a browser (not Electron)                                          |
| `npm run typecheck`               | `tsc -b --noEmit`                                                                               |
| `npm run lint`                    | ESLint                                                                                          |
| `npm run format` / `format:check` | Prettier write / check                                                                          |
| `npm run i18n:check`              | Verify `en`/`ar` translation resources have identical key sets                                  |

## Project structure

```
electron/
├── main.ts             Main process: window, safeStorage-backed session IPC handlers
└── preload.ts           contextBridge -- exposes window.carzIraqAdmin, nothing else

src/
├── components/
│   ├── ui/               Design-system primitives (Button, DataTable, ConfirmDialog, ...)
│   ├── layout/            Sidebar, Header, AppLayout
│   ├── common/            QueryBoundary
│   ├── users/             Role/status badges, avatar -- domain components for the Users feature
│   ├── dealers/           Verification/showroom-status badges -- domain components for the Dealers feature
│   ├── vehicles/          Listing-status badge -- domain component for the Vehicles feature
│   ├── reports/           Status/priority badges -- domain components for the Reports feature
│   ├── appointments/      Status/type badges + month calendar -- domain components for the Appointments feature
│   ├── activity/          Category icon -- shared by the Dashboard widget and the Activity page
│   ├── analytics/         DateRangePicker, StatCard/TrendIndicator, BarChart/LineChart/DonutChart/
│   │                      RankingTable, ChartEmptyState -- reusable across every Analytics section
│   └── settings/          SettingField dispatcher + SettingToggle/NumberInput/TextInput/Select/
│                          LanguagesPicker/JsonListInput, SettingsCategoryForm, UnsavedChangesBar
├── features/
│   ├── auth/               useAuth, useLogin, useLogout, useInitializeAuth, useProfile
│   ├── dashboard/          useDashboardStats
│   ├── analytics/           useKpiSummary, useUserAnalytics, useDealerAnalytics,
│   │                        useShowroomAnalytics, useVehicleAnalytics, useAppointmentAnalytics,
│   │                        useCarRequestAnalytics, useReportAnalytics, useActivityAnalytics,
│   │                        useAnalyticsRealtime, useRefreshAnalytics
│   ├── users/               useUsers, useUser, useUserStatistics, useUserActivity,
│   │                        useUserRelations, useSuspendUser, useReactivateUser
│   ├── dealers/             useDealers, useDealerStatistics, useDealer, useDealerShowrooms,
│   │                        useShowroomBranches, useShowroomStaff, useDealerVehicleCounts,
│   │                        useDealerAppointmentCounts, useDealerActivity,
│   │                        useDealerVerificationMutations, useShowroomStatusMutations,
│   │                        useSetBranchActive
│   ├── vehicles/            useVehicles, useVehicleStatistics, useVehicle, useVehicleActivity,
│   │                        useVehicleModerationMutations, useActiveBrands
│   ├── reports/             useReports, useReportStatistics, useReport, useReportedEntityPreview,
│   │                        useReportNotes, useReportActivity, useAssignableAdmins,
│   │                        useReportMutations
│   ├── appointments/        useAppointments, useAppointmentStatistics, useAppointment,
│   │                        useAppointmentActivity, useAppointmentConflicts,
│   │                        useAppointmentCalendar, useAppointmentMutations
│   ├── notifications/       useAdminNotifications, useNotificationStatistics, useUnreadCount,
│   │                        useNotificationMutations, useSystemNotifications,
│   │                        useCreateSystemNotification, useNotificationRealtime
│   ├── activity/            useActivity, useRecentActivity
│   ├── audit/               useAuditLogs, useAuditableAdmins
│   └── settings/            usePlatformSettings, useUpdateSettings, useResetSettings,
│                            useSettingsRealtime
├── services/               *.service.ts -- the only files that call supabase.from(...) directly
├── lib/                    supabase.ts, secureStorageAdapter.ts, queryClient.ts, queryKeys.ts
├── stores/                 Zustand: auth session, toast queue
├── schemas/                Zod validation schemas
├── types/                   database.types.ts (copy of the mobile app's), profile.ts, dealer.ts, vehicle.ts, appointment.ts, analytics.ts, settings.ts, electron.d.ts
├── constants/               roles, languages, currency, vehicleEnums, reportReasons, activityActions,
│                            settingsRegistry
├── hooks/                   useDebouncedValue, useLocaleSync
├── i18n/                    en.ts / ar.ts resources, RTL sync
├── pages/                   Login, Dashboard, Analytics, Users, UserDetails, Dealers, DealerDetails,
│                            Vehicles, VehicleDetails, Reports, ReportDetails, Appointments,
│                            AppointmentDetails, Notifications, CreateSystemNotification,
│                            Activity, Audit, Settings, AccessDenied
├── App.tsx                  RootGate -- the single auth/role navigation decision point
└── main.tsx                 Renderer entry point
```

See [`../docs/ARCHITECTURE.md`](../docs/ARCHITECTURE.md) §2 for the full security model (process architecture, IPC bridge, session storage) and what's built vs. not, and [`../docs/DATABASE.md`](../docs/DATABASE.md) for the schema this app reads and writes -- it's the same database the mobile app uses, no separate admin schema.

## Contributing / continuing development

1. Read `../docs/ARCHITECTURE.md` §2 before adding a feature here -- it explains the process-isolation model and why the IPC bridge (`electron/preload.ts`) must stay narrow.
2. A new Admin feature follows the same layering as the mobile app: a service file (`services/x.service.ts`, the only place allowed to call `supabase` directly), TanStack Query hooks (`features/x/useX.ts`), and a page (`pages/XPage.tsx`) that composes them.
3. Every user-facing string goes through `i18next` (`t('namespace.key')`) with matching `en`/`ar` entries -- `npm run i18n:check` enforces this the same way the mobile app's does.
4. RLS is still the real authorization boundary here, exactly as in the mobile app -- this app never uses a service-role key, and a "privileged" action (suspend, approve, reject) is only ever an admin exercising a policy branch that's already in the database, not a client-side bypass.
5. Run `npm run typecheck && npm run lint && npm run format:check` before committing.
