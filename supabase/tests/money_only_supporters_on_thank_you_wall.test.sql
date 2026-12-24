-- pgTAP tests for the Thank you wall of who gave only (migration only_supporters_on_thank_you_wall): switching your
-- name on is refused without a Ko-fi donation, also for a helper, and allowed for any amount; switching it off and
-- saving other fields always work; the wall names and counts only who gave, below the first tier without one;
-- my_support() tells the signed-in member about their own support and nobody else's; who_goes() follows its own
-- choice, not the wall's. Everything runs in one transaction that is rolled back at the end.

begin;

select plan(25);

-- The rows without a name before the test people go in, so the count below is about them alone.
create temporary table wall_before as
select count(*)::integer as anonymous from public.thank_you_wall() where name is null;

grant select on wall_before to anon;

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('d7000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-support-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 10) as number;

-- 1 gives € 5 in two donations, 2 gives € 13 and keeps their name off, 3 and 4 helped at a con and 3 had their name on
-- under the old rule, 5 neither gave nor helped, 6 gave € 13 under a Ko-fi name that is linked to 7 later on, 8 shows
-- that they go, 9 only has their name on for the wall and 10 gives € 2, less than the first tier. 11 gave but deleted
-- their account.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, show_on_thank_you_wall, shows_in_who_goes)
values
	('67000000000000001', 'd7000000-0000-4000-8000-000000000001', 'Giver Shown', 'support_giver', 'member', false, false),
	('67000000000000002', 'd7000000-0000-4000-8000-000000000002', 'Giver Hidden', 'support_hidden', 'member', false, false),
	('67000000000000003', 'd7000000-0000-4000-8000-000000000003', 'Wall Helper', 'support_helper', 'stand_staff', true, false),
	('67000000000000004', 'd7000000-0000-4000-8000-000000000004', 'Helper Off', 'support_helper_off', 'stand_staff', false, false),
	('67000000000000005', 'd7000000-0000-4000-8000-000000000005', 'Nobody Yet', 'support_nobody', 'member', false, false),
	('67000000000000006', 'd7000000-0000-4000-8000-000000000006', 'Relinked Giver', 'support_relinked', 'member', true, false),
	('67000000000000007', 'd7000000-0000-4000-8000-000000000007', 'New Owner', 'support_new_owner', 'member', false, false),
	('67000000000000008', 'd7000000-0000-4000-8000-000000000008', 'Goer Shown', 'support_goer', 'member', false, true),
	('67000000000000009', 'd7000000-0000-4000-8000-000000000009', 'Waller Only', 'support_waller', 'member', true, false),
	('67000000000000010', 'd7000000-0000-4000-8000-000000000010', 'Small Giver', 'support_small', 'member', false, false),
	('67000000000000011', null, 'Verwijderd lid', 'support_deleted', 'member', false, false);

insert into public.kofi_names (name, member_id)
select kofi.name, member.id
from (
	values
		('pgtap_support_giver', 'support_giver'),
		('pgtap_support_hidden', 'support_hidden'),
		('pgtap_support_relinked', 'support_relinked'),
		('pgtap_support_small', 'support_small'),
		('pgtap_support_deleted', 'support_deleted')
) as kofi (name, handle)
join public.members as member on member.discord_handle = kofi.handle;

insert into public.incomes (kind, source, amount_cents, received_on, kofi_transaction_id)
values
	('kofi', 'pgtap_support_giver', 300, current_date - 20, 'pgtap-support-tx-1'),
	('kofi', 'pgtap_support_giver', 200, current_date - 5, 'pgtap-support-tx-2'),
	('kofi', 'pgtap_support_hidden', 1300, current_date - 10, 'pgtap-support-tx-3'),
	('kofi', 'pgtap_support_relinked', 1300, current_date - 10, 'pgtap-support-tx-4'),
	('kofi', 'pgtap_support_small', 200, current_date - 3, 'pgtap-support-tx-5'),
	('kofi', 'pgtap_support_deleted', 1300, current_date - 10, 'pgtap-support-tx-6');

