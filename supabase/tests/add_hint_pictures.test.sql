-- pgTAP test for the pictures of Anime Pictionary's hints (migration add_hint_pictures): every hint the wiki found a
-- picture for carries its address.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(1);

select is(
	(select count(*)::int from public.pictionary_anime, jsonb_array_elements(hints) as hint where hint ? 'picture'),
	1751,
	'the 1751 hints the wiki found a picture for carry its address'
);

select * from finish();

rollback;
