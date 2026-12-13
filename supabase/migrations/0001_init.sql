-- Home Memory: initial schema (Postgres / Supabase)
-- Data tiers (see docs/tiers.md):
--   Tier 1  never collected. There are deliberately NO columns for alarm codes, Wi-Fi passwords,
--           lock codes, camera placement or safe locations. Only a yes/no "monitored system exists".
--   Tier 2  collected and protected: owner contact, interior photos, breaker-to-outlet map, receipts, costs.
--   Tier 3  transfers to the next owner by default: paint, flooring, appliances, shutoff locations,
--           contractor names, job dates.

create extension if not exists pgcrypto;

-- Homes hold no address. The address lives in its own table, joined only by id.
create table homes (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  year_built int,
  has_monitored_system boolean,            -- the only tier 1 fact we keep: a flag
  key_ref text,                            -- reference to this home's encryption key (simulated for now)
  created_at timestamptz not null default now()
);

create table home_addresses (                -- tier 2
  home_id uuid primary key references homes(id) on delete cascade,
  line1 text not null, line2 text, city text not null, region text, postal_code text, country text not null default 'US'
);

create type member_role as enum ('owner','co_owner','guest','contractor');
create table memberships (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  user_id uuid not null,                   -- auth.users(id) on Supabase
  role member_role not null,
  sections text[] not null default '{}',   -- empty = all sections (owners); guests get a list
  can_edit boolean not null default false,
  expires_at timestamptz,
  revoked_at timestamptz,
  created_at timestamptz not null default now()
);
create index on memberships(user_id);

create table rooms (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  name text not null
);

create table panels (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  brand text, main_amps int, location text
);

create table breakers (                     -- tier 2 (the map)
  id uuid primary key default gen_random_uuid(),
  panel_id uuid not null references panels(id) on delete cascade,
  position int not null, amps int, label text,
  unique (panel_id, position)
);

create type circuit_kind as enum ('outlet','light','appliance','switch','other');
create table circuit_items (                -- tier 2
  id uuid primary key default gen_random_uuid(),
  breaker_id uuid references breakers(id) on delete set null,
  room_id uuid not null references rooms(id) on delete cascade,
  kind circuit_kind not null, description text not null, grounded boolean
);

create type quirk_status as enum ('open','watching','fixed');
create table quirks (                       -- tier 3
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  room_id uuid references rooms(id) on delete set null,
  area text, description text not null, status quirk_status not null default 'open',
  noted_on date not null default current_date
);

create table companies (                    -- tier 3
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  name text not null, trade text
);

create type job_kind as enum ('repair','renovation','maintenance');
create table jobs (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  room_id uuid references rooms(id) on delete set null,
  kind job_kind not null, done_on date, description text not null,   -- tier 3
  company_id uuid references companies(id) on delete set null,       -- tier 3
  cost_cents int,                                                     -- tier 2
  quirk_id uuid references quirks(id) on delete set null              -- the issue this job addressed
);

create table paints (                       -- tier 3
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references rooms(id) on delete cascade,
  surface text, brand text not null, color_name text, color_code text, sheen text, color_hex text,
  purchased_where text, purchased_on date, leftover_location text
);

create type shutoff_kind as enum ('water','gas','power','other');
create table shutoffs (                     -- tier 3
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  kind shutoff_kind not null, location text
);

create table files (                        -- photos, receipts, deed. Metadata stripped on upload.
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  owner_table text not null, owner_id uuid not null,
  tier smallint not null check (tier in (2,3)),
  storage_path text not null, content_type text, created_at timestamptz not null default now()
);

create table access_log (
  id bigserial primary key,
  home_id uuid not null references homes(id) on delete cascade,
  user_id uuid not null, action text not null, section text, at timestamptz not null default now()
);

create type transfer_status as enum ('started','buyer_verifying','completed','cancelled');
create table transfers (
  id uuid primary key default gen_random_uuid(),
  home_id uuid not null references homes(id) on delete cascade,
  seller_id uuid not null, buyer_id uuid,
  sections text[] not null,                -- tier 3 sections the seller chose to pass on
  status transfer_status not null default 'started',
  created_at timestamptz not null default now(), completed_at timestamptz
);

-- Row level security: a user sees a home only through an active membership.
create or replace function is_member(h uuid) returns boolean language sql stable as $$
  select exists (select 1 from memberships m where m.home_id = h and m.user_id = auth.uid()
    and m.revoked_at is null and (m.expires_at is null or m.expires_at > now()))
$$;
alter table homes enable row level security;
create policy member_read on homes for select using (is_member(id));
alter table home_addresses enable row level security;
create policy member_read on home_addresses for select using (is_member(home_id));
-- (Remaining policies to be added per table as screens are built.)