-- A con where both helpers stood in a block that has begun.
insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-support-con', 'con', 'published', 'Heroes Made in Asia', now() - interval '1 day', now() + interval '1 day', 'Breda');

insert into public.con_edition_days (event_id, day, opens_at, closes_at)
select id, current_date, '00:00', '23:59' from public.events where slug = 'pgtap-support-con';

insert into public.blocks (day_id, starts_at, ends_at)
select day.id, now() - interval '2 hours', now() - interval '1 hour'
from public.con_edition_days as day
join public.events as event on event.id = day.event_id
where event.slug = 'pgtap-support-con';

insert into public.staff (event_id, member_id)
select event.id, member.id
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-support-con' and member.discord_handle in ('support_helper', 'support_helper_off');

insert into public.roster_entries (block_id, staff_id)
select block.id, staff.id
from public.staff as staff
join public.con_edition_days as day on day.event_id = staff.event_id
join public.blocks as block on block.day_id = day.id
join public.members as member on member.id = staff.member_id
where member.discord_handle in ('support_helper', 'support_helper_off');

-- A meetup that Goer Shown and Waller Only signed up for.
insert into public.events (slug, kind, status, name, starts_at, place)
values ('pgtap-support-meetup', 'meetup', 'published', 'Spelletjesmiddag', now() + interval '7 days', 'Den Haag');

insert into public.signups (event_id, member_id, status)
select event.id, member.id, 'signed_up'
from public.events as event
cross join public.members as member
where event.slug = 'pgtap-support-meetup' and member.discord_handle in ('support_goer', 'support_waller');

-- Signs in as a test person: their user id in the JWT claims (what auth.uid() reads) and the authenticated role.
create function pg_temp.sign_in(handle text)
returns void
language plpgsql
as $$
declare
	user_id uuid;
begin
	reset role;
	select auth_user_id into user_id from public.members where discord_handle = handle;
	perform set_config('request.jwt.claims', json_build_object('sub', user_id, 'role', 'authenticated')::text, true);
	set local role authenticated;
end;
$$;

-- Back to the database owner, with no signed-in user.
create function pg_temp.sign_out()
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '', true);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- Switching your name on and off
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('support_nobody');
select throws_ok(
	$$ update public.members set show_on_thank_you_wall = true where discord_handle = 'support_nobody' $$,
	'23514',
	null,
	'whoever never gave cannot switch their name on'
);

select pg_temp.sign_in('support_helper_off');
select throws_ok(
	$$ update public.members set show_on_thank_you_wall = true where discord_handle = 'support_helper_off' $$,
	'23514',
	null,
	'a helper who never gave cannot switch their name on'
);

select pg_temp.sign_in('support_giver');
select lives_ok(
	$$ update public.members set show_on_thank_you_wall = true where discord_handle = 'support_giver' $$,
	'a supporter of € 5 in total switches their name on'
);

select pg_temp.sign_in('support_small');
select lives_ok(
	$$ update public.members set show_on_thank_you_wall = true where discord_handle = 'support_small' $$,
	'whoever gave less than the first tier switches their name on too'
);

-- Geld links the Ko-fi name of Relinked Giver to someone else: they keep the switch on, without a donation.
select pg_temp.sign_out();
update public.kofi_names
set member_id = (select id from public.members where discord_handle = 'support_new_owner')
where name = 'pgtap_support_relinked';

select pg_temp.sign_in('support_relinked');
select lives_ok(
	$$ update public.members set display_name = 'Relinked', show_on_thank_you_wall = true where discord_handle = 'support_relinked' $$,
	'with the switch on and the donations gone, saving the whole form still works'
);
select lives_ok(
	$$ update public.members set show_on_thank_you_wall = false where discord_handle = 'support_relinked' $$,
	'switching it off always works, also without a donation'
);


-- ---------------------------------------------------------------------------------------------------
-- The wall
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();
set local role anon;

