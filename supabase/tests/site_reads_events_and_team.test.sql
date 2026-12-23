-- pgTAP tests for what the site's build reads as anon (migration site_reads_events_and_team): published events and
-- their programme, never a concept, who made it, an address or a programme's host; the host of a published event
-- through event_hosts(); the team through team_members(), with only who belongs in it; and the two checks it uses:
-- who is in the team (private.is_in_team()) and the roles that build the site that a member holds
-- (private.site_roles()). Everything runs in one transaction that is rolled back at the end.

begin;

select plan(26);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d4000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-site-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 9) as number;

-- 1 hosts with a Discord photo, 2 hosts but chose Amelia for their card, 3 is stand-staff, 4 is a member who edits the
-- site, 5 a member who is only treasurer, 6 a plain member. 7 deleted their account, 8 left the server, 9 is a yakuza
-- and the treasurer.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, discord_avatar_url, display_name, card_photo, rank, in_server)
values
	('64000000000000001', 'd4000000-0000-4000-8000-000000000001', 'Name Surname 1', 'site_host', 'https://cdn.example/1.png', 'Host Name', 'discord', 'event_manager', true),
	('64000000000000002', 'd4000000-0000-4000-8000-000000000002', 'Name Surname 2', 'site_amelia', 'https://cdn.example/2.png', null, 'amelia', 'event_manager', true),
	('64000000000000003', 'd4000000-0000-4000-8000-000000000003', 'Name Surname 3', 'site_staff', null, null, 'discord', 'stand_staff', true),
	('64000000000000004', 'd4000000-0000-4000-8000-000000000004', 'Name Surname 4', 'site_editor', null, null, 'discord', 'member', true),
	('64000000000000005', 'd4000000-0000-4000-8000-000000000005', 'Name Surname 5', 'site_treasurer', null, null, 'discord', 'member', true),
	('64000000000000006', 'd4000000-0000-4000-8000-000000000006', 'Name Surname 6', 'site_member', null, null, 'discord', 'member', true),
	('64000000000000007', null, 'Verwijderd lid', 'site_deleted', null, null, 'discord', 'yakuza', true),
	('64000000000000008', 'd4000000-0000-4000-8000-000000000008', 'Name Surname 8', 'site_left', null, null, 'discord', 'yakuza', false),
	('64000000000000009', 'd4000000-0000-4000-8000-000000000009', 'Name Surname 9', 'site_yakuza_treasurer', null, null, 'discord', 'yakuza', true);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'site_editor'
union all
select id, 'treasurer'::public.internal_role from public.members where discord_handle in ('site_treasurer', 'site_yakuza_treasurer');

insert into public.events (slug, kind, status, name, starts_at, ends_at, place, created_by)
values
	('pgtap-site-published', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '10 days', null, 'Den Haag', (select id from public.members where discord_handle = 'site_host')),
	('pgtap-site-concept', 'meetup', 'concept', 'Kerstmiddag', now() + interval '30 days', null, 'Utrecht', (select id from public.members where discord_handle = 'site_host')),
	('pgtap-site-amelia', 'online', 'published', 'Watchparty', now() + interval '3 days', null, 'Discord #bioscoop', (select id from public.members where discord_handle = 'site_amelia')),
	('pgtap-site-deleted', 'online', 'published', 'Anime-avond', now() + interval '4 days', null, 'Discord #bioscoop', (select id from public.members where discord_handle = 'site_deleted')),
	('pgtap-site-con', 'con', 'published', 'Dutch Comic Con zomer', now() - interval '60 days', now() - interval '59 days', 'Jaarbeurs Utrecht', null);

insert into public.event_addresses (event_id, address)
select id, 'Spuistraat 1, Den Haag' from public.events where slug = 'pgtap-site-published';

insert into public.programme_items (event_id, starts_at, title, host_member_id)
select id, '14:00', 'Codenames-tafel', (select id from public.members where discord_handle = 'site_staff')
from public.events
where slug in ('pgtap-site-published', 'pgtap-site-concept');

-- The stand-staff's card was scanned on both days of the con.
insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, (starts_at at time zone 'Europe/Amsterdam')::date + offset_days, '10:00', '17:00'
from public.events
cross join generate_series(0, 1) as offset_days
where slug = 'pgtap-site-con';

insert into public.scans (event_id, day_id, member_id, is_first_visit, scanned_at)
select day.event_id, day.id, member.id, day.day = (select min(day) from public.con_edition_days where event_id = day.event_id),
	(day.day + day.opens_at) at time zone 'Europe/Amsterdam'
from public.con_edition_days as day
join public.events as event on event.id = day.event_id
cross join public.members as member
where event.slug = 'pgtap-site-con' and member.discord_handle = 'site_staff';

update public.members set about = 'Ik sta graag op de stand.' where discord_handle = 'site_staff';

-- The team row of one test person, or nothing when they are not in the team.
create function pg_temp.team_row(member_handle text)
returns table (photo_url text, site_roles public.internal_role[], visits integer)
language sql
as $$
	select photo_url, site_roles, visits from public.team_members() where handle = member_handle;
$$;

