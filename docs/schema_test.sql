-- Role tests for docs/schema.sql. Run in the Supabase SQL Editor AFTER schema.sql.
-- Everything is rolled back. A failed check stops the script with its message.
begin;
set local search_path = public, extensions;
insert into auth.users (id) values ('00000000-0000-0000-0000-0000000000f1'),('00000000-0000-0000-0000-000000000001'),('00000000-0000-0000-0000-0000000000b1'),('00000000-0000-0000-0000-0000000000d1'),('00000000-0000-0000-0000-0000000000a1'),('00000000-0000-0000-0000-0000000000e1'),('00000000-0000-0000-0000-0000000000c1'),('00000000-0000-0000-0000-000000000091'),('00000000-0000-0000-0000-000000000081');
insert into panchayats (id, name, block) values
  ('10000000-0000-0000-0000-000000000001', 'Test P1', 'Test Block A'), ('10000000-0000-0000-0000-000000000002', 'Test P2', 'Test Block A'), ('10000000-0000-0000-0000-000000000003', 'Test P3', 'Test Block B');
insert into profiles (id, name, role, panchayat_id, block, district_wide) values
  ('00000000-0000-0000-0000-0000000000f1', 'Field', 'field', '10000000-0000-0000-0000-000000000001', null, false),
  ('00000000-0000-0000-0000-000000000001', 'Panchayat officer', 'officer', '10000000-0000-0000-0000-000000000001', null, false),
  ('00000000-0000-0000-0000-0000000000b1', 'Block officer', 'officer', null, 'Test Block A', false),
  ('00000000-0000-0000-0000-0000000000d1', 'District officer', 'officer', null, null, true),
  ('00000000-0000-0000-0000-0000000000a1', 'District admin', 'admin', null, null, true),
  ('00000000-0000-0000-0000-0000000000e1', 'Officer with no area', 'officer', null, null, false),
  ('00000000-0000-0000-0000-0000000000c1', 'Other field', 'field', '10000000-0000-0000-0000-000000000003', null, false),
  ('00000000-0000-0000-0000-000000000091', 'Panchayat admin', 'admin', '10000000-0000-0000-0000-000000000001', null, false);
insert into profiles (id, name, role, panchayat_id) values ('00000000-0000-0000-0000-000000000081', 'Second field', 'field', '10000000-0000-0000-0000-000000000001');
insert into assets (id, code, type, name, panchayat_id, geometry) values
  ('20000000-0000-0000-0000-000000000001', 'T-1', 'road', 'Road', '10000000-0000-0000-0000-000000000001', st_setsrid(st_makepoint(77.3691, 8.1355), 4326)),
  ('20000000-0000-0000-0000-000000000002', 'T-2', 'tank', 'Tank', '10000000-0000-0000-0000-000000000002', st_setsrid(st_makepoint(77.3939, 8.1492), 4326)),
  ('20000000-0000-0000-0000-000000000003', 'T-3', 'pond', 'Pond', '10000000-0000-0000-0000-000000000003', st_setsrid(st_makepoint(77.5061, 8.2336), 4326));

-- === anon: no access at all ===
set local role anon;
do $$ begin
  perform 1 from public.panchayats;
  raise exception 'NOT BLOCKED: anon read panchayats';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.profiles;
  raise exception 'NOT BLOCKED: anon read profiles';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.assets;
  raise exception 'NOT BLOCKED: anon read assets';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.assets_geo;
  raise exception 'NOT BLOCKED: anon read assets_geo';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.inspections;
  raise exception 'NOT BLOCKED: anon read inspections';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.photos;
  raise exception 'NOT BLOCKED: anon read photos';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.works;
  raise exception 'NOT BLOCKED: anon read works';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.flood_events;
  raise exception 'NOT BLOCKED: anon read flood_events';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.ai_results;
  raise exception 'NOT BLOCKED: anon read ai_results';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.audit_log;
  raise exception 'NOT BLOCKED: anon read audit_log';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.tasks;
  raise exception 'NOT BLOCKED: anon read tasks';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform 1 from public.old_records;
  raise exception 'NOT BLOCKED: anon read old_records';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform public.app_role();
  raise exception 'NOT BLOCKED: anon ran app_role';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform public.nearby_assets(8.1, 77.3);
  raise exception 'NOT BLOCKED: anon ran nearby_assets';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  perform public.can_see(gen_random_uuid());
  raise exception 'NOT BLOCKED: anon ran can_see';
exception when insufficient_privilege then null;
end $$;

-- === field ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from nearby_assets(8.1355, 77.3691)) = 1), 'field finds only own assets nearby'; end $$;
do $$ begin assert (app_role() = 'field'), 'app role should be field'; end $$;
do $$ begin assert ((select count(*) from assets) = 1), 'field sees only own panchayat'; end $$;
do $$ begin assert ((select count(*) from assets_geo) = 1), 'map view follows the same rule'; end $$;
do $$ begin assert ((select count(*) from profiles) = 1), 'field sees only own profile'; end $$;
do $$ begin assert ((select count(*) from audit_log) = 0), 'field cannot read audit log'; end $$;
do $$ begin
  delete from assets where id = '20000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: field delete';
exception when insufficient_privilege then null;
end $$;
do $$ declare n int; begin
  update assets set name = 'x' where id = '20000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'field edited an asset';
