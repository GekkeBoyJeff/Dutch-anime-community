-- pgTAP tests for "is vol" (migration notify_maker_when_event_is_full): whoever made a published event with a limit
-- gets one notification when its last spot is taken; not before, not a second time after a cancellation, not for a
-- spot that is only offered, not for an event without a limit and not for a concept. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(7);

-- ---------------------------------------------------------------------------------------------------
-- Test people and events, created as the database owner. Signups go in directly: the trigger fires for every way a
-- spot is taken, so the functions that take one are not needed here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e9300000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-full-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 4) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7930000000000000' || person.number,
	('e9300000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'fu_maker', 'event_manager'),
		(2, 'fu_one', 'member'),
		(3, 'fu_two', 'member'),
		(4, 'fu_three', 'member')
) as person (number, handle, rank);

insert into public.events (slug, kind, status, name, starts_at, place, signup_limit, created_by)
select seeded.slug, 'meetup', seeded.status::public.event_status, seeded.name, now() + interval '7 days', 'Den Haag',
	seeded.signup_limit, maker.id
from (
	values
		('pgtap-full-limit', 'published', 'Pgtap twee plekken', 2),
		('pgtap-full-open', 'published', 'Pgtap geen limiet', null),
		('pgtap-full-concept', 'concept', 'Pgtap concept', 1)
) as seeded (slug, status, name, signup_limit)
cross join public.members as maker
where maker.discord_handle = 'fu_maker';

-- Adds a signup for a test person on a test event.
create function pg_temp.sign_up(event_slug text, handle text, signup_status text)
returns void
language sql
as $$
	insert into public.signups (event_id, member_id, status, offer_expires_at)
	select event.id, member.id, signup_status::public.signup_status,
		case when signup_status = 'offered' then now() + interval '24 hours' end
	from public.events as event
	cross join public.members as member
	where event.slug = event_slug and member.discord_handle = handle;
$$;

-- How many "is vol" notifications the maker has about a test event.
create function pg_temp.full_notices(event_slug text)
returns integer
language sql
as $$
	select count(*)::integer
	from public.notifications as notification
	join public.events as event on event.slug = event_slug
	where notification.member_id = event.created_by
		and notification.href = '/dashboard/evenementen/evenement/?id=' || event.id
		and notification.title = event.name || ' is vol';
$$;


-- ---------------------------------------------------------------------------------------------------
-- The last spot
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_up('pgtap-full-limit', 'fu_one', 'signed_up');
select is(pg_temp.full_notices('pgtap-full-limit'), 0, 'one of two spots taken: no notification yet');

select pg_temp.sign_up('pgtap-full-limit', 'fu_two', 'offered');
select is(pg_temp.full_notices('pgtap-full-limit'), 0, 'a spot only offered to the waiting list does not make it full');

update public.signups set status = 'signed_up', offer_expires_at = null
where member_id = (select id from public.members where discord_handle = 'fu_two');
select is(pg_temp.full_notices('pgtap-full-limit'), 1, 'the maker is told once the last spot is taken');
select is(
	(select body from public.notifications where title = 'Pgtap twee plekken is vol'),
	'Alle 2 plekken zijn bezet. Wie zich nu aanmeldt, komt op de wachtlijst.',
	'the notification says what happens to who signs up now'
);

delete from public.signups where member_id = (select id from public.members where discord_handle = 'fu_one');
select pg_temp.sign_up('pgtap-full-limit', 'fu_three', 'signed_up');
select is(pg_temp.full_notices('pgtap-full-limit'), 1, 'full again after a cancellation: no second notification');


-- ---------------------------------------------------------------------------------------------------
-- No limit, or a concept
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_up('pgtap-full-open', 'fu_one', 'signed_up');
select pg_temp.sign_up('pgtap-full-open', 'fu_two', 'signed_up');
select is(pg_temp.full_notices('pgtap-full-open'), 0, 'an event without a limit is never full');

select pg_temp.sign_up('pgtap-full-concept', 'fu_one', 'signed_up');
select is(pg_temp.full_notices('pgtap-full-concept'), 0, 'a concept does not notify');

select * from finish();

rollback;
