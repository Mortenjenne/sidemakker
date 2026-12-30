-- Made-up classes to try the app with, until the teacher can make their own.
insert into rooms (name, width, depth, tables)
select 'Kvadratisk lokale', 800, 800, jsonb_agg(jsonb_build_object('x', x, 'y', y) order by y, x)
from unnest(array[135, 400, 665]) x, unnest(array[118, 312, 506, 700]) y;

insert into classes (name, room_id)
select made_up.name, rooms.id
from rooms, unnest(array['Eksempel', 'Ulige antal', 'For mange', 'Umulige regler'])
  with ordinality as made_up (name, place)
order by place;

insert into students (class_id, name)
select classes.id, student
from classes, unnest(array[
  'Alma', 'Amina', 'Anne-Sophie', 'Bo', 'Christoffer', 'Clara', 'Emil', 'Emma K',
  'Emma S', 'Freja', 'Ida', 'Laura', 'Maja', 'Mohammed', 'Noah', 'Oskar',
  'Sebastian', 'Valdemar', 'Wilhelmina', 'Yusuf', 'Zoe', 'Ægir', 'Øyvind', 'Åse',
  'Liv', 'Otto', 'Sofus'
]) with ordinality as made_up (student, place)
where place <= case classes.name when 'For mange' then 27 when 'Ulige antal' then 23 else 24 end;

insert into rules (class_id, one, other, kind)
select a.class_id, least(a.id, b.id), greatest(a.id, b.id), kind
from (values
  ('Noah', 'Oskar', 'apart'),
  ('Noah', 'Emil', 'apart'),
  ('Emma K', 'Emma S', 'apart'),
  ('Yusuf', 'Åse', 'together')
) as made_up (one, other, kind)
join students a on a.name = one
join students b on b.name = other and b.class_id = a.class_id
join classes on classes.id = a.class_id and classes.name <> 'Umulige regler';

-- Noah may sit with nobody, so with an even number it can't be done.
insert into rules (class_id, one, other, kind)
select a.class_id, least(a.id, b.id), greatest(a.id, b.id), 'apart'
from students a
join students b on b.class_id = a.class_id and b.id <> a.id
join classes on classes.id = a.class_id and classes.name = 'Umulige regler'
where a.name = 'Noah';