end $$;
do $$ declare n int; begin
  update profiles set district_wide = false where id = '00000000-0000-0000-0000-0000000000f1';
  get diagnostics n = row_count;
  assert n = 0, 'field edited a profile';
end $$;
do $$ begin
  insert into assets (code,type,name,panchayat_id,geometry,condition) values ('T-9','drain','d','10000000-0000-0000-0000-000000000001',st_setsrid(st_makepoint(77,8),4326),'good');
  raise exception 'NOT BLOCKED: field set a condition on a new asset';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into works (asset_id, title, work_type) values ('20000000-0000-0000-0000-000000000001', 't', 'repair');
  raise exception 'NOT BLOCKED: field added a work';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into assets (code,type,name,panchayat_id,geometry) values ('T-8','drain','d','10000000-0000-0000-0000-000000000003',st_setsrid(st_makepoint(77,8),4326));
  raise exception 'NOT BLOCKED: field added outside own area';
exception when insufficient_privilege then null;
end $$;
insert into inspections (id, asset_id, condition, captured_at) values ('30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'poor', now() - interval '3 days');
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') is null), 'an inspection without a photo must not set the condition'; end $$;
insert into photos (id, asset_id, inspection_id, path, lat, lng, captured_at, file_hash) values ('40000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001/1.jpg', 8.1355, 77.3691, now() - interval '3 days', 'h1');
do $$ begin assert ((select trust_score from photos where id = '40000000-0000-0000-0000-000000000001') = 100), 'an old photo keeps full score'; end $$;
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'poor'), 'score 70+ sets the condition'; end $$;
insert into inspections (id, asset_id, condition, captured_at) values ('30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'critical', now() - interval '2 days');
insert into photos (id, asset_id, inspection_id, path, lat, lng, captured_at, file_hash) values ('40000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001/2.jpg', 8.2, 77.3691, now(), 'h2');
do $$ begin assert ((select trust_score from photos where id = '40000000-0000-0000-0000-000000000002') = 60), 'far photo scores 60'; end $$;
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'poor'), 'low score must not change the condition'; end $$;
do $$ begin
  update photos set trust_score = 100;
  raise exception 'NOT BLOCKED: field changed a score';
exception when insufficient_privilege then null;
end $$;
do $$ declare n int; begin
  update photos set review_status = 'accepted', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000002';
  get diagnostics n = row_count;
  assert n = 0, 'field approved a photo';
end $$;
do $$ begin
  insert into photos (id, asset_id, inspection_id, path, lat, lng, captured_at, file_hash, review_status) values ('40000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001/9.jpg', 8.1355, 77.3691, now(), 'h9', 'accepted');
  raise exception 'NOT BLOCKED: field inserted an approved photo';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into photos (id, asset_id, inspection_id, path, lat, lng, captured_at, file_hash) values ('40000000-0000-0000-0000-000000000008', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000003/8.jpg', 8.1355, 77.3691, now(), 'h8');
  raise exception 'NOT BLOCKED: photo path in another asset folder';
exception when check_violation then null;
end $$;
insert into inspections (id, asset_id, condition, captured_at) values ('30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'good', now() + interval '30 days');
insert into photos (id, asset_id, inspection_id, path, lat, lng, captured_at, file_hash) values ('40000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001/3.jpg', 8.1355, 77.3691, now() + interval '30 days', 'h3');
do $$ begin assert ((select future_dated from inspections where id = '30000000-0000-0000-0000-000000000003')), 'future inspection is flagged'; end $$;
do $$ begin assert ((select trust_reasons @> array['Captured time is in the future'] from photos where id = '40000000-0000-0000-0000-000000000003')), 'future photo is flagged'; end $$;
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'poor'), 'future inspection must not set the condition'; end $$;
insert into inspections (id, asset_id, condition, captured_at) values ('30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', 'good', now() - interval '10 days');
insert into photos (id, asset_id, inspection_id, path, lat, lng, captured_at, file_hash) values ('40000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000004', '20000000-0000-0000-0000-000000000001/4.jpg', 8.1355, 77.3691, now(), 'h4');
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'poor'), 'a late older inspection must not override a newer one'; end $$;
insert into ai_results (id, photo_id, suggested) values ('50000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000001', 'poor');
update ai_results set confirmed = 'fair' where id = '50000000-0000-0000-0000-000000000001';
do $$ begin assert ((select confirmed from ai_results where id = '50000000-0000-0000-0000-000000000001') = 'fair'), 'field confirms AI on own photo'; end $$;
update ai_results set confirmed_detections = '[1]', notes = 'one missed' where id = '50000000-0000-0000-0000-000000000001';
do $$ begin assert ((select detections = '[]' and confirmed_detections = '[1]' from ai_results where id = '50000000-0000-0000-0000-000000000001')), 'original AI findings are kept'; end $$;
do $$ begin
  update ai_results set detections = '[2]' where id = '50000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: field rewrote AI findings';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update ai_results set suggested = 'good' where id = '50000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: field rewrote the AI suggestion';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into photos (asset_id, path, captured_at, file_hash, uploaded_by) values ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001/spoof.jpg', now(), 'hs', '00000000-0000-0000-0000-000000000001');
  raise exception 'NOT BLOCKED: field named another uploader';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into tasks (asset_id, kind, alert_date, reason) values ('20000000-0000-0000-0000-000000000001', 'rain', current_date, 'x');
  raise exception 'NOT BLOCKED: field created a task';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into old_records (panchayat_id, title, source) values ('10000000-0000-0000-0000-000000000001', 'x', 'y');
  raise exception 'NOT BLOCKED: field added an old record';