select results_eq(
	$$ select name, tier::text from public.thank_you_wall() where name in ('Giver Shown', 'Small Giver') $$,
	$$ values ('Giver Shown', 'shatei'), ('Small Giver', null) $$,
	'who switched their name on is on the wall with their tier, and who gave less than the first tier after the tiers'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name = 'Wall Helper' $$,
	'a helper who never gave is not on the wall, also with their name switched on'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name = 'Waller Only' $$,
	'whoever has the switch on without a donation is not on the wall'
);
select is(
	(select count(*)::integer from public.thank_you_wall() where name is null),
	(select anonymous + 2 from wall_before),
	'only who gave and has their name off is counted: not a helper, a deleted account or donations gone with their Ko-fi name'
);
select is_empty(
	$$ select * from public.thank_you_wall() where name is null and tier is not null $$,
	'a row without a name never shows a tier'
);

reset role;


-- ---------------------------------------------------------------------------------------------------
-- my_support()
-- ---------------------------------------------------------------------------------------------------

select ok(not has_function_privilege('anon', 'public.my_support()', 'execute'), 'anon cannot ask for anyone''s support');
select ok(has_function_privilege('authenticated', 'public.my_support()', 'execute'), 'a signed-in member asks for their own');
select hasnt_function('public', 'my_supporter_tier', 'my_supporter_tier() is gone: my_support() gives the tier');

select pg_temp.sign_in('support_giver');
select results_eq(
	$$ select tier::text, since, total_cents, may_be_on_thank_you_wall from public.my_support() $$,
	$$ values ('shatei', current_date - 20, 500::bigint, true) $$,
	'a supporter gets their tier, their first donation and the total of every donation ever'
);

select pg_temp.sign_in('support_small');
select results_eq(
	$$ select tier::text, since, total_cents, may_be_on_thank_you_wall from public.my_support() $$,
	$$ values (null::text, current_date - 3, 200::bigint, true) $$,
	'whoever gave less than the first tier gets no tier, but their donation, total and a place on the wall'
);

select pg_temp.sign_in('support_nobody');
select results_eq(
	$$ select tier::text, since, total_cents, may_be_on_thank_you_wall from public.my_support() $$,
	$$ values (null::text, null::date, 0::bigint, false) $$,
	'whoever never gave gets no tier, no date and 0, never anyone else''s donations'
);

select pg_temp.sign_in('support_relinked');
select results_eq(
	$$ select tier::text, total_cents, may_be_on_thank_you_wall from public.my_support() $$,
	$$ values (null::text, 0::bigint, false) $$,
	'the donations follow their Ko-fi name: after it was linked to someone else, they are gone'
);

select pg_temp.sign_in('support_new_owner');
select results_eq(
	$$ select tier::text, total_cents from public.my_support() $$,
	$$ values ('kyoudai', 1300::bigint) $$,
	'and the member it is linked to now gets them'
);


-- The rule the migration used to switch off the names of who never gave: any donation keeps a name on.
select pg_temp.sign_out();
select ok(
	private.may_be_on_thank_you_wall((select id from public.members where discord_handle = 'support_small')),
	'a donation below the first tier keeps a name on the wall'
);
select ok(
	not private.may_be_on_thank_you_wall((select id from public.members where discord_handle = 'support_waller')),
	'without any donation the name is switched off'
);


-- ---------------------------------------------------------------------------------------------------
-- Who goes, by its own choice
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_out();
set local role anon;

select is(
	(select face_names from public.who_goes(array['pgtap-support-meetup'])),
	array['Goer'],
	'who goes shows whoever chose to show that they go, and not whoever only has their name on the wall'
);
select is(
	(select going from public.who_goes(array['pgtap-support-meetup'])),
	2,
	'both are counted'
);

reset role;

select pg_temp.sign_in('support_goer');
select lives_ok(
	$$ update public.members set shows_in_who_goes = false where discord_handle = 'support_goer' $$,
	'a member changes their own choice for who goes'
);
select is(
	(select shows_in_who_goes from public.members where discord_handle = 'support_goer'),
	false,
	'and reads it back'
);

select pg_temp.sign_out();

select * from finish();
rollback;
