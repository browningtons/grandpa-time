# GrandpaTime MVP v0.1

React + TypeScript + Vite MVP for activity deck generation and feedback loops for grandparents.

## Architecture Overview

- Frontend: React + TypeScript + Vite + Tailwind
- Server state: TanStack Query
- Forms/validation: React Hook Form + Zod
- Auth + DB: Supabase Auth + Postgres + RLS
- Activity sourcing abstraction:
  - `ActivityProvider` interface in `src/lib/activityProviders.ts`
  - `EdgeResearchBotProvider` (Supabase Edge Function)
  - `LocalSeedActivityProvider` fallback for local runs
- Personalization:
  - Deterministic scoring function in `src/lib/scoring.ts`
  - Uses interests, budget, accessibility, time fit, proximity, novelty, and review feedback signals

## Project Structure

- `src/pages`:
  - `LandingPage.tsx`
  - `AuthPage.tsx`
  - `OnboardingPage.tsx`
  - `DashboardPage.tsx`
  - `ActivityDetailPage.tsx`
  - `ReviewPage.tsx`
  - `SettingsPage.tsx`
- `src/lib`:
  - `api.ts` (Supabase CRUD + deck generation flow)
  - `scoring.ts` (ranking algorithm)
  - `activityProviders.ts` (provider interface + implementations)
  - `seedActivities.ts` (seeded activity objects)
  - `types.ts`, `constants.ts`, `supabase.ts`
- `supabase/migrations/001_init.sql`:
  - Tables, constraints, indexes, triggers, and RLS policies
- `supabase/functions/research-bot`:
  - Edge Function research bot stub with provider-like interface
- `supabase/seed/activities.ogden-orem-slc.json`:
  - Seed data JSON sample (Ogden/Orem/SLC + midpoint mix)

## Local Setup

1. Install dependencies:

```bash
npm install --cache .npm-cache
```

2. Create env file:

```bash
cp .env.example .env
```

3. Add Supabase project values in `.env`:

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY`

4. Run app:

```bash
npm run dev
```

5. Production build check:

```bash
npm run build
```

## Supabase Setup

1. Run SQL in Supabase SQL editor:

- `supabase/migrations/001_init.sql`

2. Seed activities (choose one):

- Run `supabase/seed/activities.sql` in SQL editor (recommended).
- Or use `supabase/seed/activities.ogden-orem-slc.json` and insert via import tool.
- Auto-insert of activities from client may be blocked by RLS (service-role write); use SQL seeding for reliable setup.

3. Deploy research bot edge function:

```bash
supabase functions deploy research-bot
```

4. (Optional local-only) force local fallback provider:

- Set `VITE_USE_LOCAL_RESEARCH_STUB=true`

## RLS Summary

- `profiles`: user can read/write only own row (`auth.uid() = id`)
- `decks`, `reviews`, `nudges`: user can read/write only own rows (`user_id = auth.uid()`)
- `deck_items`: access only when parent deck belongs to auth user
- `activities`: read-all, service-role write only