exception when insufficient_privilege then null;
end $$;
insert into flood_events (asset_id, flooded_on) values ('20000000-0000-0000-0000-000000000001', current_date);
insert into storage.objects (bucket_id, name) values ('photos', '20000000-0000-0000-0000-000000000001/1.jpg');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('photos', '20000000-0000-0000-0000-000000000003/1.jpg');
  raise exception 'NOT BLOCKED: field uploaded to another area';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('photos', 'loose.jpg');
  raise exception 'NOT BLOCKED: upload outside an asset folder';
exception when insufficient_privilege then null;
end $$;
do $$ begin assert ((select count(*) from storage.objects where bucket_id = 'photos') = 1), 'field reads own photo file'; end $$;
do $$ declare n int; begin
  update storage.objects set name = name || 'x' where bucket_id = 'photos';
  get diagnostics n = row_count;
  assert n = 0, 'photo file was changed';
end $$;

-- === second field user, same panchayat ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000081"}', true);
set local role authenticated;
do $$ declare n int; begin
  update ai_results set confirmed = 'good' where id = '50000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'confirmed AI on someone else photo';
end $$;
do $$ declare n int; begin
  update ai_results set notes = 'x' where id = '50000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'noted AI on someone else photo';
end $$;

-- === other ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from nearby_assets(8.1355, 77.3691)) = 1), 'other area finds only its own asset'; end $$;
do $$ begin assert ((select count(*) from photos) = 0), 'other area sees no photos'; end $$;
do $$ begin assert ((select count(*) from storage.objects where bucket_id = 'photos') = 0), 'other area sees no photo files'; end $$;

-- === officer ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
do $$ begin
  update photos set review_status = 'accepted' where id = '40000000-0000-0000-0000-000000000002';
  raise exception 'NOT BLOCKED: review without a reason';
exception when check_violation then null;
end $$;
update assets set specs = '{"height_m": 12}' where id = '20000000-0000-0000-0000-000000000001';
do $$ begin assert ((select specs ->> 'height_m' from assets_geo where id = '20000000-0000-0000-0000-000000000001') = '12'), 'specs saved and shown in the map view'; end $$;
do $$ begin
  insert into works (asset_id, title, work_type) values ('20000000-0000-0000-0000-000000000001', 't', 'gold plating');
  raise exception 'NOT BLOCKED: unknown work type';
exception when check_violation then null;
end $$;
insert into inspections (id, asset_id, condition, captured_at) values ('30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', 'good', now());
insert into photos (id, asset_id, inspection_id, path, captured_at, file_hash) values ('40000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', '20000000-0000-0000-0000-000000000001/5.jpg', now(), 'h5');
do $$ begin assert ((select uploaded_by from photos where id = '40000000-0000-0000-0000-000000000005') = auth.uid()), 'uploader is recorded'; end $$;
do $$ declare n int; begin
  update photos set review_status = 'accepted', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000005';
  get diagnostics n = row_count;
  assert n = 0, 'officer approved own photo';
end $$;
do $$ declare n int; begin
  update photos set review_status = 'rejected', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000005';
  get diagnostics n = row_count;
  assert n = 0, 'officer reviewed own photo';
end $$;
do $$ begin assert (app_role() = 'panchayat'), 'app role should be panchayat'; end $$;
update photos set review_status = 'accepted', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000003';
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'poor'), 'approval must not let a future inspection override'; end $$;
do $$ begin assert ((select count(*) from assets) = 1), 'panchayat officer sees one panchayat'; end $$;
update photos set review_status = 'accepted', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000002';
do $$ begin assert ((select reviewed_by from photos where id = '40000000-0000-0000-0000-000000000002') = auth.uid()), 'reviewer is recorded'; end $$;
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'critical'), 'officer approval sets the condition'; end $$;
update photos set review_status = 'rejected', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000002';
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'poor'), 'rejecting falls back to the previous accepted inspection'; end $$;
update photos set review_status = 'rejected', review_reason = 'test' where id in ('40000000-0000-0000-0000-000000000001', '40000000-0000-0000-0000-000000000004');
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') is null), 'nothing accepted means not inspected'; end $$;
update ai_results set confirmed = 'poor' where id = '50000000-0000-0000-0000-000000000001';
do $$ begin assert ((select confirmed from ai_results where id = '50000000-0000-0000-0000-000000000001') = 'poor'), 'officer confirms AI result'; end $$;
do $$ begin
  update ai_results set suggested = 'good' where id = '50000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: officer rewrote the AI suggestion';
