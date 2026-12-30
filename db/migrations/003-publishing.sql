-- What the students see: a copy of the plan with first names, tables and seats, and nothing else.
create table published (
  -- Random and hard to guess. It stays the same when the class gets a new plan.
  code text primary key check (code ~ '^[2-9A-HJKMNP-RTUWXY]{8}$'),
  class_id integer not null unique references classes on delete cascade,
  plan jsonb not null,
  published_at timestamptz not null default now()
);

-- Letters that can't be seen, or that turn the text around, don't belong in a name.
alter table students add constraint students_name_is_visible
  check (name !~ '[[:cntrl:]\u200b-\u200f\u202a-\u202e\u2066-\u2069]' and name = btrim(name));

-- The student page has a database user of its own. Users are shared by every database on a server,
-- so it may be there already, made by someone who is allowed to. It has no password, and can't log in from outside until it gets one.
do $$
begin
  if not exists (select from pg_roles where rolname = 'sidemakker_student') then
    create role sidemakker_student login;
    alter role sidemakker_student set default_transaction_read_only = on;
    alter role sidemakker_student set statement_timeout = '3s';
  end if;
exception
  when duplicate_object or unique_violation then null;
end
$$;

-- It may look up a plan by its code. It can't see which class a plan belongs to, or anything else.
revoke all on schema public from public;
grant usage on schema public to sidemakker_student;
grant select (code, plan) on published to sidemakker_student;

-- Nobody else on the same server has any business in this database.
do $$
begin
  execute format('revoke all on database %I from public', current_database());
  execute format('grant connect on database %I to sidemakker_student', current_database());
  -- Someone who doesn't own the database only gets a warning, and nothing is closed.
  if has_database_privilege('public', current_database(), 'connect')
    or has_schema_privilege('public', 'public', 'usage') then
    raise exception 'The user who runs this must own the database';
  end if;
  -- An administrator who made the student page's user must not have given it more than this.
  if exists (select from pg_roles where rolname = 'sidemakker_student' and (rolsuper or rolbypassrls))
    or exists (select from pg_auth_members where member = 'sidemakker_student'::regrole) then
    raise exception 'sidemakker_student must not have other rights';
  end if;
end
$$;
