-- pgTAP tests that a new edition can be saved as a draft before its days are chosen, and goes out only with a date.

begin;

select plan(4);

select lives_ok(
	$$ insert into public.events (slug, kind, name, place) values ('pgtap-undated', 'con', 'Con zonder datum', 'Utrecht') $$,
	'A draft may have no date'
);

select throws_ok(
	$$ update public.events set status = 'published' where slug = 'pgtap-undated' $$,
	'23514',
	null,
	'Without a date it cannot be published'
);

select lives_ok(
	$$ update public.events set status = 'published', starts_at = now() + interval '10 days' where slug = 'pgtap-undated' $$,
	'With a date it can'
);

select throws_ok(
	$$ update public.events set starts_at = null where slug = 'pgtap-undated' $$,
	'23514',
	null,
	'A published event keeps its date'
);

select * from finish();

rollback;