create function pg_temp.host_of(event_slug text)
returns table (name text, photo_url text, rank public.member_rank)
language sql
as $$
	select host.name, host.photo_url, host.rank
	from public.event_hosts() as host
	join public.events as event on event.id = host.event_id
	where event.slug = event_slug;
$$;

set local role anon;


-- ---------------------------------------------------------------------------------------------------
-- Events and their programme
-- ---------------------------------------------------------------------------------------------------

select is(
	(select count(*)::integer from public.events where slug = 'pgtap-site-published'),
	1, 'the site reads a published event'
);
select is(
	(select count(*)::integer from public.events where slug = 'pgtap-site-concept'),
	0, 'the site never reads a concept'
);
select throws_ok(
	$$ select created_by from public.events $$,
	'42501', null, 'the site cannot read who made an event'
);
select throws_ok(
	$$ select address from public.event_addresses $$,
	'42501', null, 'the site never reads an address'
);
select is(
	(select count(*)::integer from public.programme_items as item join public.events as event on event.id = item.event_id where event.slug = 'pgtap-site-published'),
	1, 'the site reads the programme of a published event'
);
select is(
	(select count(*)::integer from public.programme_items where event_id = (select id from public.events where slug = 'pgtap-site-concept')),
	0, 'the site never reads the programme of a concept'
);
select throws_ok(
	$$ select host_member_id from public.programme_items $$,
	'42501', null, 'the site cannot read who runs a part of the programme'
);


-- ---------------------------------------------------------------------------------------------------
-- event_hosts()
-- ---------------------------------------------------------------------------------------------------

select ok(has_function_privilege('anon', 'public.event_hosts()', 'execute'), 'the site may call event_hosts');
select results_eq(
	$$ select name, photo_url, rank::text from pg_temp.host_of('pgtap-site-published') $$,
	$$ values ('Host Name', 'https://cdn.example/1.png', 'event_manager') $$,
	'the host of a published event, with the name they chose, their photo and their rank'
);
select is_empty(
	$$ select * from pg_temp.host_of('pgtap-site-concept') $$,
	'no host of a concept'
);
select results_eq(
	$$ select name, photo_url from pg_temp.host_of('pgtap-site-amelia') $$,
	$$ values ('Name Surname 2', null::text) $$,
	'no Discord photo of a host who chose Amelia for their card'
);
select is_empty(
	$$ select * from pg_temp.host_of('pgtap-site-deleted') $$,
	'no host whose account was deleted'
);


-- ---------------------------------------------------------------------------------------------------
-- team_members()
-- ---------------------------------------------------------------------------------------------------

select ok(has_function_privilege('anon', 'public.team_members()', 'execute'), 'the site may call team_members');
select results_eq(
	$$ select site_roles, visits from pg_temp.team_row('site_staff') $$,
	$$ values ('{}'::public.internal_role[], 2) $$,
	'stand-staff is in the team, with their visits to the stand'
);
select results_eq(
	$$ select site_roles from pg_temp.team_row('site_editor') $$,
	$$ values ('{editor}'::public.internal_role[]) $$,
	'a member who edits the site is in the team, as editor'
);
select is_empty($$ select * from pg_temp.team_row('site_treasurer') $$, 'a member who is only treasurer is not');
select is_empty($$ select * from pg_temp.team_row('site_member') $$, 'a plain member is not');
select is_empty($$ select * from pg_temp.team_row('site_left') $$, 'someone who left the server is not');
select is_empty($$ select * from pg_temp.team_row('site_deleted') $$, 'someone who deleted their account is not');
select results_eq(
	$$ select site_roles from pg_temp.team_row('site_yakuza_treasurer') $$,
	$$ values ('{}'::public.internal_role[]) $$,
	'a yakuza who is treasurer is in the team, without the treasurer role'
);
select ok(
	(select not ('tier' = any(proargnames)) from pg_proc where oid = 'public.team_members()'::regprocedure),
	'team_members gives no supporter tier'
);
select results_eq(
	$$ select about from public.team_members() where handle = 'site_staff' $$,
	$$ values ('Ik sta graag op de stand.'::text) $$,
	'team_members gives the words someone wrote about themselves, for the back of their card'
);
select results_eq(
	$$ select photo_url from pg_temp.team_row('site_amelia') $$,
	$$ values (null::text) $$,
	'no Discord photo of someone who chose Amelia for their card'
);

reset role;


-- ---------------------------------------------------------------------------------------------------
-- Who is in the team, and their roles that build the site
-- ---------------------------------------------------------------------------------------------------

select results_eq(
	$$
		select discord_handle, private.is_in_team(id)
		from public.members
		where discord_handle in ('site_staff', 'site_editor', 'site_treasurer', 'site_member')
		order by discord_handle
	$$,
	$$ values ('site_editor', true), ('site_member', false), ('site_staff', true), ('site_treasurer', false) $$,
	'is_in_team() counts a team rank or a role that builds the site, never a plain member, also as treasurer'
);
select is(
	private.site_roles((select id from public.members where discord_handle = 'site_editor')),
	'{editor}'::public.internal_role[],
	'site_roles() gives the roles that build the site that a member holds'
);
select is(
	private.site_roles((select id from public.members where discord_handle = 'site_treasurer')),
	'{}'::public.internal_role[],
	'site_roles() leaves out every other role, such as treasurer'
);

select * from finish();
rollback;
