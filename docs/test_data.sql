-- Three invented test assets. Run in the Supabase SQL Editor after schema.sql and after creating the users.
-- Safe to run again: it adds nothing that is already there.
set search_path = public, extensions;

do $$
declare
  home uuid;
  other uuid;
  staff uuid;
  road uuid;
  tank uuid;
  drain uuid;
begin
  select panchayat_id into home from profiles where panchayat_id is not null order by (role = 'officer') desc limit 1;
  if home is null then
    insert into panchayats (name, block) values ('Rajakkamangalam', 'Rajakkamangalam')
      on conflict (name, block) do update set name = excluded.name returning id into home;
  end if;
  insert into panchayats (name, block) values ('Test Panchayat', 'Thovalai')
    on conflict (name, block) do update set name = excluded.name returning id into other;
  select id into staff from profiles order by (role = 'field') desc limit 1;

  insert into assets (code, type, name, panchayat_id, condition, geometry, built_on, warranty_end, specs, verified)
  values ('KK-RJ-RD-01', 'road', 'Test main link road', home, 'poor',
          st_geomfromtext('LINESTRING(77.3685 8.1350, 77.3691 8.1355, 77.3698 8.1359)', 4326),
          current_date - 1069, current_date + 26, '{"Length": "1.8 km", "Surface": "Bituminous"}', true)
  on conflict (code) do nothing returning id into road;

  insert into assets (code, type, name, panchayat_id, condition, geometry, built_on, specs, verified)
  values ('KK-RJ-OT-01', 'tank', 'Test overhead tank', home, 'fair',
          st_geomfromtext('POINT(77.3702 8.1352)', 4326), current_date - 2900, '{"Capacity": "60,000 litres"}', true)
  on conflict (code) do nothing returning id into tank;

  insert into assets (code, type, name, panchayat_id, geometry)
  values ('KK-TH-DR-01', 'drain', 'Test drain in another panchayat', other,
          st_geomfromtext('LINESTRING(77.5000 8.2300, 77.5010 8.2306)', 4326))
  on conflict (code) do nothing returning id into drain;

  if road is not null then
    insert into works (asset_id, title, work_type, status, contractor, cost, start_date, end_date)
    values (road, 'Road laid', 'construction', 'completed', 'Test Contractor A', 4200000, current_date - 1150, current_date - 1069),
           (road, 'Pothole repair', 'repair', 'in_progress', 'Test Contractor A', 140000, current_date - 20, null);
    insert into inspections (asset_id, condition, notes, inspected_by, captured_at)
    values (road, 'poor', 'Potholes near the school.', staff, now() - interval '34 days');
    insert into old_records (panchayat_id, title, source, record_date)
    values (home, 'Measurement book extract', 'Scanned file', current_date - 1069);
  end if;
end $$;

-- One repair request to try, on the road. Added once.
insert into repair_requests (asset_id, inspection_id, description, severity, requested_by)
select a.id, i.id, 'Deep pothole near the school gate', 'poor', i.inspected_by
from assets a
join lateral (select id, inspected_by from inspections where asset_id = a.id order by captured_at desc limit 1) i on true
where a.code = 'KK-RJ-RD-01' and not exists (select 1 from repair_requests r where r.asset_id = a.id);

-- How many assets each user should see in the app
select p.name, p.role, p.district_wide, count(a.id) as should_see
from profiles p
left join panchayats mine on true
left join assets a on a.panchayat_id = mine.id and a.active
  and (p.district_wide or p.panchayat_id = mine.id
    or (p.role in ('officer', 'admin') and p.panchayat_id is null and p.block = mine.block))
group by p.id, p.name, p.role, p.district_wide
order by p.name;