exception when insufficient_privilege then null;
end $$;
insert into works (asset_id, title, work_type, warranty_end, decision_reason) values ('20000000-0000-0000-0000-000000000001', 't', 'other', current_date + 365, 'test');
insert into works (id, asset_id, title, work_type, warranty_end) values ('80000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'Resurfacing', 'resurfacing', current_date + 30), ('80000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'Culvert', 'repair', current_date + 40);
insert into tasks (id, asset_id, kind, work_id, reason, due_on) values ('60000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', 'warranty', '80000000-0000-0000-0000-000000000001', 'Warranty ends soon', current_date + 7);
insert into tasks (asset_id, kind, work_id, reason) values ('20000000-0000-0000-0000-000000000001', 'warranty', '80000000-0000-0000-0000-000000000002', 'Second work on the same asset');
do $$ begin
  insert into tasks (asset_id, kind, work_id, reason) values ('20000000-0000-0000-0000-000000000001', 'warranty', '80000000-0000-0000-0000-000000000001', 'again');
  raise exception 'NOT BLOCKED: duplicate warranty task';
exception when unique_violation then null;
end $$;
do $$ begin
  insert into tasks (asset_id, kind, reason) values ('20000000-0000-0000-0000-000000000001', 'warranty', 'x');
  raise exception 'NOT BLOCKED: warranty task without a work';
exception when check_violation then null;
end $$;
insert into tasks (id, asset_id, kind, alert_date, reason, assigned_to) values ('60000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', 'rain', current_date, 'Heavy rain', '00000000-0000-0000-0000-000000000081');
do $$ begin
  insert into tasks (asset_id, kind, alert_date, reason) values ('20000000-0000-0000-0000-000000000001', 'rain', current_date, 'x');
  raise exception 'NOT BLOCKED: duplicate rain task';
exception when unique_violation then null;
end $$;
do $$ begin
  insert into tasks (asset_id, kind, reason) values ('20000000-0000-0000-0000-000000000001', 'rain', 'x');
  raise exception 'NOT BLOCKED: rain task without a date';
exception when check_violation then null;
end $$;
do $$ begin
  insert into tasks (asset_id, kind, alert_date, reason) values ('20000000-0000-0000-0000-000000000003', 'rain', current_date, 'x');
  raise exception 'NOT BLOCKED: task outside own area';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update tasks set status = 'done' where id = '60000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: task done without an inspection';
exception when check_violation then null;
end $$;
insert into old_records (id, panchayat_id, title, source, storage_path) values ('70000000-0000-0000-0000-000000000001', '10000000-0000-0000-0000-000000000001', 'Old road entry', 'Register page 14', '10000000-0000-0000-0000-000000000001/page14.pdf');
do $$ begin
  insert into old_records (panchayat_id, title, source) values ('10000000-0000-0000-0000-000000000003', 'x', 'y');
  raise exception 'NOT BLOCKED: old record outside own area';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into old_records (panchayat_id, title, source, storage_path) values ('10000000-0000-0000-0000-000000000001', 'x', 'y', '10000000-0000-0000-0000-000000000003/a.pdf');
  raise exception 'NOT BLOCKED: record pointing at another panchayat file';
exception when insufficient_privilege then null;
end $$;
insert into storage.objects (bucket_id, name) values ('records', '10000000-0000-0000-0000-000000000001/page14.pdf');
do $$ begin
  insert into storage.objects (bucket_id, name) values ('records', '10000000-0000-0000-0000-000000000003/a.pdf');
  raise exception 'NOT BLOCKED: scan uploaded to another panchayat';
exception when insufficient_privilege then null;
end $$;

-- === block ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from nearby_assets(8.1355, 77.3691)) = 2), 'block finds block assets nearby'; end $$;
do $$ begin assert (app_role() = 'block'), 'app role should be block'; end $$;
do $$ begin assert ((select count(*) from assets) = 2), 'block officer sees both panchayats in the block'; end $$;
do $$ declare n int; begin
  update assets set name = 'x' where id = '20000000-0000-0000-0000-000000000003';
  get diagnostics n = row_count;
  assert n = 0, 'block officer edited outside the block';
end $$;
update photos set review_status = 'accepted', review_reason = 'test' where id = '40000000-0000-0000-0000-000000000005';
do $$ begin assert ((select reviewed_by from photos where id = '40000000-0000-0000-0000-000000000005') = auth.uid()), 'another officer can approve'; end $$;
do $$ begin assert ((select condition from assets where id = '20000000-0000-0000-0000-000000000001') = 'good'), 'that approval sets the condition'; end $$;

-- === district ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000d1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from nearby_assets(8.1355, 77.3691)) = 3), 'district finds all assets nearby'; end $$;
do $$ begin assert ((select id from nearby_assets(8.1355, 77.3691) limit 1) = '20000000-0000-0000-0000-000000000001' and (select distance_m from nearby_assets(8.1355, 77.3691, 1)) < 1), 'nearest comes first'; end $$;
do $$ begin assert ((select count(*) from nearby_assets(8.1355, 77.3691, 2)) = 2), 'limit is applied'; end $$;
do $$ begin assert (app_role() = 'district'), 'app role should be district'; end $$;
do $$ begin assert ((select count(*) from assets) = 3), 'district officer sees everything'; end $$;
do $$ begin assert ((select count(*) from audit_log) = 0), 'officer cannot read audit log'; end $$;
do $$ begin
  insert into profiles (id, name) values ('00000000-0000-0000-0000-0000000000e1', 'x');
  raise exception 'NOT BLOCKED: officer added a profile';
exception when insufficient_privilege then null;
end $$;

-- === nobody ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000e1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from nearby_assets(8.1355, 77.3691)) = 0), 'no area finds nothing nearby'; end $$;
do $$ begin assert (app_role() is null), 'app role should be None'; end $$;
do $$ begin assert ((select count(*) from assets) = 0), 'empty area fields give no access'; end $$;

