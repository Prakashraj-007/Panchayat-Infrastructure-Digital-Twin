-- KKH-25 Panchayat Infrastructure Digital Twin
-- Run once in the Supabase SQL Editor on a new project.
create extension if not exists postgis with schema extensions;
set search_path = public, extensions;

create type user_role as enum ('field','officer','admin');
create type asset_type as enum ('road','tank','drain','building','pond','streetlight');
create type condition_level as enum ('good','fair','poor','critical');

create table panchayats (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  block text not null,
  boundary geometry(MultiPolygon,4326),  -- optional: used for rain forecasts and position warnings
  unique (name, block)
);

-- Whole-district access needs district_wide = true. Empty fields alone give no access.
-- App role at sign-in (see app_role below):
--   Field     = field
--   Panchayat = officer with a panchayat
--   Block     = officer with a block and no panchayat
--   District  = officer or admin with district_wide
create table profiles (
  id uuid primary key references auth.users(id),
  name text not null,
  role user_role not null default 'field',
  panchayat_id uuid references panchayats(id),
  block text,
  district_wide boolean not null default false,
  check (not district_wide or (role <> 'field' and panchayat_id is null and block is null))
);

create table assets (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  type asset_type not null,
  name text not null,
  panchayat_id uuid not null references panchayats(id),
  parent_id uuid references assets(id),        -- road segment -> its road
  owner_department text not null default 'Panchayat',
  condition condition_level,                   -- empty until inspected
  geometry geometry(Geometry,4326) not null,   -- point, line or area
  built_on date,
  warranty_end date,
  people_served int check (people_served >= 0),
  specs jsonb not null default '{}',           -- height, size, direction and other measurements
  verified boolean not null default false,
  active boolean not null default true,        -- use instead of delete
  low_lying boolean not null default false,
  created_by uuid default auth.uid() references profiles(id),
  condition_inspection_id uuid,                -- inspection that set the condition
  created_at timestamptz not null default now(),
  inspection_every_days int check (inspection_every_days > 0), -- routine inspections; empty = none
  unique (id, panchayat_id)
);
create index on assets using gist (geometry);
create index on assets (panchayat_id);

create table inspections (
  id uuid primary key default gen_random_uuid(), -- phone may create it offline
  asset_id uuid not null references assets(id),
  condition condition_level not null,
  checklist jsonb not null default '{}',
  notes text,
  inspected_by uuid not null default auth.uid() references profiles(id),
  captured_at timestamptz not null,
  future_dated boolean not null default false, -- set by the database
  created_at timestamptz not null default now(),
  unique (id, asset_id)
);

create table works (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id),
  title text not null,
  work_type text not null check (work_type in
    ('construction','repair','maintenance','resurfacing','desilting','painting','electrical','other')),
  status text not null default 'proposed'
    check (status in ('proposed','approved','in_progress','awaiting_check','completed','cancelled')),
  contractor text,
  cost numeric(12,2) check (cost >= 0),
  start_date date,
  end_date date,
  warranty_end date,
  decision_reason text,
  geometry geometry(Geometry,4326),
  created_at timestamptz not null default now(),
  unique (id, asset_id)
);

-- One row per flood seen at an asset
create table flood_events (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id),
  flooded_on date not null,
  water_depth_m real check (water_depth_m >= 0),
  notes text,
  recorded_by uuid not null default auth.uid() references profiles(id),
  created_at timestamptz not null default now()
);
create index on flood_events (asset_id);

create table photos (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id),
  inspection_id uuid,
  work_id uuid,
  stage text check (stage in ('before','during','after')),
  path text not null unique,
  uploaded_by uuid not null default auth.uid() references profiles(id),
  lat double precision,
  lng double precision,
  accuracy_m real,
  captured_at timestamptz not null,
  file_hash text not null,
  trust_score int,
  trust_reasons text[],
  review_status text not null default 'pending'
    check (review_status in ('pending','accepted','rejected')),
  reviewed_by uuid references profiles(id),
  review_reason text,
  created_at timestamptz not null default now(),
  check (review_status = 'pending' or review_reason is not null),
  -- the inspection and work must belong to the same asset as the photo
  foreign key (inspection_id, asset_id) references inspections (id, asset_id),
  foreign key (work_id, asset_id) references works (id, asset_id),
  check (path like asset_id::text || '/%')     -- same layout as the storage bucket
);
create index on photos (file_hash);

