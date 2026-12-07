-- pgTAP test for the removal of the line drawings from Anime Pictionary's hints (migration remove_hint_drawings): no
-- hint names a drawing any more.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(1);

select is(
	(select count(*)::int from public.pictionary_anime, jsonb_array_elements(hints) as hint where hint ? 'icon'),
	0,
	'no hint names a line drawing'
);

select * from finish();

rollback;
