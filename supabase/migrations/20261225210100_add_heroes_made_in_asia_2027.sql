-- Heroes Made in Asia 2027, on Saturday 20 and Sunday 21 March in the Jaarbeurs in Utrecht, both days from 10:00 to
-- 18:00. A visitor needs a ticket of the con itself; its page links to the con's ticket shop.

-- Publishing an event sends every member a notification ("Nieuw: …"). A message to every member is the event team's to
-- send, not a database change's, so the trigger is off meanwhile. A con event gets its edition by itself
-- (create_con_edition).
alter table public.events disable trigger notify_published_event;

insert into public.events (slug, kind, status, name, short_description, starts_at, ends_at, place)
values (
	'heroes-made-in-asia-2027',
	'con',
	'published',
	'Heroes Made in Asia',
	'Twee dagen anime, manga, cosplay, games en Aziatisch eten in de Jaarbeurs.',
	'2027-03-20 10:00 Europe/Amsterdam',
	'2027-03-21 18:00 Europe/Amsterdam',
	'Jaarbeurs, Utrecht'
);

alter table public.events enable trigger notify_published_event;

update public.con_editions
set convention_id = (select id from public.conventions where name = 'Heroes Made in Asia'),
	needs_con_ticket = true,
	ticket_url = 'https://tickets.made-in-asia.nl/b1340ffa1c8e484db22e7331ee34f3f5/tickets'
where event_id = (select id from public.events where slug = 'heroes-made-in-asia-2027');