-- === padmin ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000091"}', true);
set local role authenticated;
do $$ begin assert (app_role() is null), 'app role should be None'; end $$;
do $$ begin assert ((select count(*) from assets) = 1), 'admin without the district flag stays local'; end $$;
do $$ declare n int; begin
  update profiles set panchayat_id = null, district_wide = true where id = auth.uid();
  get diagnostics n = row_count;
  assert n = 0, 'panchayat admin gave itself district access';
end $$;
do $$ begin assert ((select count(*) from audit_log) = 0), 'panchayat admin cannot read audit log'; end $$;

-- === admin ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000a1"}', true);
set local role authenticated;
do $$ begin assert (app_role() = 'district'), 'app role should be district'; end $$;
do $$ begin assert ((select count(*) from assets) = 3), 'district admin sees everything'; end $$;
do $$ begin assert ((select count(*) from profiles) = 9), 'district admin sees all profiles'; end $$;
do $$ begin assert ((select count(*) from audit_log) > 0), 'district admin reads audit log'; end $$;
do $$ begin
  delete from audit_log;
  raise exception 'NOT BLOCKED: admin deleted audit rows';
exception when insufficient_privilege then null;
end $$;

-- === service_role: trusted server key, skips row rules but not grants ===
-- === tasks and old records ===
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from tasks) = 3), 'field sees tasks in own panchayat'; end $$;
do $$ begin assert ((select count(*) from old_records) = 1), 'field reads old records'; end $$;
do $$ declare n int; begin
  update tasks set status = 'done', inspection_id = '30000000-0000-0000-0000-000000000005', outcome = 'fine' where id = '60000000-0000-0000-0000-000000000002';
  get diagnostics n = row_count;
  assert n = 0, 'field completed a task assigned to another';
end $$;
do $$ begin
  update tasks set status = 'cancelled' where id = '60000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: field cancelled a task';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update tasks set due_on = current_date + 99 where id = '60000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: field moved a due date';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update tasks set reason = 'x' where id = '60000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: field rewrote a task';
exception when insufficient_privilege then null;
end $$;
do $$ declare n int; begin
  update old_records set asset_id = '20000000-0000-0000-0000-000000000001' where id = '70000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'field mapped an old record';
end $$;
do $$ declare n int; begin
  update old_records set title = 'x' where id = '70000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'field edited an old record';
end $$;
do $$ begin assert ((select count(*) from storage.objects where bucket_id = 'records') = 1), 'field reads scans in own panchayat'; end $$;
do $$ begin
  insert into storage.objects (bucket_id, name) values ('records', '10000000-0000-0000-0000-000000000001/f.pdf');
  raise exception 'NOT BLOCKED: field uploaded a scan';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update tasks set status = 'done', inspection_id = '30000000-0000-0000-0000-000000000001' where id = '60000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: warranty task done with only a rejected photo';
exception when check_violation then null;
end $$;
update tasks set status = 'done', inspection_id = '30000000-0000-0000-0000-000000000005' where id = '60000000-0000-0000-0000-000000000001';
do $$ begin assert ((select completed_at is not null from tasks where id = '60000000-0000-0000-0000-000000000001')), 'completion time is set'; end $$;
do $$ declare n int; begin
  update tasks set status = 'done' where id = '60000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'field changed a finished task';
end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000081"}', true);
set local role authenticated;
insert into inspections (id, asset_id, condition, checklist, captured_at) values ('30000000-0000-0000-0000-000000000006', '20000000-0000-0000-0000-000000000001', 'fair', '{"culvert": true}', now());
update tasks set inspection_id = '30000000-0000-0000-0000-000000000006' where id = '60000000-0000-0000-0000-000000000002';
do $$ begin assert ((select status = 'open' and inspection_id is not null from tasks where id = '60000000-0000-0000-0000-000000000002')), 'checklist saved before the rain'; end $$;
do $$ begin
  update tasks set status = 'done' where id = '60000000-0000-0000-0000-000000000002';
  raise exception 'NOT BLOCKED: rain task done without an outcome';
exception when check_violation then null;
end $$;
update tasks set status = 'done', outcome = 'blocked' where id = '60000000-0000-0000-0000-000000000002';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
do $$ begin
  insert into tasks (asset_id, kind, work_id, reason) values ('20000000-0000-0000-0000-000000000001', 'warranty', '80000000-0000-0000-0000-000000000001', 'again');
  raise exception 'NOT BLOCKED: finished task recreated';
exception when unique_violation then null;
end $$;
update tasks set status = 'cancelled' where asset_id = '20000000-0000-0000-0000-000000000001' and work_id = '80000000-0000-0000-0000-000000000002';
do $$ begin
  insert into tasks (asset_id, kind, work_id, reason) values ('20000000-0000-0000-0000-000000000001', 'warranty', '80000000-0000-0000-0000-000000000002', 'again');
  raise exception 'NOT BLOCKED: cancelled task recreated';
exception when unique_violation then null;
end $$;
insert into tasks (asset_id, kind, alert_date, reason) values ('20000000-0000-0000-0000-000000000001', 'rain', current_date + 1, 'Next alert');
do $$ begin
  update old_records set asset_id = '20000000-0000-0000-0000-000000000002' where id = '70000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: mapped to another panchayat';
