-- A new edition of a con can be saved as a draft at any step, also before its days are chosen. So a draft may have no
-- date yet; an event only goes out with one.

alter table public.events
	alter column starts_at drop not null,
	add constraint events_published_with_a_date check (status = 'concept' or starts_at is not null);
