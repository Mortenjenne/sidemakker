-- Students who keep their seat when the rest are randomized. The students never see it: their plan
-- is a copy with names only. The version before this one doesn't know of the column and can leave
-- someone here who has lost the seat, so a lock only counts for somebody who sits in the plan.
alter table drafts add column locked uuid[] not null default '{}';
