-- DRAFT schema for Supabase (PostgreSQL + PostGIS). Not connected and not yet run.
-- Changes need team agreement. Owner: Member 1.

create extension if not exists postgis;

create type user_role as enum ('district', 'block', 'panchayat', 'field');
create type asset_type as enum ('road', 'tank', 'drain', 'building', 'pond', 'streetlight');
create type asset_condition as enum ('good', 'fair', 'poor', 'critical');
create type work_kind as enum ('construction', 'repair', 'maintenance');
create type work_status as enum ('proposed', 'open', 'completed');

create table blocks (
  id    bigint generated always as identity primary key,
  name  text not null unique
);

create table panchayats (
  id        bigint generated always as identity primary key,
  block_id  bigint not null references blocks (id),
  name      text not null,
  boundary  geometry(MultiPolygon, 4326),
  unique (block_id, name)
);

-- One row per Supabase Auth user.
create table profiles (
  user_id       uuid primary key references auth.users (id) on delete cascade,
  full_name     text not null,
  role          user_role not null,
  block_id      bigint references blocks (id),
  panchayat_id  bigint references panchayats (id),
  check (role <> 'block' or block_id is not null),
  check (role not in ('panchayat', 'field') or panchayat_id is not null)
);

create table contractors (
  id    bigint generated always as identity primary key,
  name  text not null
);

create table assets (
  id                 text primary key,           -- for example KK-RJ-RD-01
  name               text not null,
  type               asset_type not null,
  condition          asset_condition not null,
  panchayat_id       bigint not null references panchayats (id),
  location           geometry(Point, 4326) not null,
  shape              geometry(Geometry, 4326),   -- line for roads and drains, polygon for ponds
  built_on           date,
  last_inspected_on  date,
  warranty_ends_on   date,
  contractor_id      bigint references contractors (id),
  cost               bigint check (cost >= 0),   -- rupees
  specs              jsonb not null default '{}',
  created_at         timestamptz not null default now()
);
create index assets_location_idx on assets using gist (location);
create index assets_shape_idx on assets using gist (shape);
create index assets_panchayat_idx on assets (panchayat_id);
create index assets_warranty_idx on assets (warranty_ends_on);

create table works (
  id             bigint generated always as identity primary key,
  asset_id       text references assets (id),    -- empty while a new asset is only proposed
  title          text not null,
  kind           work_kind not null,
  status         work_status not null,
  area           geometry(Geometry, 4326),       -- used to find overlaps
  starts_on      date not null,
  completed_on   date,
  cost           bigint check (cost >= 0),
  contractor_id  bigint references contractors (id),
  scheme         text,
  check (completed_on is null or completed_on >= starts_on)
);
create index works_asset_idx on works (asset_id);
create index works_area_idx on works using gist (area);

create table inspections (
  id            bigint generated always as identity primary key,
  asset_id      text not null references assets (id),
  inspector_id  uuid references profiles (user_id),
  reason        text not null check (reason in ('routine', 'warranty', 'rain')),
  due_on        date,
  inspected_at  timestamptz,
  condition     asset_condition,
  checklist     jsonb not null default '[]',     -- [{ "item": "...", "done": true }]
  notes         text,
  client_id     uuid unique                      -- made on the phone, so a resend is not saved twice
);
create index inspections_asset_idx on inspections (asset_id);

create table photos (
  id             bigint generated always as identity primary key,
  asset_id       text references assets (id),
  work_id        bigint references works (id),
  inspection_id  bigint references inspections (id),
  stage          text check (stage in ('before', 'after')),
  storage_path   text not null,
  taken_at       timestamptz,
  location       geometry(Point, 4326)
);

create table old_records (
  id            bigint generated always as identity primary key,
  title         text not null,
  source        text not null,
  record_date   date,
  storage_path  text,
  asset_id      text references assets (id),     -- empty until linked
  linked_by     uuid references profiles (user_id)
);

create table road_segments (
  id        text primary key,
  asset_id  text not null references assets (id),
  from_m    integer not null check (from_m >= 0),
  to_m      integer not null,
  condition asset_condition not null,
  finding   text,
  line      geometry(LineString, 4326) not null,
  check (to_m > from_m)
);
create index road_segments_line_idx on road_segments using gist (line);

create table photo_reports (
  id            bigint generated always as identity primary key,
  photo_id      bigint not null references photos (id),
  asset_id      text references assets (id),
  defect        text not null,
  severity      asset_condition not null,
  position      text,
  description   text,
  model_output  jsonb,                           -- raw YOLO result, kept for checking
  status        text not null default 'draft' check (status in ('draft', 'confirmed', 'rejected')),
  reviewed_by   uuid references profiles (user_id),
  reviewed_at   timestamptz
);

create table evidence_scores (
  id           bigint generated always as identity primary key,
  work_id      bigint not null references works (id),
  score        integer not null check (score between 0 and 100),
  reasons      jsonb not null,
  decision     text check (decision in ('accept', 'ask-for-more')),
  decided_by   uuid references profiles (user_id),
  decided_at   timestamptz,
  created_at   timestamptz not null default now()
);

create table notice_drafts (
  id          bigint generated always as identity primary key,
  asset_id    text not null references assets (id),
  subject     text not null,
  body        text not null,
  created_by  uuid references profiles (user_id),
  created_at  timestamptz not null default now()
);

-- Supabase exposes tables through its own API, so row-level security must be on.
-- With no policies, normal users can read nothing. Member 1 adds policies per role.
alter table blocks enable row level security;
alter table panchayats enable row level security;
alter table profiles enable row level security;
alter table contractors enable row level security;
alter table assets enable row level security;
alter table works enable row level security;
alter table inspections enable row level security;
alter table photos enable row level security;
alter table old_records enable row level security;
alter table road_segments enable row level security;
alter table photo_reports enable row level security;
alter table evidence_scores enable row level security;
alter table notice_drafts enable row level security;
