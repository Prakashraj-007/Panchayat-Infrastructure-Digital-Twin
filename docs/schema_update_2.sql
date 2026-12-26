-- Update 2: duplicate check, approving repair requests, staff names.
-- Only for a database made with schema.sql before this update. Run once in the Supabase SQL Editor,
-- after schema_update_1.sql. New projects do not need it: schema.sql already includes these changes.
begin;
set local search_path = public, extensions;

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

commit;