create table ai_results (
  id uuid primary key default gen_random_uuid(),
  photo_id uuid not null references photos(id),
  detections jsonb not null default '[]',
  suggested condition_level,
  confirmed condition_level,
  confirmed_detections jsonb,  -- staff corrections; detections keeps the model's original
  notes text,
  created_at timestamptz not null default now()
);

-- Inspections waiting to be done: routine, or raised by warranty watch or heavy rain
create table tasks (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id),
  kind text not null check (kind in ('warranty','rain','routine')),
  work_id uuid,                                   -- warranty tasks: the work under warranty
  alert_date date,                                -- rain tasks: the day of the rain alert
  outcome text check (outcome in ('flooded','blocked','damaged','fine')), -- after the rain
  status text not null default 'open' check (status in ('open','done','cancelled')),
  reason text not null,
  checklist jsonb not null default '[]',          -- items to check
  due_on date,
  assigned_to uuid references profiles(id),       -- empty = anyone who can see the asset
  inspection_id uuid,                             -- the inspection that completed it
  created_by uuid default auth.uid() references profiles(id), -- empty = made by the server
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  foreign key (inspection_id, asset_id) references inspections (id, asset_id),
  foreign key (work_id, asset_id) references works (id, asset_id),
  check (status <> 'done' or inspection_id is not null),
  check ((kind = 'warranty') = (work_id is not null)),
  check ((kind = 'rain') = (alert_date is not null)),
  check (outcome is null or kind = 'rain'),
  check (status <> 'done' or kind <> 'rain' or outcome is not null)
);
-- Any status counts, so a repeated run never recreates a finished or cancelled task
create unique index on tasks (work_id) where kind = 'warranty';
create unique index on tasks (asset_id, alert_date) where kind = 'rain';
-- Routine tasks repeat, so only one may be open at a time
create unique index on tasks (asset_id) where kind = 'routine' and status = 'open';

-- Repair requests from field staff
create table repair_requests (
  id uuid primary key default gen_random_uuid(),
  asset_id uuid not null references assets(id),   -- the road segment, for roads
  inspection_id uuid not null,
  description text not null,
  severity condition_level not null,
  status text not null default 'requested'
    check (status in ('requested','approved','rejected')),
  decision_reason text,
  work_id uuid,                                   -- the work made on approval
  requested_by uuid not null default auth.uid() references profiles(id),
  decided_by uuid references profiles(id),
  decided_at timestamptz,
  created_at timestamptz not null default now(),
  foreign key (inspection_id, asset_id) references inspections (id, asset_id),
  foreign key (work_id, asset_id) references works (id, asset_id),
  check (status <> 'rejected' or decision_reason is not null),
  check ((status = 'approved') = (work_id is not null))
);
create index on repair_requests (asset_id);

-- Entries from old registers. asset_id stays empty until someone maps the entry.
create table old_records (
  id uuid primary key default gen_random_uuid(),
  panchayat_id uuid not null references panchayats(id),
  title text not null,
  source text not null,                           -- register and page, file and row
  record_date date,
  details jsonb not null default '{}',            -- the entry as written
  storage_path text,                              -- scan, if any
  asset_id uuid,
  linked_by uuid references profiles(id),
  linked_at timestamptz,
  created_by uuid default auth.uid() references profiles(id),
  created_at timestamptz not null default now(),
  -- an entry can only be mapped to an asset in its own panchayat
  foreign key (asset_id, panchayat_id) references assets (id, panchayat_id) on update cascade
);
create index on old_records (panchayat_id) where asset_id is null;

create table audit_log (
  id bigint generated always as identity primary key,
  table_name text not null,
  row_id uuid not null,
  action text not null,
  changed_by uuid,
  changed_at timestamptz not null default now(),
  new_data jsonb
);

-- Access helpers
create function is_district_admin() returns boolean
language sql stable security definer set search_path = public, extensions as
$$ select exists (select 1 from profiles
                  where id = auth.uid() and role = 'admin' and district_wide) $$;

create function my_role() returns user_role
language sql stable security definer set search_path = public, extensions as
$$ select role from profiles where id = auth.uid() $$;