exception when insufficient_privilege or foreign_key_violation then null;
end $$;
update old_records set asset_id = '20000000-0000-0000-0000-000000000001' where id = '70000000-0000-0000-0000-000000000001';
do $$ begin assert ((select linked_by = auth.uid() and linked_at is not null from old_records where id = '70000000-0000-0000-0000-000000000001')), 'mapper is recorded'; end $$;
update old_records set title = 'Old road entry, corrected', source = 'Register page 15', record_date = current_date, details = '{}' where id = '70000000-0000-0000-0000-000000000001';
do $$ begin assert ((select title like '%corrected' and linked_by = auth.uid() from old_records where id = '70000000-0000-0000-0000-000000000001')), 'officer corrects an entry'; end $$;
do $$ begin
  update old_records set panchayat_id = '10000000-0000-0000-0000-000000000003' where id = '70000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: moved a record to another panchayat';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update old_records set storage_path = 'x' where id = '70000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: changed the scan of a record';
exception when insufficient_privilege then null;
end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from tasks) = 0 and (select count(*) from old_records) = 0), 'other area sees no tasks or old records'; end $$;
do $$ begin assert ((select count(*) from storage.objects where bucket_id = 'records') = 0), 'other area sees no scans'; end $$;
reset role;
select set_config('request.jwt.claims', '', true);
set local role service_role;
do $$ begin assert ((select count(*) from assets) = 3), 'service role reads all'; end $$;
do $$ begin
  delete from assets;
  raise exception 'NOT BLOCKED: service role delete';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update photos set review_status = 'accepted', review_reason = 'test';
  raise exception 'NOT BLOCKED: service role approved a photo';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  update audit_log set action = action;
  raise exception 'NOT BLOCKED: service role changed audit log';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into photos (asset_id, path, captured_at, file_hash) values ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001/srv.jpg', now(), 'hv');
  raise exception 'NOT BLOCKED: server upload with no uploader';
exception when not_null_violation then null;
end $$;
insert into photos (asset_id, path, captured_at, file_hash, uploaded_by) values ('20000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001/srv2.jpg', now(), 'hv2', '00000000-0000-0000-0000-0000000000f1');
insert into tasks (asset_id, kind, alert_date, reason) values ('20000000-0000-0000-0000-000000000002', 'rain', current_date, 'Server rain list');
update panchayats set boundary = st_multi(st_makeenvelope(77.3, 8.1, 77.4, 8.2, 4326)) where id = '10000000-0000-0000-0000-000000000001';
insert into old_records (id, panchayat_id, title, source) values ('70000000-0000-0000-0000-000000000003', '10000000-0000-0000-0000-000000000003', 'Imported', 'Spreadsheet row 2');
do $$ begin
  delete from tasks;
  raise exception 'NOT BLOCKED: service role deleted tasks';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  delete from old_records;
  raise exception 'NOT BLOCKED: service role deleted records';
exception when insufficient_privilege then null;
end $$;

-- === repair requests, routine tasks and checking a repair ===
reset role;
set local role anon;
do $$ begin
  perform 1 from public.repair_requests;
  raise exception 'NOT BLOCKED: anon read repair requests';
exception when insufficient_privilege then null;
end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
insert into repair_requests (id, asset_id, inspection_id, description, severity) values ('90000000-0000-0000-0000-000000000001', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', 'Pothole', 'poor');
insert into repair_requests (id, asset_id, inspection_id, description, severity) values ('90000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', 'Pothole', 'poor');
do $$ begin assert ((select requested_by = auth.uid() and status = 'requested' from repair_requests where id = '90000000-0000-0000-0000-000000000001')), 'requester is recorded'; end $$;
do $$ begin
  insert into repair_requests (asset_id, inspection_id, description, severity, status) values ('20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', 'x', 'poor', 'approved');
  raise exception 'NOT BLOCKED: field chose the status of a request';
exception when insufficient_privilege then null;
end $$;
do $$ begin
  insert into repair_requests (asset_id, inspection_id, description, severity) values ('20000000-0000-0000-0000-000000000002', '30000000-0000-0000-0000-000000000005', 'x', 'poor');
  raise exception 'NOT BLOCKED: request for another panchayat';
exception when insufficient_privilege or foreign_key_violation then null;
end $$;
do $$ declare n int; begin
  update repair_requests set status = 'rejected', decision_reason = 'x' where id = '90000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'field decided a request';
end $$;
do $$ declare n int; begin
  update assets set inspection_every_days = 5 where id = '20000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'field changed the inspection interval';
end $$;
do $$ begin
  insert into tasks (asset_id, kind, reason) values ('20000000-0000-0000-0000-000000000001', 'routine', 'x');
  raise exception 'NOT BLOCKED: field created a task';
exception when insufficient_privilege then null;
end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from repair_requests) = 0), 'other area sees no requests'; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
update assets set inspection_every_days = 28 where id = '20000000-0000-0000-0000-000000000001';
do $$ begin assert ((select inspection_every_days from assets where id = '20000000-0000-0000-0000-000000000001') = 28), 'officer sets the interval'; end $$;
do $$ begin
  update assets set inspection_every_days = 0 where id = '20000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: interval of zero days';
