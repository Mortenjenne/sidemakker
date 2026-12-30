-- A room is set up once and can be used by any class. Everything is in centimetres.
create table rooms (
  id integer generated always as identity primary key,
  name text not null,
  width integer not null check (width > 0),
  depth integer not null check (depth > 0),
  -- The middle of each table: [{"x": 135, "y": 112}, ...]. Read and saved as a whole.
  tables jsonb not null check (jsonb_typeof(tables) = 'array')
);

create table classes (
  id integer generated always as identity primary key,
  name text not null,
  room_id integer not null references rooms
);
create index on classes (room_id);

-- First names only, with a letter when two share a name.
create table students (
  id uuid primary key default gen_random_uuid(),
  class_id integer not null references classes on delete cascade,
  name text not null check (length(name) between 1 and 40),
  unique (class_id, name),
  -- Lets a rule point at a student and the class at once.
  unique (class_id, id)
);

-- Who must sit apart or together. The most private thing we have.
create table rules (
  class_id integer not null references classes on delete cascade,
  one uuid not null,
  other uuid not null,
  kind text not null check (kind in ('apart', 'together')),
  -- The smallest id comes first, so a pair can only have one rule.
  check (one < other),
  primary key (class_id, one, other),
  -- Both must be in the class, and their rules go when they do.
  foreign key (class_id, one) references students (class_id, id) on delete cascade,
  foreign key (class_id, other) references students (class_id, id) on delete cascade
);
create index on rules (class_id, other);

-- The teacher's own plan for a class. Students see only what is published.
create table drafts (
  class_id integer primary key references classes on delete cascade,
  -- Seats 1 and 2 are the first table, 3 and 4 the second. Null is an empty seat.
  seats uuid[] not null,
  -- Which opened page saved it, and that page's number for the save. A save that was held up on the
  -- way must not replace a newer one from the same page.
  page uuid not null,
  number integer not null,
  saved_at timestamptz not null default now()
);
