-- What DAC does at a convention: a stand of its own on the show floor ("Stand"), events in the con's rooms such as
-- panels, a quiz or a meetup ("Events"), or both. Until now a convention had one kind out of three (sales, events,
-- cosplay), so a con where DAC has a stand and also runs events, such as Dutch Comic Con, could not say so, and the third
-- kind was a place to meet up, which is an event too.
--
-- 1. conventions.has_stand and conventions.has_events: every convention there is keeps what its kind said (sales is a
--    stand; events and cosplay are events), and a convention does at least one of them.
-- 2. The kind goes, with its type. No function, view or policy reads it.


-- ---------------------------------------------------------------------------------------------------
-- 1. A stand, events or both
-- ---------------------------------------------------------------------------------------------------

-- Both start off, so a new convention names what DAC does there; the check below refuses one that names neither.
alter table public.conventions
	add column has_stand boolean not null default false,
	add column has_events boolean not null default false;

update public.conventions
set has_stand = (kind = 'sales'),
	has_events = (kind in ('events', 'cosplay'));

alter table public.conventions
	add constraint conventions_has_stand_or_events_check check (has_stand or has_events);

-- Cons with edit access ticks them in "Nieuwe conventie" and "Aanpassen" (the policies on conventions); select already
-- covers every column.
grant insert (has_stand, has_events), update (has_stand, has_events) on public.conventions to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 2. The kind goes
-- ---------------------------------------------------------------------------------------------------

-- Its grants go with the column.
alter table public.conventions drop column kind;

drop type public.convention_kind;
