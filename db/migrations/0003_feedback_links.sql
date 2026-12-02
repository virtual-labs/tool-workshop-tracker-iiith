-- 0003 — one feedback form link per nodal centre
--
-- Each nodal centre has a Google Form that workshop participants fill in.
-- Safe to run more than once; records itself in schema_migrations.

alter table institutes add column if not exists feedback_link text;
do $$ begin
  alter table institutes add constraint institutes_feedback_link_url
    check (feedback_link is null or feedback_link ~ '^https?://');
exception when duplicate_object then null;
end $$;

insert into schema_migrations (version) values ('0003_feedback_links')
  on conflict do nothing;
