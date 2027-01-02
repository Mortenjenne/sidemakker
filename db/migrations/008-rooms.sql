-- In the order the app takes them, or a teacher who publishes meanwhile could stop this halfway.
lock table teacher, classes, rooms in access exclusive mode;

-- Each teacher has a room of their own, so nobody can move another teacher's tables. The one that
-- everybody shared belongs to nobody now. It is the standard room, which the others start as a copy of.
alter table rooms add column teacher_id integer references teacher;
-- The teacher comes first, so this is also how a teacher's rooms are found.
alter table rooms add constraint rooms_teacher_id_id_key unique (teacher_id, id);

-- A class that gets an owner moves into that teacher's room, which is made if it is their first. It is
-- done here and not in the app, because a class gets its owner in several ways: when it is made, when
-- the first account takes over the made-up classes, and by the version before this one, which puts
-- every new class in the shared room.
create function put_class_in_own_room() returns trigger language plpgsql as $$
declare
  own integer;
begin
  if new.teacher_id is null
    or exists (select from rooms where id = new.room_id and teacher_id = new.teacher_id) then
    return new;
  end if;
  -- One at a time for each teacher, or two first classes at once would make two rooms.
  perform from teacher where id = new.teacher_id for no key update;
  select min(id) into own from rooms where teacher_id = new.teacher_id;
  if own is null then
    insert into rooms (name, width, depth, tables, teacher_id)
    select name, width, depth, tables, new.teacher_id from rooms
    where id = new.room_id and teacher_id is null
    returning id into own;
  end if;
  new.room_id := coalesce(own, new.room_id);
  return new;
end
$$;
-- Nobody calls it by hand, least of all the student page's user.
revoke execute on function put_class_in_own_room() from public;
create trigger put_class_in_own_room before insert or update of teacher_id on classes
  for each row execute function put_class_in_own_room();

-- The classes that have an owner already.
update classes set teacher_id = teacher_id where teacher_id is not null;

-- A class can't be in somebody else's room, whatever the app does.
alter table classes add constraint classes_own_room_fkey
  foreign key (teacher_id, room_id) references rooms (teacher_id, id);
create index on classes (teacher_id, room_id);
