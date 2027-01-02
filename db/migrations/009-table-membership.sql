-- Version zero is the room that was already there: its tables are identified by their positions.
-- The first addition or removal records those identities on the tables before changing their order.
-- The old app can still read and move tables, and read and write the same seat arrays.
alter table rooms add column table_version integer not null default 0;
