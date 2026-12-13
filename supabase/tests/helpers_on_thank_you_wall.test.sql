-- pgTAP tests for the helpers on the Thank you wall (migration helpers_on_thank_you_wall): a member who stood in the
-- roster of a con is on the wall by name when they turned their name on, and otherwise only counted; someone who gave
-- and helped is there once, with their tier; a block still to come does not count yet. Everything runs in one
-- transaction that is rolled back at the end.

begin;

select plan(8);

-- The rows without a name before the test people go in, so the count below is about them alone.
create temporary table wall_before as
select count(*)::integer as anonymous from public.thank_you_wall() where name is null;

grant select on wall_before to anon;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d5000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-wall-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 5) as number;

-- 1 helped and shows their name, 2 helped and does not, 3 gave and helped, 4 is only in a block still to come, 5 shows
-- their name but neither gave nor helped. 6 helped but deleted their account.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, show_on_thank_you_wall)
values
	('65000000000000001', 'd5000000-0000-4000-8000-000000000001', 'Helper Shown', 'wall_helper_shown', 'stand_staff', true),
	('65000000000000002', 'd5000000-0000-4000-8000-000000000002', 'Helper Hidden', 'wall_helper_hidden', 'stand_staff', false),
	('65000000000000003', 'd5000000-0000-4000-8000-000000000003', 'Supporter Helper', 'wall_supporter_helper', 'stand_staff', true),
	('65000000000000004', 'd5000000-0000-4000-8000-000000000004', 'Future Helper', 'wall_future_helper', 'stand_staff', true),
	('65000000000000005', 'd5000000-0000-4000-8000-000000000005', 'Nobody Yet', 'wall_nobody', 'member', true),
	('65000000000000006', null, 'Verwijderd lid', 'wall_deleted', 'stand_staff', false);

-- Supporter Helper gave € 13 on Ko-fi: Kyoudai.
insert into public.kofi_names (name, member_id)
select 'pgtap_wall_kofi', id from public.members where discord_handle = 'wall_supporter_helper';

insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values ('kofi', 'pgtap_wall_kofi', 1300, current_date - 10, 'pgtap-wall-tx-1');

-- A con with one block that has begun and one still to come.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-wall-con', 'con', 'published', 'Heroes Made in Asia', now() - interval '1 day', now() + interval '1 day', 'Breda');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, current_date, '00:00', '23:59' from public.events where slug = 'pgtap-wall-con';

insert into public.blocks (day_id, starts_at, ends_at)
select day.id, block.starts_at, block.starts_at + interval '1 hour'
from public.con_edition_days as day
join public.events as event on event.id = day.event_id
cross join (values (now() - interval '2 hours'), (now() + interval '2 hours')) as block (starts_at)
where event.slug = 'pgtap-wall-con';

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-wall-con' and member.discord_handle like 'wall\_%' and member.discord_handle <> 'wall_nobody';

-- Everyone on the staff stood in the block that has begun, except Future Helper, who is only in the one to come.
insert into public.roster_entries (block_id, staff_id)
select block.id, staff.id
from public.staff as staff
join public.members as member on member.id = staff.member_id
join public.events as event on event.id = staff.event_id
join public.con_edition_days as day on day.event_id = event.id
join public.blocks as block on block.day_id = day.id
where event.slug = 'pgtap-wall-con'
	and (block.starts_at <= now()) = (member.discord_handle <> 'wall_future_helper');

select ok(has_function_privilege('anon', 'public.thank_you_wall()', 'execute'), 'the site may call thank_you_wall');

set local role anon;

select results_eq(
	$$ select tier::text from public.thank_you_wall() where name = 'Helper Shown' $$,
	$$ values (null::text) $$,
	'a helper who turned their name on is on the wall by name, as a helper (no tier)'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name = 'Helper Hidden' $$,
	'a helper who did not turn their name on is not on the wall by name'
);
select results_eq(
	$$ select tier::text from public.thank_you_wall() where name = 'Supporter Helper' $$,
	$$ values ('kyoudai') $$,
	'someone who gave and helped is on the wall once, with their tier'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name = 'Future Helper' $$,
	'a block still to come does not make a helper yet'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name = 'Nobody Yet' $$,
	'whoever neither gave nor helped is not on the wall, also with their name turned on'
);
select is(
	(select count(*)::integer from public.thank_you_wall() where name is null),
	(select anonymous + 1 from wall_before),
	'the helper without their name is counted, and only they: not a deleted account, not the one still to come'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name is null and tier is not null $$,
	'a row without a name never shows a tier'
);

reset role;

select * from finish();
rollback;