exception when check_violation then null;
end $$;
do $$ begin
  update repair_requests set status = 'rejected' where id = '90000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: rejected without a reason';
exception when check_violation then null;
end $$;
do $$ begin
  update repair_requests set status = 'approved' where id = '90000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: approved without a work';
exception when check_violation then null;
end $$;
do $$ begin
  update repair_requests set description = 'x' where id = '90000000-0000-0000-0000-000000000001';
  raise exception 'NOT BLOCKED: officer rewrote a request';
exception when insufficient_privilege then null;
end $$;
insert into works (id, asset_id, title, work_type, status) values ('80000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', 'Pothole', 'repair', 'approved');
update repair_requests set status = 'approved', work_id = '80000000-0000-0000-0000-000000000003' where id = '90000000-0000-0000-0000-000000000001';
update repair_requests set status = 'rejected', decision_reason = 'Not needed' where id = '90000000-0000-0000-0000-000000000002';
do $$ begin assert ((select decided_by = auth.uid() and decided_at is not null from repair_requests where id = '90000000-0000-0000-0000-000000000001')), 'decider is recorded'; end $$;
do $$ declare n int; begin
  update repair_requests set status = 'rejected', work_id = null, decision_reason = 'x' where id = '90000000-0000-0000-0000-000000000001';
  get diagnostics n = row_count;
  assert n = 0, 'a decision was changed';
end $$;
insert into tasks (id, asset_id, kind, reason) values ('60000000-0000-0000-0000-000000000009', '20000000-0000-0000-0000-000000000001', 'routine', 'Due');
do $$ begin
  insert into tasks (asset_id, kind, reason) values ('20000000-0000-0000-0000-000000000001', 'routine', 'again');
  raise exception 'NOT BLOCKED: second open routine task';
exception when unique_violation then null;
end $$;
update tasks set status = 'done', inspection_id = '30000000-0000-0000-0000-000000000005' where id = '60000000-0000-0000-0000-000000000009';
insert into tasks (asset_id, kind, reason) values ('20000000-0000-0000-0000-000000000001', 'routine', 'Next one');
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
insert into photos (asset_id, work_id, stage, path, captured_at, file_hash) values ('20000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000003', 'after', '20000000-0000-0000-0000-000000000001/w1.jpg', now(), 'hw1');
do $$ begin assert ((select status from works where id = '80000000-0000-0000-0000-000000000003') = 'approved'), 'a photo must not move work that has not started'; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
update works set status = 'in_progress' where id = '80000000-0000-0000-0000-000000000003';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
insert into photos (asset_id, work_id, stage, path, captured_at, file_hash) values ('20000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000003', 'before', '20000000-0000-0000-0000-000000000001/w2.jpg', now(), 'hw2');
do $$ begin assert ((select status from works where id = '80000000-0000-0000-0000-000000000003') = 'in_progress'), 'a before photo must not move the work'; end $$;
insert into photos (asset_id, work_id, stage, path, captured_at, file_hash) values ('20000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000003', 'after', '20000000-0000-0000-0000-000000000001/w3.jpg', now(), 'hw3');
do $$ begin assert ((select status from works where id = '80000000-0000-0000-0000-000000000003') = 'awaiting_check'), 'an after photo sends the work for checking'; end $$;
do $$ declare n int; begin
  update works set status = 'completed' where id = '80000000-0000-0000-0000-000000000003';
  get diagnostics n = row_count;
  assert n = 0, 'field completed a work';
end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
update works set status = 'completed' where id = '80000000-0000-0000-0000-000000000003';
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
insert into photos (asset_id, work_id, stage, path, captured_at, file_hash) values ('20000000-0000-0000-0000-000000000001', '80000000-0000-0000-0000-000000000003', 'after', '20000000-0000-0000-0000-000000000001/w4.jpg', now(), 'hw4');
do $$ begin assert ((select status from works where id = '80000000-0000-0000-0000-000000000003') = 'completed'), 'a late photo must not reopen the work'; end $$;

-- === duplicate check, approving a request, staff names ===
reset role;
set local role anon;
do $$ begin
  perform * from public.staff_names();
  raise exception 'NOT BLOCKED: anon read staff names';
exception when insufficient_privilege then null;
end $$;
reset role;
-- A road in P2 with two segments, and a drain 5 m from the road. All far from the other test assets.
insert into assets (id, code, type, name, panchayat_id, parent_id, geometry, warranty_end) values
  ('20000000-0000-0000-0000-0000000000a0', 'T-R', 'road', 'Long road', '10000000-0000-0000-0000-000000000002', null, st_geomfromtext('LINESTRING(77.45 8.2, 77.454 8.2)', 4326), null),
  ('20000000-0000-0000-0000-0000000000a1', 'T-R1', 'road', 'Segment 1', '10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-0000000000a0', st_geomfromtext('LINESTRING(77.45 8.2, 77.452 8.2)', 4326), null),
  ('20000000-0000-0000-0000-0000000000a2', 'T-R2', 'road', 'Segment 2', '10000000-0000-0000-0000-000000000002', '20000000-0000-0000-0000-0000000000a0', st_geomfromtext('LINESTRING(77.452 8.2, 77.454 8.2)', 4326), null),
  ('20000000-0000-0000-0000-0000000000a3', 'T-D', 'drain', 'Side drain', '10000000-0000-0000-0000-000000000002', null, st_geomfromtext('LINESTRING(77.45 8.200045, 77.452 8.200045)', 4326), current_date + 10);