create function app_role() returns text
language sql stable security definer set search_path = public, extensions as
$$
  select case
    when role = 'field' then 'field'
    when district_wide then 'district'
    when role = 'officer' and panchayat_id is not null then 'panchayat'
    when role = 'officer' and block is not null then 'block'
  end                                             -- anything else: no app role
  from profiles where id = auth.uid()
$$;

create function can_see(p uuid) returns boolean
language sql stable security definer set search_path = public, extensions as
$$
  select exists (
    select 1 from profiles me join panchayats pa on pa.id = p
    where me.id = auth.uid()
      and (me.district_wide
        or me.panchayat_id = p
        or (me.role in ('officer','admin') and me.panchayat_id is null
            and me.block = pa.block))
  )
$$;

create function can_see_asset(a uuid) returns boolean
language sql stable security definer set search_path = public, extensions as
$$ select exists (select 1 from assets where id = a and can_see(panchayat_id)) $$;

-- The database sets the receive time and flags times in the future
create function stamp_inspection() returns trigger
language plpgsql set search_path = public, extensions as
$$
begin
  new.created_at := now();
  new.future_dated := new.captured_at > now() + interval '5 minutes';
  return new;
end $$;
create trigger inspections_stamp before insert on inspections
for each row execute function stamp_inspection();

-- The condition comes from the newest inspection that has an accepted photo.
-- Accepted: score 70 or more, or approved by an officer. Rejected photos and
-- future-dated inspections never count.
create function refresh_condition(a uuid) returns void
language plpgsql security definer set search_path = public, extensions as
$$
declare best record;
begin
  perform 1 from assets where id = a for update;  -- one refresh at a time
  select i.id, i.condition into best from inspections i
  where i.asset_id = a and not i.future_dated
    and exists (select 1 from photos p where p.inspection_id = i.id
                and (p.review_status = 'accepted'
                  or (p.review_status = 'pending' and p.trust_score >= 70
                      and p.captured_at <= p.created_at + interval '5 minutes')))
  order by i.captured_at desc, i.created_at desc
  limit 1;
  if found then
    update assets set condition = best.condition, condition_inspection_id = best.id
    where id = a and (condition is distinct from best.condition
                      or condition_inspection_id is distinct from best.id);
  else  -- the only accepted photo was rejected: back to "not inspected"
    update assets set condition = null, condition_inspection_id = null
    where id = a and condition_inspection_id is not null;
  end if;
end $$;

create function apply_photo() returns trigger
language plpgsql security definer set search_path = public, extensions as
$$
begin
  if new.inspection_id is not null then
    perform refresh_condition(new.asset_id);
  end if;
  return new;
end $$;
create trigger photos_apply after insert or update of review_status on photos
for each row execute function apply_photo();

-- The reviewer is always the signed-in user
create function stamp_review() returns trigger
language plpgsql set search_path = public, extensions as
$$
begin
  new.reviewed_by := auth.uid();
  return new;
end $$;
create trigger photos_review before update of review_status, review_reason on photos
for each row execute function stamp_review();

-- Trust score is set by the database, so the phone cannot choose it
create function score_photo() returns trigger
language plpgsql security definer set search_path = public, extensions as
$$
declare score int := 100; reasons text[] := '{}';
begin
  if new.lat is null or new.lng is null then
    score := score - 40; reasons := reasons || 'No location'::text;
  elsif (select st_distance(geometry::geography,
           st_setsrid(st_makepoint(new.lng, new.lat), 4326)::geography)
         from assets where id = new.asset_id) > 100 then
    score := score - 40; reasons := reasons || 'Over 100 m from asset'::text;
  end if;
  if new.captured_at > now() + interval '5 minutes' then
    reasons := reasons || 'Captured time is in the future'::text;
  end if;
  if exists (select 1 from photos where file_hash = new.file_hash) then
    score := score - 40; reasons := reasons || 'Photo used before'::text;
  end if;
  new.trust_score := greatest(score, 0);
  new.trust_reasons := reasons;
  new.review_status := 'pending';   -- the phone cannot approve its own photo
  new.uploaded_by := coalesce(auth.uid(), new.uploaded_by); -- only the server may name someone else
  new.reviewed_by := null;
  new.review_reason := null;
  new.created_at := now();
  return new;
end $$;
create trigger photos_score before insert on photos
for each row execute function score_photo();

