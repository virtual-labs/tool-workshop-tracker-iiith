-- 0006 — "Labs planned" is optional while a workshop is only planned,
-- and still required once its results are recorded.
-- Safe to run more than once; records itself in schema_migrations.

alter table workshops alter column labs_planned drop not null;

do $$ begin
  alter table workshops add constraint workshops_labs_planned_when_completed
    check (recorded_date is null or labs_planned is not null);
exception when duplicate_object then null;
end $$;

insert into schema_migrations (version) values ('0006_labs_planned_optional_for_plans')
  on conflict do nothing;
