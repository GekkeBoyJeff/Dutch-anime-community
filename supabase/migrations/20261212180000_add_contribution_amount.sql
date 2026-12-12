-- The amount of an event's contribution, beside its free text ("€ 5 voor de zaal"). The text is what a visitor reads;
-- the amount is what the site can read, so the event's page tells search engines what it costs to come (an offer with
-- its price in the page's structured data).


-- The contribution as one amount in whole cents, as every amount in Geld is stored (500 is € 5). Null when the
-- contribution is no fixed amount, or when the event is free.
alter table public.events
	add column contribution_cents integer check (contribution_cents between 0 and 10000000);

-- The event team writes it like the other columns of an event (the policies on events decide who that is).
grant insert (contribution_cents), update (contribution_cents) on public.events to authenticated;

-- The site's build reads it, as anon, with the contribution itself.
grant select (contribution_cents) on public.events to anon;
