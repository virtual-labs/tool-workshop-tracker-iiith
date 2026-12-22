-- 0007 — one "Workshop Report" document instead of a separate letter
--
-- The head-of-college letter and the workshop report are the same document.
-- Where a workshop has a letter link but no report link, the letter link
-- becomes its report link. Where it has both, the report link is kept and the
-- letter link stays in the old letter_link column (no longer shown in the app,
-- but kept so nothing is lost; see "Earlier letter link" in workshops_readable).
-- Safe to run more than once; records itself in schema_migrations.

update workshops
set report_link = letter_link
where report_link is null and letter_link is not null;

update workshops
set letter_link = null
where letter_link is not null and letter_link = report_link;

-- The readable view: workshop IDs as shown in the app, three documents.
drop view if exists workshops_readable;
create view workshops_readable with (security_invoker = true) as
select
  'Workshop-' || case when w.recorded_date is null then 'P' else '' end || w.id
                                         as "Workshop ID",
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
  w.attendance_link                      as "Workshop attendance sheet",
  w.photos_link                          as "Photographs / screenshot",
  w.report_link                          as "Workshop report",
  w.letter_link                          as "Earlier letter link",
  coalesce(creator.name, creator.email)  as "Added by",
  w.created_at                           as "Added at",
  coalesce(editor.name, editor.email)    as "Last edited by",
  w.updated_at                           as "Last edited at",
  w.id                                   as "Internal number"
from workshops w
join institutes i       on i.id = w.institute_id
join users creator      on creator.id = w.created_by
left join users editor  on editor.id = w.updated_by;

insert into schema_migrations (version) values ('0007_merge_letter_into_report')
  on conflict do nothing;
