-- The one teacher. The account is made by a command on the server, never on a page.
create table teacher (
  -- There can only be one row.
  id integer primary key default 1 check (id = 1),
  -- In small letters. What the teacher logs in with, and where a forgotten password can be sent one day.
  email text not null check (length(email) <= 254 and email like '_%@_%'),
  -- Made with Argon2id. It holds its own salt and how hard it was to make, but never the password.
  password text not null check (password like '$argon2id$%')
);

-- The devices that are logged in. Each has a random key in a cookie, and only its fingerprint is
-- kept here, so a copy of the database can't be used to get in.
create table devices (
  fingerprint bytea primary key check (length(fingerprint) = 32),
  used_at timestamptz not null default now()
);