-- Field staff may only fill in and complete a task, not reassign it or move its date
create function guard_task() returns trigger
language plpgsql set search_path = public, extensions as
$$
begin
  if my_role() = 'field' and (new.assigned_to is distinct from old.assigned_to
                              or new.due_on is distinct from old.due_on) then
    raise insufficient_privilege using message = 'Field staff can only complete a task';
  end if;
  if new.kind = 'warranty' and new.status = 'done'
     and (old.status <> 'done' or new.inspection_id is distinct from old.inspection_id)
     and not exists (select 1 from photos p where p.inspection_id = new.inspection_id
                     and p.review_status <> 'rejected') then
    raise check_violation using message = 'A warranty inspection needs a photo';
  end if;
  new.completed_at := case when new.status = 'done' then coalesce(old.completed_at, now()) end;
  return new;
end $$;
create trigger tasks_guard before update on tasks
for each row execute function guard_task();

-- An "after" photo moves the work to awaiting_check
create function after_photo() returns trigger
language plpgsql security definer set search_path = public, extensions as
$$
begin
  update works set status = 'awaiting_check'
  where id = new.work_id and status = 'in_progress';
  return new;
end $$;
create trigger photos_after_work after insert on photos
for each row when (new.stage = 'after' and new.work_id is not null)
execute function after_photo();

-- The database records who decided, and when
create function stamp_decision() returns trigger
language plpgsql set search_path = public, extensions as
$$
begin
  new.decided_by := auth.uid();
  new.decided_at := now();
  return new;
end $$;
create trigger repair_requests_decision before update on repair_requests
for each row execute function stamp_decision();

create function stamp_link() returns trigger
language plpgsql set search_path = public, extensions as
$$
begin
  if new.asset_id is distinct from old.asset_id then
    new.linked_by := case when new.asset_id is not null then auth.uid() end;
    new.linked_at := case when new.asset_id is not null then now() end;
  end if;
  return new;
end $$;
create trigger old_records_link before update of asset_id on old_records
for each row execute function stamp_link();

create function write_audit() returns trigger
language plpgsql security definer set search_path = public, extensions as
$$
begin
  insert into audit_log (table_name, row_id, action, changed_by, new_data)
  values (tg_table_name, new.id, tg_op, auth.uid(), to_jsonb(new));
  return new;
end $$;

do $$
declare t text;
begin
  foreach t in array array['profiles','assets','inspections','photos','works','flood_events','ai_results','tasks','old_records','repair_requests'] loop
    execute format('create trigger %I after insert or update on %I for each row execute function write_audit()', t || '_audit', t);
  end loop;
  foreach t in array array['panchayats','profiles','assets','inspections','photos','works','flood_events','ai_results','tasks','old_records','repair_requests','audit_log'] loop
    execute format('alter table %I enable row level security', t);
  end loop;
end $$;

-- Row Level Security. No delete policies: app users cannot delete.
create policy read_panchayats on panchayats for select to authenticated using (true);
create policy read_profile on profiles for select to authenticated
  using (id = auth.uid() or is_district_admin());
create policy admin_add_profile on profiles for insert to authenticated
  with check (is_district_admin());
create policy admin_edit_profile on profiles for update to authenticated
  using (is_district_admin()) with check (is_district_admin());

create policy read_assets on assets for select to authenticated using (can_see(panchayat_id));
create policy add_assets on assets for insert to authenticated
  with check (can_see(panchayat_id) and created_by = auth.uid()
    and (my_role() <> 'field' or (not verified and condition is null)));
create policy edit_assets on assets for update to authenticated
  using (can_see(panchayat_id) and my_role() in ('officer','admin'))
  with check (can_see(panchayat_id));

create policy read_inspections on inspections for select to authenticated using (can_see_asset(asset_id));
create policy add_inspections on inspections for insert to authenticated
  with check (can_see_asset(asset_id) and inspected_by = auth.uid());

create policy read_photos on photos for select to authenticated using (can_see_asset(asset_id));
create policy add_photos on photos for insert to authenticated with check (can_see_asset(asset_id));
-- Nobody can review their own photo: resetting a rejection would approve it too.
create policy review_photos on photos for update to authenticated
  using (can_see_asset(asset_id) and my_role() in ('officer','admin') and uploaded_by <> auth.uid())
  with check (can_see_asset(asset_id) and reviewed_by = auth.uid());

create policy read_works on works for select to authenticated using (can_see_asset(asset_id));
create policy add_works on works for insert to authenticated
  with check (can_see_asset(asset_id) and my_role() in ('officer','admin'));
