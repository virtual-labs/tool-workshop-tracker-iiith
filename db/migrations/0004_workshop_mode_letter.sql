-- 0004 — workshop mode (online / onsite) and the head-of-college letter
--
-- The two kinds of workshop need different documents (see the Help page).
-- Mode is nullable so records from before this change still load; the app
-- asks for it whenever a workshop is added or edited.
-- Safe to run more than once; records itself in schema_migrations.

alter table workshops add column if not exists mode text;
do $$ begin
  alter table workshops add constraint workshops_mode_valid check (mode is null or mode in ('online', 'onsite'));
exception when duplicate_object then null;
end $$;

alter table workshops add column if not exists letter_link text;
do $$ begin
  alter table workshops add constraint workshops_letter_link_url check (letter_link is null or letter_link ~ '^https?://');
exception when duplicate_object then null;
end $$;

insert into schema_migrations (version) values ('0004_workshop_mode_letter')
  on conflict do nothing;
