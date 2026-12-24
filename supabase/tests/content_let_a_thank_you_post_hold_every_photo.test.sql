-- pgTAP tests for the photos of a thank-you post (migration let_a_thank_you_post_hold_every_photo): a post holds every
-- photo of its event up to 100, never more, and never an address with a scheme. Everything runs in one transaction that
-- is rolled back at the end.

begin;

select plan(3);

select lives_ok(
	$$
		insert into public.posts (kind, title, photo_paths)
		select 'thank_you', 'Pgtap bedankt', array_agg(number || '.webp') from generate_series(1, 24) as number
	$$,
	'a thank-you post holds 24 photos'
);
select throws_ok(
	$$
		insert into public.posts (kind, title, photo_paths)
		select 'thank_you', 'Pgtap te veel', array_agg(number || '.webp') from generate_series(1, 101) as number
	$$,
	'23514', null, 'a thank-you post holds no more than 100 photos'
);
select throws_ok(
	$$ insert into public.posts (kind, title, photo_paths) values ('thank_you', 'Pgtap link', array['javascript:alert(1)']) $$,
	'23514', null, 'a photo is never an address with a scheme'
);

select * from finish();
rollback;
