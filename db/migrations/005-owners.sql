-- There can be more than one teacher now, and every class and device belongs to one of them.
alter table teacher drop constraint teacher_id_check;
-- New accounts take their number from here. The column keeps its old default, number 1, because the
-- version before this one sets a new password by it, and has to work if it comes back.
create sequence teacher_numbers as integer start with 2;
alter table teacher add constraint teacher_email_key unique (email);

-- Without an owner a class is shown to nobody, and a device opens nothing. So a mistake can hide
-- something, but never show it to the wrong teacher. There is no default, for the same reason. The
-- version before this one still has to work, and it adds devices without an owner.
alter table classes add column teacher_id integer references teacher;
alter table devices add column teacher_id integer references teacher on delete cascade;
create index on classes (teacher_id);
create index on devices (teacher_id);

-- What is there already belongs to the one teacher. Without one, the first account gets the classes.
update classes set teacher_id = (select id from teacher);
update devices set teacher_id = (select id from teacher);
