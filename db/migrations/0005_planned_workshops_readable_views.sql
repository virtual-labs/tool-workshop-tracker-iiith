-- 0005 — planned workshops, and readable views for the Supabase Table Editor
--
-- A workshop is either PLANNED (no results yet: recorded date, usage and
-- participants all empty) or COMPLETED (all three filled in). Nothing in between.
-- Safe to run more than once; records itself in schema_migrations.

alter table workshops alter column recorded_date  drop not null;
alter table workshops alter column usage_recorded drop not null;
alter table workshops alter column participants   drop not null;

do $$ begin
  alter table workshops add constraint workshops_results_all_or_nothing check (
    (recorded_date is null and usage_recorded is null and participants is null)
    or (recorded_date is not null and usage_recorded is not null and participants is not null)
  );
exception when duplicate_object then null;
end $$;

-- Readable views: names instead of ID numbers, plain-English column headings.
-- For looking at data in Supabase's Table Editor; edit through the app.
-- security_invoker: the view runs with the permissions of whoever queries it,
-- so it never opens anything the underlying tables don't.

create or replace view workshops_readable with (security_invoker = true) as
select
  w.id                                   as "No.",
  case
    when w.deleted_at is not null then 'Archived'
    when w.recorded_date is not null then 'Completed'
    when w.workshop_date > (now() at time zone 'Asia/Kolkata')::date then 'Scheduled'
    else 'Results due'
  end                                    as "Status",
  i.name                                 as "Nodal centre",
  i.ncid                                 as "NCID",
  initcap(w.mode)                        as "Mode",
  w.workshop_date                        as "Workshop date",
  w.recorded_date                        as "Recorded date",
  w.labs_planned                         as "Labs planned",
  w.usage_recorded                       as "Usage recorded",
  w.participants                         as "Participants",
  w.attendance_link                      as "Attendance",
  w.photos_link                          as "Photographs / screenshot",
  w.letter_link                          as "Head-of-college letter",
  w.report_link                          as "Report",
  creator.email                          as "Added by",
  w.created_at                           as "Added at",
  editor.email                           as "Last edited by",
  w.updated_at                           as "Last edited at"
from workshops w
join institutes i       on i.id = w.institute_id
join users creator      on creator.id = w.created_by
left join users editor  on editor.id = w.updated_by;

create or replace view users_readable with (security_invoker = true) as
select
  u.email                                as "Email",
  u.name                                 as "Name",
  case u.role when 'admin' then 'Admin' else 'Nodal coordinator' end as "Role",
  i.name                                 as "Nodal centre",
  i.ncid                                 as "NCID",
  case when u.deleted_at is null then 'Active' else 'Removed' end    as "Access",
  u.created_at                           as "Added at"
from users u
left join institutes i on i.id = u.institute_id;

insert into schema_migrations (version) values ('0005_planned_workshops_readable_views')
  on conflict do nothing;
