-- SAMPLE DATA FOR STAGING ONLY. NEVER RUN ON PRODUCTION.
--
-- Adds clearly marked sample data to try the tracker with:
--   24 nodal centres  named "Sample …", NCIDs 90001–90024
--    6 coordinators   emails coordinator01–06@sample.vlabs.invalid
--      templates      names ending "(sample)"
--   ~200 workshops    last two years, plus results-due and scheduled plans
-- Remove it all with db/samples/remove-sample-data.sql.
-- Run once in the Supabase SQL Editor; a second run does nothing.

do $$
declare
  admin_id   bigint;
  today      date := (now() at time zone 'Asia/Kolkata')::date;
  names      text[] := array[
    'Sample Institute of Technology, Hyderabad', 'Sample Engineering College, Warangal',
    'Sample University, Guwahati', 'Sample College of Engineering, Pune',
    'Sample Institute of Science, Bhopal', 'Sample Technical University, Jaipur',
    'Sample Women''s Engineering College, Vijayawada', 'Sample Polytechnic, Kochi',
    'Sample Institute of Engineering, Nagpur', 'Sample College of Technology, Coimbatore',
    'Sample University of Science, Lucknow', 'Sample Engineering College, Bhubaneswar',
    'Sample Institute of Technology, Patna', 'Sample College of Engineering, Mysuru',
    'Sample Technical Institute, Dehradun', 'Sample University, Ranchi',
    'Sample Engineering College, Tirupati', 'Sample Institute of Science, Kolkata',
    'Sample College of Technology, Indore', 'Sample University, Shillong',
    'Sample Engineering College, Nellore', 'Sample Institute of Technology, Raipur',
    'Sample College of Engineering, Madurai', 'Sample Technical University, Silchar'
  ];
  i int;
  c record;
  n int;
  w_date date;
  is_online boolean;
  people int;
  starter bigint;
begin
  if exists (select 1 from institutes where ncid between 90001 and 90999) then
    raise notice 'Sample data is already present; nothing added. Remove it first to re-add.';
    return;
  end if;

  select id into admin_id from users where role = 'admin' and deleted_at is null order by id limit 1;
  if admin_id is null then
    raise exception 'Add at least one admin user before adding sample data.';
  end if;

  perform setseed(0.42); -- the same "random" sample every time

  -- Nodal centres, most with a feedback form link
  for i in 1 .. array_length(names, 1) loop
    insert into institutes (name, ncid, feedback_link)
    values (names[i], 90000 + i,
            case when i % 4 <> 0 then 'https://example.com/sample-feedback-form/' || (90000 + i) end);
  end loop;

  -- Coordinators for the first six centres
  for i in 1 .. 6 loop
    insert into users (email, name, role, institute_id)
    values ('coordinator0' || i || '@sample.vlabs.invalid', 'Sample Coordinator ' || i, 'coordinator',
            (select id from institutes where ncid = 90000 + i));
  end loop;

  -- Templates
  insert into templates (name, link, created_by) values
    ('Attendance Sheet (sample)',            'https://example.com/sample-template/attendance', admin_id),
    ('Workshop Report (sample)',             'https://example.com/sample-template/report', admin_id),
    ('Expression of Interest (sample)',      'https://example.com/sample-template/eoi', admin_id),
    ('Head-of-College Letter (sample)',      'https://example.com/sample-template/letter', admin_id);

  -- Completed workshops over the last two years
  for c in select id, ncid, (select u.id from users u where u.institute_id = institutes.id and u.deleted_at is null limit 1) as coord
           from institutes where ncid between 90001 and 90024 loop
    starter := coalesce(c.coord, admin_id);
    n := 4 + floor(random() * 7)::int; -- 4–10 workshops per centre
    for i in 1 .. n loop
      w_date := today - (20 + floor(random() * 700))::int;
      is_online := random() < 0.6;
      people := case when is_online then 30 + floor(random() * 120)::int else 120 + floor(random() * 200)::int end;
      insert into workshops (institute_id, mode, workshop_date, recorded_date, labs_planned, usage_recorded,
                             participants, attendance_link, photos_link, letter_link, report_link,
                             created_by, updated_by)
      values (c.id, case when is_online then 'online' else 'onsite' end, w_date,
              least(today, w_date + floor(random() * 15)::int),
              1 + floor(random() * 6)::int, people * (2 + floor(random() * 6)::int), people,
              case when random() < 0.95 then 'https://example.com/sample-drive/attendance/' || c.ncid || '-' || i end,
              case when random() < 0.85 then 'https://example.com/sample-drive/photos/' || c.ncid || '-' || i end,
              case when random() < 0.70 then 'https://example.com/sample-drive/letter/' || c.ncid || '-' || i end,
              case when random() < 0.80 then 'https://example.com/sample-drive/report/' || c.ncid || '-' || i end,
              starter, starter);
    end loop;

    -- Some centres: a plan whose date has passed (Results due)
    if c.ncid % 3 = 0 then
      insert into workshops (institute_id, mode, workshop_date, labs_planned, created_by, updated_by)
      values (c.id, 'onsite', today - (2 + floor(random() * 15))::int, 3, starter, starter);
    end if;

    -- Some centres: plans ahead (Scheduled), one without labs planned yet
    if c.ncid % 2 = 0 then
      insert into workshops (institute_id, mode, workshop_date, labs_planned, created_by, updated_by)
      values (c.id, case when random() < 0.5 then 'online' else 'onsite' end,
              today + (7 + floor(random() * 150))::int,
              case when c.ncid % 4 = 0 then null else 2 + floor(random() * 4)::int end,
              starter, starter);
    end if;
  end loop;

  -- A few archived workshops, to try "Show archived" and Restore
  update workshops set deleted_at = now(), deleted_by = admin_id
  where id in (select w.id from workshops w join institutes i on i.id = w.institute_id
               where i.ncid between 90001 and 90024 and w.recorded_date is not null
               order by w.id limit 5);

  raise notice 'Sample data added: % centres, % workshops.',
    (select count(*) from institutes where ncid between 90001 and 90024),
    (select count(*) from workshops w join institutes i on i.id = w.institute_id where i.ncid between 90001 and 90024);
end $$;
