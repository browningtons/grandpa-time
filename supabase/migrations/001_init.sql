-- GrandpaTime MVP v0.1 schema
create extension if not exists pgcrypto;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = timezone('utc'::text, now());
  return new;
end;
$$;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text,
  role text not null default 'grandparent' check (role in ('grandparent')),
  home_city text not null default '',
  home_state text not null default '',
  home_zip text,
  child_city text not null default '',
  child_state text not null default '',
  child_zip text,
  preferences_json jsonb not null default '{}'::jsonb,
  onboarding_complete boolean not null default false,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  summary text not null,
  location_city text not null,
  location_state text not null,
  venue_name text,
  category text not null,
  time_commitment text not null check (time_commitment in ('easy', 'medium', 'hard')),
  est_duration_minutes integer,
  est_drive_minutes integer,
  cost_level text not null check (cost_level in ('free', '$', '$$', '$$$')),
  accessibility_tags text[],
  source_type text not null check (source_type in ('seed', 'research_bot', 'manual')),
  source_url text,
  raw_payload jsonb,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  generated_at timestamptz not null default timezone('utc'::text, now()),
  generation_params jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.deck_items (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  rank integer not null,
  status text not null default 'saved' check (status in ('saved', 'planned', 'done', 'skipped')),
  scheduled_for date,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  deck_item_id uuid references public.deck_items(id) on delete set null,
  did_happen boolean not null,
  grandparent_rating integer not null check (grandparent_rating between 1 and 5),
  kid_rating integer check (kid_rating between 1 and 5),
  effort_rating text not null check (effort_rating in ('easy', 'ok', 'hard')),
  notes text,
  would_do_again boolean not null,
  tags text[],
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.nudges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  deck_item_id uuid not null references public.deck_items(id) on delete cascade,
  type text not null check (type in ('plan', 'remind', 'review')),
  scheduled_at timestamptz not null,
  sent_at timestamptz,
  status text not null default 'pending' check (status in ('pending', 'sent', 'dismissed')),
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create index if not exists idx_activities_city_state on public.activities(location_city, location_state);
create index if not exists idx_decks_user_generated on public.decks(user_id, generated_at desc);
create index if not exists idx_deck_items_deck on public.deck_items(deck_id);
create index if not exists idx_reviews_user on public.reviews(user_id, created_at desc);
create index if not exists idx_nudges_user_status on public.nudges(user_id, status);

create trigger set_profiles_updated_at
before update on public.profiles
for each row execute procedure public.set_updated_at();

create trigger set_activities_updated_at
before update on public.activities
for each row execute procedure public.set_updated_at();

create trigger set_decks_updated_at
before update on public.decks
for each row execute procedure public.set_updated_at();

create trigger set_deck_items_updated_at
before update on public.deck_items
for each row execute procedure public.set_updated_at();

create trigger set_reviews_updated_at
before update on public.reviews
for each row execute procedure public.set_updated_at();

create trigger set_nudges_updated_at
before update on public.nudges
for each row execute procedure public.set_updated_at();

alter table public.profiles enable row level security;
alter table public.activities enable row level security;
alter table public.decks enable row level security;
alter table public.deck_items enable row level security;
alter table public.reviews enable row level security;
alter table public.nudges enable row level security;

-- profiles: user can read/write only own row
create policy "profiles_select_own"
on public.profiles
for select
using (auth.uid() = id);

create policy "profiles_insert_own"
on public.profiles
for insert
with check (auth.uid() = id);

create policy "profiles_update_own"
on public.profiles
for update
using (auth.uid() = id)
with check (auth.uid() = id);

-- activities: readable by anyone, writable only by service role
create policy "activities_read_all"
on public.activities
for select
using (true);

create policy "activities_insert_service"
on public.activities
for insert
with check (auth.role() = 'service_role');

create policy "activities_update_service"
on public.activities
for update
using (auth.role() = 'service_role')
with check (auth.role() = 'service_role');

create policy "activities_delete_service"
on public.activities
for delete
using (auth.role() = 'service_role');

-- decks: user owns by user_id
create policy "decks_select_own"
on public.decks
for select
using (auth.uid() = user_id);

create policy "decks_insert_own"
on public.decks
for insert
with check (auth.uid() = user_id);

create policy "decks_update_own"
on public.decks
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "decks_delete_own"
on public.decks
for delete
using (auth.uid() = user_id);

-- deck_items: ownership via parent deck.user_id
create policy "deck_items_select_own"
on public.deck_items
for select
using (
  exists (
    select 1 from public.decks d
    where d.id = deck_items.deck_id
      and d.user_id = auth.uid()
  )
);

create policy "deck_items_insert_own"
on public.deck_items
for insert
with check (
  exists (
    select 1 from public.decks d
    where d.id = deck_items.deck_id
      and d.user_id = auth.uid()
  )
);

create policy "deck_items_update_own"
on public.deck_items
for update
using (
  exists (
    select 1 from public.decks d
    where d.id = deck_items.deck_id
      and d.user_id = auth.uid()
  )
)
with check (
  exists (
    select 1 from public.decks d
    where d.id = deck_items.deck_id
      and d.user_id = auth.uid()
  )
);

create policy "deck_items_delete_own"
on public.deck_items
for delete
using (
  exists (
    select 1 from public.decks d
    where d.id = deck_items.deck_id
      and d.user_id = auth.uid()
  )
);

-- reviews: user owns by user_id
create policy "reviews_select_own"
on public.reviews
for select
using (auth.uid() = user_id);

create policy "reviews_insert_own"
on public.reviews
for insert
with check (auth.uid() = user_id);

create policy "reviews_update_own"
on public.reviews
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "reviews_delete_own"
on public.reviews
for delete
using (auth.uid() = user_id);

-- nudges: user owns by user_id
create policy "nudges_select_own"
on public.nudges
for select
using (auth.uid() = user_id);

create policy "nudges_insert_own"
on public.nudges
for insert
with check (auth.uid() = user_id);

create policy "nudges_update_own"
on public.nudges
for update
using (auth.uid() = user_id)
with check (auth.uid() = user_id);

create policy "nudges_delete_own"
on public.nudges
for delete
using (auth.uid() = user_id);
