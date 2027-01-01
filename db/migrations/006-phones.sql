-- A new device needs a code from the teacher's phone. Everything is added beside what the version
-- before this one uses, so that one still works if it comes back.
alter table teacher
  -- The key that the codes are made from, locked with a password that is only in the server's settings.
  -- Without a phone nobody gets in on a new device.
  add column phone text check (length(phone) < 1000),
  -- The half minute of the newest code that has been used. That code and older ones are refused.
  add column last_step integer not null default 0;

-- The devices that have been confirmed with a code. They stay here when they log out. As with the
-- logins, only a fingerprint of the key is kept. Two teachers can share a computer and its key.
create table known_devices (
  id integer primary key generated always as identity,
  fingerprint bytea not null check (length(fingerprint) = 32),
  teacher_id integer not null references teacher on delete cascade,
  used_at timestamptz not null default now(),
  unique (fingerprint, teacher_id)
);
create index on known_devices (teacher_id);

-- A login without a confirmed device opens nothing. That goes for those from before this file, and for
-- new ones if the version before this one comes back.
alter table devices add column known_id integer references known_devices on delete cascade;
create index on devices (known_id);

-- Where the right password has just been given, and the code is missing.
create table waiting_devices (
  fingerprint bytea primary key check (length(fingerprint) = 32),
  teacher_id integer not null references teacher on delete cascade,
  made_at timestamptz not null default now()
);
create index on waiting_devices (teacher_id);

create table wrong_codes (
  teacher_id integer not null references teacher on delete cascade,
  tried_at timestamptz not null default now()
);
create index on wrong_codes (teacher_id, tried_at);
