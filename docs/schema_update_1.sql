-- Update 1: inspection intervals, routine tasks, checking repairs, repair requests.
-- Only for a database made with schema.sql before this update. Run once in the Supabase SQL Editor.
-- New projects do not need it: schema.sql already includes these changes.
begin;
set local search_path = public, extensions;

-- 1. How often each asset is inspected
alter table assets add column inspection_every_days int check (inspection_every_days > 0);
update assets set inspection_every_days =
  case type when 'tank' then 28 when 'building' then 180 else 90 end;
grant update (inspection_every_days) on assets to authenticated, service_role;

-- 2. Routine inspection tasks, only one open per asset
alter table tasks drop constraint tasks_kind_check;
alter table tasks add constraint tasks_kind_check
  check (kind in ('warranty','rain','routine'));
create unique index on tasks (asset_id) where kind = 'routine' and status = 'open';

-- 3. A repair waits for an officer's check before it is completed
alter table works drop constraint works_status_check;
alter table works add constraint works_status_check
  check (status in ('proposed','approved','in_progress','awaiting_check','completed','cancelled'));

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

-- 4. Repair requests from field staff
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
create trigger repair_requests_audit after insert or update on repair_requests
for each row execute function write_audit();

-- Who can do what
alter table repair_requests enable row level security;
create policy read_requests on repair_requests for select to authenticated
  using (can_see_asset(asset_id));
create policy add_requests on repair_requests for insert to authenticated
  with check (can_see_asset(asset_id) and requested_by = auth.uid());
create policy decide_requests on repair_requests for update to authenticated
  using (can_see_asset(asset_id) and my_role() in ('officer','admin') and status = 'requested')
  with check (can_see_asset(asset_id) and status in ('approved','rejected'));

revoke all on repair_requests from public, anon, authenticated, service_role;
grant select on repair_requests to authenticated, service_role;
grant insert (id, asset_id, inspection_id, description, severity)
  on repair_requests to authenticated, service_role;
grant update (status, decision_reason, work_id)
  on repair_requests to authenticated, service_role;

commit;
