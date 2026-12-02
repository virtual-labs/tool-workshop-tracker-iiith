-- 0002 — nodal centre IDs, workshops, templates
--
-- Matches the old tool's sheets (see docs/decisions/0008-fixed-schema.md).
-- Safe to run more than once; records itself in schema_migrations.

-- Nodal centres ("institutes" in code) get their official NCID.
-- Nullable so centres added before this migration still load; the app
-- requires it for every new or edited centre.
alter table institutes add column if not exists ncid integer;
do $$ begin
  alter table institutes add constraint institutes_ncid_positive check (ncid > 0);
exception when duplicate_object then null;
end $$;
create unique index if not exists institutes_ncid_active
  on institutes (ncid) where deleted_at is null and ncid is not null;

create table if not exists workshops (
  id              bigint generated always as identity primary key,
  institute_id    bigint not null references institutes (id),
  workshop_date   date not null,
  recorded_date   date not null,
  labs_planned    integer not null check (labs_planned >= 0),
  usage_recorded  integer not null check (usage_recorded >= 0),
  participants    integer not null check (participants >= 0),
  report_link     text check (report_link ~ '^https?://'),
  attendance_link text check (attendance_link ~ '^https?://'),
  photos_link     text check (photos_link ~ '^https?://'),
  created_by      bigint not null references users (id),
  created_at      timestamptz not null default now(),
  updated_by      bigint references users (id),
  updated_at      timestamptz not null default now(),
  -- Soft delete (audit: hard delete could not be undone).
  deleted_by      bigint references users (id),
  deleted_at      timestamptz
);

create index if not exists workshops_active_by_date
  on workshops (workshop_date desc) where deleted_at is null;
create index if not exists workshops_active_by_institute
  on workshops (institute_id) where deleted_at is null;

-- Templates: documents nodal centres download, fill in and upload.
create table if not exists templates (
  id         bigint generated always as identity primary key,
  name       text not null check (length(trim(name)) > 0),
  link       text not null check (link ~ '^https?://'),
  created_by bigint references users (id),
  created_at timestamptz not null default now(),
  deleted_at timestamptz
);

alter table workshops enable row level security;
alter table templates enable row level security;

insert into schema_migrations (version) values ('0002_workshops_templates')
  on conflict do nothing;
