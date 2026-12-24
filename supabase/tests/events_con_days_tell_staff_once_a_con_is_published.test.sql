-- pgTAP tests for when the staff of a con hears they are on it (migration tell_staff_once_a_con_is_published): not while
-- it is a draft, everyone once when it is published, and at once when they are added after that. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(5);

insert into public.members (discord_id, discord_name, discord_handle, rank)
values
	('79900000000000001', 'Name Surname 1', 'told_first', 'member'),
	('79900000000000002', 'Name Surname 2', 'told_later', 'member');

insert into public.events (slug, kind, name, starts_at, place)
values ('pgtap-told-con', 'con', 'Con met staff', now() + interval '30 days', 'Utrecht');

create function pg_temp.told_count(handle text)
returns integer
language sql
as $$
	select count(*)::integer
	from public.notifications as notification
	join public.members as member on member.id = notification.member_id
	where member.discord_handle = handle and notification.title = 'Je staat in de staff van Con met staff';
$$;

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-told-con' and member.discord_handle = 'told_first';

insert into public.staff (event_id, name)
select id, 'Iemand zonder account' from public.events where slug = 'pgtap-told-con';

select is(pg_temp.told_count('told_first'), 0, 'On a draft nobody is told');

update public.events set status = 'published' where slug = 'pgtap-told-con';
select is(pg_temp.told_count('told_first'), 1, 'Publishing tells who is on the staff');

update public.events set place = 'Den Haag' where slug = 'pgtap-told-con';
update public.events set status = 'published' where slug = 'pgtap-told-con';
select is(pg_temp.told_count('told_first'), 1, 'Another change does not tell them again');

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-told-con' and member.discord_handle = 'told_later';

select is(pg_temp.told_count('told_later'), 1, 'Someone added to a published con is told at once');
select is(pg_temp.told_count('told_first'), 1, 'The others are not told again');

select * from finish();

rollback;
