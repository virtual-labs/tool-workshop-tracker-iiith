-- 0001 — users and institutes (needed for sign-in and roles)
--
-- Safe to run more than once. Records itself in schema_migrations, so it can
-- be applied either by `npm run db:migrate` or by pasting into the Supabase
-- SQL editor, and the two methods never conflict.

create table if not exists schema_migrations (
  version    text primary key,
  applied_at timestamptz not null default now()
);

do $$ begin
  create type user_role as enum ('admin', 'coordinator');
exception when duplicate_object then null;
end $$;

create table if not exists institutes (
  id         bigint generated always as identity primary key,
  name       text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

-- An institute name can be reused only after the old one is archived.
create unique index if not exists institutes_name_active
  on institutes (lower(name)) where deleted_at is null;

create table if not exists users (
  id           bigint generated always as identity primary key,
  email        text not null,
  name         text,
  role         user_role not null,
  institute_id bigint references institutes (id),
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now(),
  deleted_at   timestamptz,
  -- Emails are stored lower-case so "A@x.in" and "a@x.in" are one person.
  constraint users_email_lowercase check (email = lower(email)),
  -- Coordinators manage their own institute's workshops, so they need one.
  constraint users_coordinator_has_institute
    check (role = 'admin' or institute_id is not null)
);

create unique index if not exists users_email_active
  on users (email) where deleted_at is null;

-- The app connects as the database owner, which RLS doesn't restrict. RLS is
-- on with no policies so that, if the Data API is ever switched on, these
-- tables stay closed to it (ADR 0003).
alter table institutes enable row level security;
alter table users      enable row level security;

insert into schema_migrations (version) values ('0001_users_institutes')
  on conflict do nothing;