create policy edit_works on works for update to authenticated
  using (can_see_asset(asset_id) and my_role() in ('officer','admin'))
  with check (can_see_asset(asset_id));

create policy read_floods on flood_events for select to authenticated using (can_see_asset(asset_id));
create policy add_floods on flood_events for insert to authenticated
  with check (can_see_asset(asset_id) and recorded_by = auth.uid());

create policy read_ai on ai_results for select to authenticated
  using (exists (select 1 from photos p where p.id = photo_id));
create policy add_ai on ai_results for insert to authenticated
  with check (exists (select 1 from photos p where p.id = photo_id));
create policy confirm_ai on ai_results for update to authenticated
  using (exists (select 1 from photos p where p.id = photo_id
                 and (my_role() in ('officer','admin') or p.uploaded_by = auth.uid())))
  with check (exists (select 1 from photos p where p.id = photo_id));

create policy read_tasks on tasks for select to authenticated using (can_see_asset(asset_id));
create policy add_tasks on tasks for insert to authenticated
  with check (can_see_asset(asset_id) and my_role() in ('officer','admin')
    and created_by = auth.uid() and status = 'open');
create policy manage_tasks on tasks for update to authenticated
  using (can_see_asset(asset_id) and my_role() in ('officer','admin'))
  with check (can_see_asset(asset_id) and my_role() in ('officer','admin'));
create policy complete_tasks on tasks for update to authenticated
  using (can_see_asset(asset_id) and my_role() = 'field' and status = 'open'
    and (assigned_to is null or assigned_to = auth.uid()))
  with check (can_see_asset(asset_id) and my_role() = 'field' and status in ('open','done'));

create policy read_old_records on old_records for select to authenticated using (can_see(panchayat_id));
create policy add_old_records on old_records for insert to authenticated
  with check (can_see(panchayat_id) and my_role() in ('officer','admin') and created_by = auth.uid()
    and (storage_path is null or storage_path like panchayat_id::text || '/%'));
create policy edit_old_records on old_records for update to authenticated
  using (can_see(panchayat_id) and my_role() in ('officer','admin'))
  with check (can_see(panchayat_id));

create policy read_requests on repair_requests for select to authenticated
  using (can_see_asset(asset_id));
create policy add_requests on repair_requests for insert to authenticated
  with check (can_see_asset(asset_id) and requested_by = auth.uid());
create policy decide_requests on repair_requests for update to authenticated
  using (can_see_asset(asset_id) and my_role() in ('officer','admin') and status = 'requested')
  with check (can_see_asset(asset_id) and status in ('approved','rejected'));

create policy read_audit on audit_log for select to authenticated using (is_district_admin());

-- Map view: geometry as GeoJSON; security_invoker keeps the rules above
create view assets_geo with (security_invoker = true) as
select id, code, type, name, panchayat_id, parent_id, owner_department, condition,
       built_on, warranty_end, people_served, verified, active, low_lying, created_by, specs,
       extensions.st_asgeojson(geometry)::json as geojson
from assets;

-- Nearest active assets. security invoker: the caller's row rules apply.
create function nearby_assets(p_lat double precision, p_lng double precision, p_limit int default 20)
returns table (id uuid, code text, name text, type asset_type, condition condition_level,
               panchayat_id uuid, distance_m double precision)
language sql stable security invoker set search_path = public, extensions as
$$
  select a.id, a.code, a.name, a.type, a.condition, a.panchayat_id,
         st_distance(a.geometry::geography, st_setsrid(st_makepoint(p_lng, p_lat), 4326)::geography)
  from assets a
  where a.active
  order by 7
  limit least(greatest(coalesce(p_limit, 20), 1), 100)
$$;

-- Grants. Supabase grants everything on new objects by default, so remove that first.
revoke all on panchayats, profiles, assets, inspections, photos, works, flood_events,
  ai_results, tasks, old_records, repair_requests, audit_log, assets_geo from public, anon, authenticated, service_role;
revoke all on sequence audit_log_id_seq from public, anon, authenticated, service_role;

grant usage on schema public to authenticated, service_role;

grant select on panchayats, profiles, assets, assets_geo, inspections, photos, works,
  flood_events, ai_results, tasks, old_records, repair_requests, audit_log to authenticated, service_role;

