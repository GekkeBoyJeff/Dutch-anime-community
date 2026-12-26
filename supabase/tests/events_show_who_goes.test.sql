-- pgTAP tests for who_goes(): anyone may ask how many go and how many places are left; only a signed-in member who is
-- in the Discord server gets the card photos of at most five members with a spot and an account, and nobody gets a
-- name; it never returns a concept; and a signed-in member sees only their own place on the waiting list.

begin;

select plan(24);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d6000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-goes-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 12) as number
where number <> 10;

-- 1 to 7 and 10 have a spot, 8 is on the waiting list, 9 was offered a freed place; 10 never signed in. Everyone has a
-- name and a Discord photo; 2 chose Amelia for their card. Everyone is in the server but 9, who signed in with a
-- Discord account outside it.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url, display_name, card_photo, rank, in_server)
select
	'660000000000000' || lpad(number::text, 2, '0'),
	case when number < 10 then ('d6000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid end,
	'goes_discord_' || number,
	'goes_' || number,
	'https://cdn.example/goes-' || number || '.png',
	'Person' || number || ' Surname',
	case when number = 2 then 'amelia' else 'discord' end::public.card_photo,
	'member',
	number <> 9
from generate_series(1, 10) as number;

-- Two members in the server who signed up for nothing: one is banned on the site but not in Discord, and the site
-- account of the other is removed further on.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, in_server)
values
	('66000000000000011', 'd6000000-0000-4000-8000-000000000011', 'banned_discord', 'banned', 'member', true),
	('66000000000000012', 'd6000000-0000-4000-8000-000000000012', 'removed_discord', 'removed', 'member', true);

insert into public.bans (member_id, reason, also_in_discord)
select id, 'pgTAP', false from public.members where discord_handle = 'banned';

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit)
values
	('pgtap-goes-meetup', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '7 days', 'Den Haag', 10),
	('pgtap-goes-concept', 'meetup', 'concept', 'Nog niet klaar', now() + interval '14 days', 'Utrecht', null);

-- Members 1 to 7 and 10 signed up, one minute apart, 10 first and 7 next; 8 waits; 9 was offered a place, which has a
-- deadline.
insert into public.signups (event_id, member_id, status, created_at, offer_expires_at)
select
	event.id,
	member.id,
	case member.discord_handle when 'goes_8' then 'waitlist' when 'goes_9' then 'offered' else 'signed_up' end::public.signup_status,
	now() - interval '1 hour' + (case member.discord_handle when 'goes_10' then -1 when 'goes_7' then 0 else right(member.discord_handle, 1)::integer end) * interval '1 minute',
	case member.discord_handle when 'goes_9' then now() + interval '1 day' end
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-goes-meetup' and member.discord_handle like 'goes\_%';

select ok(has_function_privilege('anon', 'public.who_goes(text[])', 'execute'), 'the site may call who_goes');

set local role anon;

select is(
	(select going from public.who_goes(array['pgtap-goes-meetup'])),
	8,
	'the count is who signed up, not the waiting list or an offered place'
);
select is(
	(select places_left from public.who_goes(array['pgtap-goes-meetup'])),
	1,
	'the places left are the limit minus who signed up or was offered a place'
);
select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	'{}'::text[],
	'whoever is not signed in gets no photo, only the counts: a Discord photo''s address holds the member''s Discord ID'
);
select is(
	(select proargnames from pg_proc where oid = 'public.who_goes(text[])'::regprocedure),
	array['target_slugs', 'slug', 'starts_at', 'going', 'places_left', 'waiting', 'has_waitlist', 'own_status', 'face_photos'],
	'no name leaves the database: it has no column for one'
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
select is(
	(select cardinality(face_photos) from public.who_goes(array['pgtap-goes-meetup'])),
	5,
	'a signed-in member in the server gets at most five faces, a photo for each, also when it is empty'
);
select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	array['https://cdn.example/goes-7.png', 'https://cdn.example/goes-1.png', null, 'https://cdn.example/goes-3.png', 'https://cdn.example/goes-4.png'],
	'to a signed-in member in the server every member with a spot who signed in once shows, in the order they signed up, by the photo on their card: never someone who never signed in, never the Discord photo of someone who chose Amelia'
);

reset role;

-- The photo is worked out again on every change: whoever switches to Amelia is hidden at once.
update public.members set card_photo = 'amelia' where discord_handle = 'goes_1';

set local role authenticated;

select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	array['https://cdn.example/goes-7.png', null, null, 'https://cdn.example/goes-3.png', 'https://cdn.example/goes-4.png'],
	'switching to Amelia hides the Discord photo at once'
);
select is(
	(
		select count(*)::integer
		from public.who_goes(array['pgtap-goes-meetup']) as answer
		where answer::text ~ 'Person|Surname|goes_discord|goes_[0-9]'
	),
	0,
	'a signed-in member in the server gets no name, display name or Discord name of anyone who goes'
);

do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-000000000002', 'role', 'authenticated')::text, true); end $$;

select is(
	(select own_status from public.who_goes(array['pgtap-goes-meetup'])),
	'signed_up'::public.signup_status,
	'another member sees their own place, never someone else''s'
);

-- Signed in with a Discord account outside the server: signing in made a member of it, so it may sign up.
do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-000000000009', 'role', 'authenticated')::text, true); end $$;

select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	'{}'::text[],
	'a signed-in account that is not in the server gets no photo: anyone with a Discord account can sign in'
);
select is(
	(select own_status from public.who_goes(array['pgtap-goes-meetup'])),
	'offered'::public.signup_status,
	'an account that is not in the server still sees its own place'
);

-- Signed in with an account that belongs to no member.
do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-0000000000ff', 'role', 'authenticated')::text, true); end $$;

select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	'{}'::text[],
	'an account that is no member gets no photo'
);

-- Banned on the site but not in Discord, so still in the server.
do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-000000000011', 'role', 'authenticated')::text, true); end $$;

select is(
	(select cardinality(face_photos) from public.who_goes(array['pgtap-goes-meetup'])),
	5,
	'a ban by itself hides nothing, as it stops nobody from signing up: a banned member still in the server gets the photos'
);

reset role;

-- A ban also made in Discord takes them out of the server, and Amelia's member file then says so.
update public.members set in_server = false where discord_handle = 'banned';

set local role authenticated;

select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	'{}'::text[],
	'a banned member who is out of the server gets no photo'
);

reset role;

select private.remove_site_account(id) from public.members where discord_handle = 'removed';

set local role authenticated;
do $$ begin perform set_config('request.jwt.claims', json_build_object('sub', 'd6000000-0000-4000-8000-000000000012', 'role', 'authenticated')::text, true); end $$;

select is(
	(select face_photos from public.who_goes(array['pgtap-goes-meetup'])),
	'{}'::text[],
	'a removed site account gets no photo, also with a session from before'
);

reset role;
set local role anon;

select is(
	(
		select count(*)::integer
		from public.who_goes(array['pgtap-goes-meetup']) as answer
		where answer::text ~ 'Person|Surname|goes_discord|goes_[0-9]'
	),
	0,
	'whoever is not signed in gets no name, display name or Discord name of anyone who goes'
);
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
