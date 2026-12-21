-- pgTAP tests for the ticket of a con on the site (migration let_the_site_read_a_cons_ticket): the site's build, as
-- anon, reads whether a published con needs a ticket of its own and where to buy it, never that of a concept, and no
-- other setting of a con. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(4);

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values
	('pgtap-ticket-published', 'con', 'published', 'Dutch Comic Con zomer', now() + interval '60 days', now() + interval '61 days', 'Jaarbeurs Utrecht'),
	('pgtap-ticket-concept', 'con', 'concept', 'Dutch Comic Con winter', now() + interval '200 days', now() + interval '201 days', 'Jaarbeurs Utrecht');

update public.con_editions
set needs_con_ticket = true, ticket_url = 'https://tickets.example/dcc'
where event_id in (select id from public.events where slug like 'pgtap-ticket-%');

-- The concept's id, kept for when the test reads as anon, who cannot see the concept itself.
select set_config('pgtap.concept_id', id::text, true) from public.events where slug = 'pgtap-ticket-concept';

set local role anon;

select results_eq(
	$$
		select edition.needs_con_ticket, edition.ticket_url
		from public.con_editions as edition
		join public.events as event on event.id = edition.event_id
		where event.slug = 'pgtap-ticket-published'
	$$,
	$$ values (true, 'https://tickets.example/dcc'::text) $$,
	'the site reads whether a published con needs its own ticket, and where to buy it'
);
select is(
	(select count(*)::integer from public.con_editions where event_id = current_setting('pgtap.concept_id')::bigint),
	0, 'the site never reads the ticket of a concept'
);
select throws_ok(
	$$ select staff_entrance from public.con_editions $$,
	'42501', null, 'the site cannot read the entrance for the crew'
);

reset role;

select is(
	(
		select array_agg(column_name::text order by column_name::text)
		from information_schema.column_privileges
		where table_schema = 'public' and table_name = 'con_editions' and grantee = 'anon' and privilege_type = 'SELECT'
	),
	array['event_id', 'needs_con_ticket', 'ticket_url'],
	'the site may read only which con, whether it needs its own ticket, and where to buy it'
);

select * from finish();
rollback;