grant insert, update on profiles, works to authenticated, service_role;
grant insert on assets, inspections, flood_events to authenticated, service_role;
grant insert (id, asset_id, inspection_id, work_id, stage, path, lat, lng, accuracy_m,
  captured_at, file_hash) on photos to authenticated, service_role;
grant insert (uploaded_by) on photos to service_role;  -- the server uploads on someone's behalf
grant insert (id, asset_id, kind, work_id, alert_date, reason, checklist, due_on, assigned_to) on tasks to authenticated, service_role;
grant update (status, inspection_id, outcome, due_on, assigned_to) on tasks to authenticated, service_role;
grant insert (id, panchayat_id, title, source, record_date, details, storage_path) on old_records
  to authenticated, service_role;
grant update (title, source, record_date, details, asset_id) on old_records to authenticated, service_role;
grant insert (id, asset_id, inspection_id, description, severity)
  on repair_requests to authenticated, service_role;
grant update (status, decision_reason, work_id)
  on repair_requests to authenticated, service_role;
grant insert (id, photo_id, detections, suggested) on ai_results to authenticated, service_role;

grant update (code, type, name, panchayat_id, parent_id, owner_department, condition, geometry,
  built_on, warranty_end, people_served, verified, active, low_lying, specs, inspection_every_days) on assets to authenticated, service_role;
grant update (review_status, review_reason) on photos to authenticated;
grant update (confirmed, confirmed_detections, notes) on ai_results to authenticated;
grant insert, update on panchayats to service_role;   -- loading master data

revoke execute on function my_role(), app_role(), is_district_admin(), can_see(uuid), can_see_asset(uuid),
  refresh_condition(uuid) from public, anon, authenticated, service_role;
grant execute on function my_role(), app_role(), is_district_admin(), can_see(uuid), can_see_asset(uuid)
  to authenticated, service_role;

-- Photo storage. Private bucket, files stored as <asset id>/<file name>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 10485760, array['image/jpeg','image/png','image/webp']);

create function can_see_photo_file(file_name text) returns boolean
language sql stable security definer set search_path = public, extensions as
$$ select exists (select 1 from assets
                  where id::text = split_part(file_name, '/', 1) and can_see(panchayat_id)) $$;
revoke execute on function can_see_photo_file(text) from public, anon;
grant execute on function can_see_photo_file(text) to authenticated, service_role;

-- No update or delete policy, so an uploaded photo cannot be replaced or removed.
create policy read_photo_files on storage.objects for select to authenticated
  using (bucket_id = 'photos' and public.can_see_photo_file(name));
create policy add_photo_files on storage.objects for insert to authenticated
  with check (bucket_id = 'photos' and public.can_see_photo_file(name));
revoke execute on function nearby_assets(double precision, double precision, int) from public, anon;
grant execute on function nearby_assets(double precision, double precision, int) to authenticated, service_role;

-- Scanned old registers. Private bucket, files stored as <panchayat id>/<file name>.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('records', 'records', false, 10485760, array['application/pdf','image/jpeg','image/png','image/webp']);

create function can_see_record_file(file_name text) returns boolean
language sql stable security definer set search_path = public, extensions as
$$ select exists (select 1 from panchayats
                  where id::text = split_part(file_name, '/', 1) and can_see(id)) $$;
revoke execute on function can_see_record_file(text) from public, anon;
grant execute on function can_see_record_file(text) to authenticated, service_role;

create policy read_record_files on storage.objects for select to authenticated
  using (bucket_id = 'records' and public.can_see_record_file(name));
create policy add_record_files on storage.objects for insert to authenticated
  with check (bucket_id = 'records' and public.can_see_record_file(name)
    and public.my_role() in ('officer','admin'));

-- Works and warranties that a new work on this asset may repeat. The caller's row rules apply.
-- Flags: the same asset, its road or its segments (any type of work), or the same type of work
-- within 10 m. Closed works count for 24 months. Neighbouring segments of one road do not count.
create function work_overlaps(p_asset uuid, p_work_type text, p_on date default current_date, p_skip uuid default null)
returns table (asset_id uuid, asset_code text, asset_name text, asset_type asset_type,
               condition condition_level, geojson json, work_id uuid, title text, work_type text,
               status text, contractor text, cost numeric, start_date date, end_date date,
               warranty_end date, same_asset boolean, distance_m double precision)
