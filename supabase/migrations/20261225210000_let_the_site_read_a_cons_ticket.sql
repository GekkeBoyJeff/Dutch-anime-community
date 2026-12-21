-- The page of a con says whether you need a ticket of the con itself, and links to where you buy it ("Kaartjes bij
-- Heroes Made in Asia"). The site's build reads as anon, so anon may read those two settings of a con it shows (the
-- policy on events lets it see only published ones), and nothing else of them, such as the staff entrance.

create policy "The site reads the ticket of the cons it shows" on public.con_editions
	for select
	to anon
	using (exists (select 1 from public.events as event where event.id = con_editions.event_id));

grant select (event_id, needs_con_ticket, ticket_url) on public.con_editions to anon;