insert into works (id, asset_id, title, work_type, status, start_date, end_date, warranty_end) values
  ('80000000-0000-0000-0000-0000000000a1', '20000000-0000-0000-0000-0000000000a1', 'Recent repair', 'repair', 'completed', current_date - 110, current_date - 100, null),
  ('80000000-0000-0000-0000-0000000000a2', '20000000-0000-0000-0000-0000000000a1', 'Old painting', 'painting', 'completed', current_date - 1010, current_date - 1000, null),
  ('80000000-0000-0000-0000-0000000000a3', '20000000-0000-0000-0000-0000000000a1', 'Old but under warranty', 'resurfacing', 'completed', current_date - 1010, current_date - 1000, current_date + 30),
  ('80000000-0000-0000-0000-0000000000a4', '20000000-0000-0000-0000-0000000000a1', 'Cancelled', 'repair', 'cancelled', current_date, null, null);
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000b1"}', true);
set local role authenticated;
do $$ begin assert ((select array_agg(title order by title) from work_overlaps('20000000-0000-0000-0000-0000000000a1', 'painting')) = array['Old but under warranty','Recent repair']), 'same asset: recent work of any type and active warranty'; end $$;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a0', 'repair') where work_id = '80000000-0000-0000-0000-0000000000a1' and same_asset) = 1), 'a road finds work on its segment'; end $$;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a2', 'repair')) = 0), 'the next segment is not a duplicate'; end $$;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a3', 'repair') where work_id = '80000000-0000-0000-0000-0000000000a1' and not same_asset and distance_m between 1 and 10) = 1), 'same type within 10 m'; end $$;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a3', 'desilting') where work_id is not null) = 0), 'a different type nearby is not flagged'; end $$;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a3', 'desilting') where work_id is null) = 1), 'an asset warranty is flagged'; end $$;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a1', 'repair', current_date + 900)) = 0), 'too long after the last work'; end $$;
insert into works (id, asset_id, title, work_type, status) values ('80000000-0000-0000-0000-0000000000a5', '20000000-0000-0000-0000-0000000000a1', 'Open one', 'repair', 'approved'), ('80000000-0000-0000-0000-0000000000a6', '20000000-0000-0000-0000-0000000000a1', 'Open two', 'repair', 'approved');
do $$ begin assert ((select count(*) from open_work_overlaps() where for_title like 'Open%' and title like 'Open%') = 1), 'a pair of open works is listed once'; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000c1"}', true);
set local role authenticated;
do $$ begin assert ((select count(*) from work_overlaps('20000000-0000-0000-0000-0000000000a1', 'repair')) = 0), 'other area sees no overlaps'; end $$;
do $$ begin assert ((select count(*) from staff_names() where id = '00000000-0000-0000-0000-0000000000f1') = 0), 'other area sees no names'; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-0000000000f1"}', true);
set local role authenticated;
insert into repair_requests (id, asset_id, inspection_id, description, severity) values ('90000000-0000-0000-0000-000000000003', '20000000-0000-0000-0000-000000000001', '30000000-0000-0000-0000-000000000005', 'Pothole', 'poor');
do $$ begin
  perform approve_request('90000000-0000-0000-0000-000000000003', 'x', 'repair', null, 1, current_date);
  raise exception 'NOT BLOCKED: field approved a request' using errcode = 'triggered_action_exception';
exception when raise_exception or insufficient_privilege then null;
end $$;
reset role;
do $$ begin assert ((select status from repair_requests where id = '90000000-0000-0000-0000-000000000003') = 'requested'), 'the request must still wait'; end $$;
reset role;
select set_config('request.jwt.claims', '{"sub":"00000000-0000-0000-0000-000000000001"}', true);
set local role authenticated;
do $$ begin assert ((select name from staff_names('20000000-0000-0000-0000-000000000001') where id = '00000000-0000-0000-0000-0000000000f1') = 'Field'), 'officer sees the staff name'; end $$;
do $$ begin
  perform approve_request('90000000-0000-0000-0000-000000000003', 'x', 'nonsense', null, 1, current_date);
  raise exception 'NOT BLOCKED: wrong work type';
exception when check_violation then null;
end $$;
do $$ declare w uuid; begin
  w := approve_request('90000000-0000-0000-0000-000000000003', 'Fix pothole', 'repair', 'C', 5000, current_date, 'Different spot');
  assert (select status = 'approved' and decision_reason = 'Different spot' from works where id = w), 'approval makes the work';
  assert (select status = 'approved' and work_id = w from repair_requests where id = '90000000-0000-0000-0000-000000000003'), 'approval closes the request';
end $$;
do $$ begin
  perform approve_request('90000000-0000-0000-0000-000000000003', 'again', 'repair', null, 1, current_date);
  raise exception 'NOT BLOCKED: approved twice' using errcode = 'triggered_action_exception';
exception when raise_exception then null;
end $$;

reset role;
do $$ begin assert ((select not prosecdef from pg_proc where oid = 'public.nearby_assets(double precision, double precision, integer)'::regprocedure)), 'nearby_assets must be security invoker'; end $$;

reset role;
select 'All role tests passed' as result;
rollback;
