# Carz Iraq

A car marketplace for the Iraqi market, connecting customers with verified dealers and showrooms -- a mobile app (Customer + Dealer) and a desktop Super Admin console, sharing one Supabase backend. Built as a final college project to demonstrate production-quality software engineering: role-based auth, a normalized PostgreSQL schema with Row Level Security as the real authorization boundary, offline-friendly client architecture, localization (English/Arabic, LTR/RTL), and a shadcn-inspired design system.

> **Project status: foundation.** This repository contains the architecture, database schema, design system, navigation skeleton, and a set of fully-wired vertical feature slices per app (the mobile customer home feed and the full Customer Car Request & Dealer Response System -- matching, dealer responses, and a real chat thread; the desktop's user-management, dealer/showroom-management, vehicle-moderation, reports-moderation, appointment-management, notification-center/activity/audit, and analytics-&-reporting modules) -- not the complete marketplace. See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for what's built versus what's planned, and why.

This is two independent apps in one repository:

| App                                      | Path                       | Stack                   |
| ---------------------------------------- | -------------------------- | ----------------------- |
| Mobile (Customer + Dealer, mobile Admin) | repo root (`app/`, `src/`) | React Native + Expo     |
| Super Admin desktop                      | [`admin/`](admin/)         | Electron + React + Vite |

They share the Supabase backend (`supabase/migrations/`) and a copy of the generated database types, but are built, linted, and run completely independently -- see [`admin/README.md`](admin/README.md) for the desktop app specifically. The rest of this file covers the mobile app.

## Technology stack

| Layer              | Choice                                                                            |
| ------------------ | --------------------------------------------------------------------------------- |
| App framework      | React Native + Expo (SDK 57), Expo Router (file-based navigation)                 |
| Language           | TypeScript, strict mode                                                           |
| Styling            | NativeWind (Tailwind for React Native), shadcn/ui-inspired component architecture |
| Forms & validation | React Hook Form + Zod                                                             |
| Server state       | TanStack Query                                                                    |
| Client state       | Zustand                                                                           |
| Backend            | Supabase (PostgreSQL, Auth, Storage, Realtime, RLS)                               |
| Localization       | i18next / react-i18next (English, Arabic; RTL/LTR)                                |

## Prerequisites

- Node.js 20+ and npm
- A Supabase project ([supabase.com](https://supabase.com)) -- free tier is enough for development
- The [Supabase CLI](https://supabase.com/docs/guides/cli) if you want to run migrations locally
- Expo Go (for quick device testing) or Xcode/Android Studio for a dev build

## Getting started

```bash
npm install
cp .env.example .env      # then fill in your Supabase project URL + anon key
npm run start              # opens the Expo dev tools; press i/a/w for iOS/Android/web
```

### Environment variables

Only `EXPO_PUBLIC_*` variables are used -- these are safe to bundle into the client (see `.env.example` for the full explanation of why the anon key is safe to ship, and what must never be added here).

```
EXPO_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
EXPO_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
```

### Setting up the Supabase backend

1. Create a project at [supabase.com](https://supabase.com).
2. Apply the schema: `supabase link --project-ref <ref>` then `supabase db push` (or paste the files under `supabase/migrations/` into the SQL editor, in filename order).
3. Optionally load `supabase/seed.sql` for a starter brand/model catalog (real car brands -- not sample listings/users; see the file header).
4. Copy the project's URL and anon key (Project Settings -> API) into `.env`.
5. Once linked, keep `src/types/database.types.ts` in sync with the real schema: `npm run db:types`.

## Development commands

| Command                                           | Purpose                                                                   |
| ------------------------------------------------- | ------------------------------------------------------------------------- |
| `npm run start`                                   | Start the Expo dev server                                                 |
| `npm run ios` / `npm run android` / `npm run web` | Start targeting a specific platform                                       |
| `npm run typecheck`                               | `tsc --noEmit`                                                            |
| `npm run lint`                                    | ESLint                                                                    |
| `npm run format` / `format:check`                 | Prettier write / check                                                    |
| `npm run i18n:check`                              | Verify `en`/`ar` translation resources have identical key sets            |
| `npm run db:types`                                | Regenerate `src/types/database.types.ts` from the linked Supabase project |

## Project structure

```
app/                  Expo Router routes (file-based navigation)
├── (auth)/            Login, register, password reset, email verification
├── (customer)/         Customer tabs + car/showroom detail, compare, requests/ (Car Request
│                        wizard, list, detail), conversations/[id], appointments, settings
├── (dealer)/           Dealer tabs + inventory, showroom, car-requests/ (Request Center,
│                        detail + respond), conversations/[id], analytics, settings
└── (admin)/            Lightweight mobile moderation surface

src/
├── components/        ui/ (shadcn-inspired primitives), common/ (Screen, states), cars/, messages/
├── features/           React Query hooks per domain (auth/, cars/, carRequests/, catalog/,
│                        dealerContext/, messages/)
├── services/            *.service.ts -- the only files that call supabase.from(...) directly
├── lib/                 supabase/, query/, storage/ -- framework wiring
├── stores/              Zustand: auth, locale, theme, filters, toast
├── schemas/             Zod validation schemas (one per form)
├── types/                database.types.ts + one domain-typed file per entity group
├── constants/            roles, statuses, currency, languages, design tokens
├── hooks/                useAuth-adjacent and theme/locale sync hooks
├── i18n/                 en/ar resources, RTL sync
├── config/               env.ts (validated environment access)
└── utils/                 cn, currency formatting, error normalization

supabase/
└── migrations/          Ordered, numbered SQL migrations (schema, RLS, storage, audit log)

docs/
├── ARCHITECTURE.md      Full architecture record -- read this first
└── DATABASE.md           Entity/relationship reference, lifecycle diagrams, RLS matrix

admin/                  Super Admin desktop app -- separate package, see admin/README.md
├── electron/             main.ts, preload.ts (secure IPC bridge)
└── src/                  Same shape as the mobile src/ (components, features, services, ...)
```

See [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) for the reasoning behind each of these choices, and [`docs/DATABASE.md`](docs/DATABASE.md) for the full schema reference.

## Contributing / continuing development

1. Read `docs/ARCHITECTURE.md` end to end before adding a feature -- it defines where business logic belongs (services vs. features vs. components) and the security model (RLS is the real boundary; client checks are UX only).
2. New tables go through a new numbered migration in `supabase/migrations/`, validated against a real Postgres instance before committing (see the "Migration strategy" section of the architecture doc for how this project's migrations were tested without a live Supabase project).
3. Follow the existing patterns: a new entity gets a service file (`services/x.service.ts`), a query hook (`features/x/useX.ts`), and domain types re-exported from `types/x.ts`.
4. Every user-facing string goes through `i18next` (`t('namespace.key')`) with matching `en`/`ar` entries -- `npm run i18n:check` enforces this.
5. Run `npm run typecheck && npm run lint && npm run format:check` before committing.
