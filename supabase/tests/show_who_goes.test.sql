-- pgTAP tests for who goes to an event (migration show_who_goes): anyone may ask; the count is who signed up, not the
-- waiting list; the places left count a freed place that was offered as taken; only who chose to show that they go
-- (migration only_supporters_on_thank_you_wall) is shown, by first name and in the order they signed up, at most five;
-- a concept is never returned; the photo is the one on their card, never the Discord photo of someone who chose Amelia
-- (migration one_rule_for_member_photos); the waiting list is counted, and a member who is signed in sees only their own
-- place on the list (migration tell_who_goes_the_waiting_list). Everything runs in one transaction that is rolled back
-- at the end.

begin;

select plan(16);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d6000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-goes-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 9) as number;

-- 1 to 6 chose to show that they go, 7 did not, 8 is on the waiting list, 9 was offered a freed place. Everyone has a
-- Discord photo; 2 chose Amelia for their card.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url, display_name, card_photo, rank, shows_in_who_goes)
select
	'6600000000000000' || number,
	('d6000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid,
	'goes_discord_' || number,
	'goes_' || number,
	'https://cdn.example/goes-' || number || '.png',
	'Person' || number || ' Surname',
	case when number = 2 then 'amelia' else 'discord' end::public.card_photo,
	'member',
	number <= 6
from generate_series(1, 9) as number;

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit)
values
	('pgtap-goes-meetup', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '7 days', 'Den Haag', 10),
	('pgtap-goes-concept', 'meetup', 'concept', 'Nog niet klaar', now() + interval '14 days', 'Utrecht', null);

-- Members 1 to 7 signed up, one minute apart and 7 first; 8 waits; 9 was offered a place, which has a deadline.
insert into public.signups (event_id, member_id, status, created_at, offer_expires_at)
select
	event.id,
	member.id,
	case member.discord_handle when 'goes_8' then 'waitlist' when 'goes_9' then 'offered' else 'signed_up' end::public.signup_status,
	now() - interval '1 hour' + (case member.discord_handle when 'goes_7' then 0 else right(member.discord_handle, 1)::integer end) * interval '1 minute',
	case member.discord_handle when 'goes_9' then now() + interval '1 day' end
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-goes-meetup' and member.discord_handle like 'goes\_%';

select ok(has_function_privilege('anon', 'public.who_goes(text[])', 'execute'), 'the site may call who_goes');

set local role anon;

select is(
	(select going from public.who_goes(array['pgtap-goes-meetup'])),
	7,
	'the count is who signed up, not the waiting list or an offered place'
);
select is(
	(select places_left from public.who_goes(array['pgtap-goes-meetup'])),
	2,
	'the places left are the limit minus who signed up or was offered a place'
);
select is(
	(select face_names from public.who_goes(array['pgtap-goes-meetup'])),
	array['Person1', 'Person2', 'Person3', 'Person4', 'Person5'],
	'at most five faces, by first name, in the order they signed up'
);
select ok(
	(select not ('Person7' = any (face_names)) from public.who_goes(array['pgtap-goes-meetup'])),
	'who did not choose to show it is counted but never named'
);
select is(
	(select cardinality(face_photos) from public.who_goes(array['pgtap-goes-meetup'])),
	5,
	'a photo for each face, also when it is empty'
);
select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	array['https://cdn.example/goes-1.png', null, 'https://cdn.example/goes-3.png', 'https://cdn.example/goes-4.png', 'https://cdn.example/goes-5.png'],
	'the photo on their card: never the Discord photo of someone who chose Amelia'
);

reset role;

-- The choice is worked out again on every change: whoever switches to Amelia is hidden at once.
update public.members set card_photo = 'amelia' where discord_handle = 'goes_1';

set local role anon;

select is(
	(select face_photos[1] from public.who_goes(array['pgtap-goes-meetup'])),
	null,
	'switching to Amelia hides the Discord photo at once'
);
select is(
	(select waiting from public.who_goes(array['pgtap-goes-meetup'])),
	1,
	'the waiting list is counted on its own'
);
select is(
	(select has_waitlist from public.who_goes(array['pgtap-goes-meetup'])),
	true,
	'it says whether a full event takes a waiting list'
);
select is(
	(select own_status from public.who_goes(array['pgtap-goes-meetup'])),
	null,
	'whoever is not signed in has no place of their own'
);

reset role;
set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-000000000008', 'role', 'authenticated')::text, true); end $$;

select is(
	(select own_status from public.who_goes(array['pgtap-goes-meetup'])),
	'waitlist'::public.signup_status,
	'a member who is signed in sees their own place on the list'
);

do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-000000000002', 'role', 'authenticated')::text, true); end $$;

select is(
	(select own_status from public.who_goes(array['pgtap-goes-meetup'])),
	'signed_up'::public.signup_status,
	'another member sees their own place, never someone else''s'
);

reset role;
set local role anon;

select is_empty(
	$$ select * from public.who_goes(array['pgtap-goes-concept']) $$,
	'a concept is never returned'
);
select is_empty(
	$$ select * from public.who_goes(array['pgtap-goes-nobody']) $$,
	'an unknown slug returns nothing'
);
select is(
	(select places_left from public.who_goes(array['pgtap-goes-meetup'])) is not null
		and (select starts_at from public.who_goes(array['pgtap-goes-meetup'])) > now(),
	true,
	'it says when the event starts, for the countdown'
);

reset role;

select * from finish();
rollback;