language sql stable security invoker set search_path = public, extensions as
$$
  with me as (select id, parent_id, geometry from assets where id = p_asset),
  near as (
    select a.*, coalesce(a.id = me.id or a.parent_id = me.id or a.id = me.parent_id, false) as related,
           coalesce(a.parent_id = me.parent_id and a.id <> me.id, false) as neighbour,
           st_distance(a.geometry::geography, me.geometry::geography) as metres
    from me join assets a
      on a.id = me.id or a.parent_id = me.id or a.id = me.parent_id
      or st_dwithin(a.geometry::geography, me.geometry::geography, 10)
  )
  select n.id, n.code, n.name, n.type, n.condition, st_asgeojson(n.geometry)::json, w.id, w.title,
         w.work_type, w.status, w.contractor, w.cost, w.start_date, w.end_date, w.warranty_end,
         n.related, n.metres
  from near n join works w on w.asset_id = n.id
  where w.status <> 'cancelled' and w.id is distinct from p_skip
    and (n.related or (not n.neighbour and w.work_type = p_work_type))
    and (w.status <> 'completed'
      or coalesce(w.end_date, w.start_date, w.created_at::date) >= p_on - interval '24 months'
      or (n.related and w.warranty_end >= p_on))
  union all
  -- a warranty written on the asset itself, with no work to show
  select n.id, n.code, n.name, n.type, n.condition, st_asgeojson(n.geometry)::json, null, null,
         null, null, null, null, null, null, n.warranty_end, true, n.metres
  from near n
  where n.related and n.warranty_end >= p_on
$$;

-- Overlaps of every open work, for the warning list. A pair of open works is listed once.
create function open_work_overlaps()
returns table (for_work uuid, for_title text, for_type text, for_code text, for_reason text,
               asset_id uuid, asset_code text, asset_name text, asset_type asset_type,
               condition condition_level, geojson json, work_id uuid, title text, work_type text,
               status text, contractor text, cost numeric, start_date date, end_date date,
               warranty_end date, same_asset boolean, distance_m double precision)
language sql stable security invoker set search_path = public, extensions as
$$
  select w.id, w.title, w.work_type, a.code, w.decision_reason, o.*
  from works w join assets a on a.id = w.asset_id
  cross join lateral work_overlaps(w.asset_id, w.work_type, coalesce(w.start_date, current_date), w.id) o
  where w.status not in ('completed','cancelled')
    and (o.work_id is null or o.status = 'completed' or o.work_id < w.id)
  order by w.created_at desc
$$;

-- Approve a repair request: make the work and close the request together, or do neither
create function approve_request(p_request uuid, p_title text, p_work_type text, p_contractor text,
                                p_cost numeric, p_start date, p_reason text default null)
returns uuid
language plpgsql security invoker set search_path = public, extensions as
$$
declare a uuid; w uuid;
begin
  select asset_id into a from repair_requests where id = p_request and status = 'requested' for update;
  if a is null then
    raise exception 'This request is already decided, or you cannot decide it';
  end if;
  insert into works (asset_id, title, work_type, status, contractor, cost, start_date, decision_reason)
  values (a, p_title, p_work_type, 'approved', p_contractor, p_cost, p_start, p_reason)
  returning id into w;
  update repair_requests set status = 'approved', work_id = w, decision_reason = p_reason where id = p_request;
  return w;
end $$;

-- Names of staff who inspected or asked for repairs on assets the caller can see.
-- Users cannot read other profiles, so only the name is given out.
create function staff_names(p_asset uuid default null)
returns table (id uuid, name text)
language sql stable security definer set search_path = public, extensions as
$$
  select p.id, p.name from profiles p
  where exists (select 1 from inspections i where i.inspected_by = p.id
                and (p_asset is null or i.asset_id = p_asset) and can_see_asset(i.asset_id))
     or exists (select 1 from repair_requests r where r.requested_by = p.id
                and (p_asset is null or r.asset_id = p_asset) and can_see_asset(r.asset_id))
$$;

revoke execute on function work_overlaps(uuid, text, date, uuid), open_work_overlaps(),
  approve_request(uuid, text, text, text, numeric, date, text), staff_names(uuid) from public, anon;
grant execute on function work_overlaps(uuid, text, date, uuid), open_work_overlaps(),
  approve_request(uuid, text, text, text, numeric, date, text), staff_names(uuid) to authenticated, service_role;
