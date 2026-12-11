-- pgTAP tests for warns and bans without a ticket or a link (migration remove_ticket_from_warns_and_bans): the columns
-- are gone, give_warn and ban_member take only what a warn or ban is about now and only a signed-in member may call
-- them, the old calls with a ticket and a link no longer exist, and the log keeps what each step said and names a
-- ticket only for a member link.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(10);

-- ---------------------------------------------------------------------------------------------------
-- Test people, a ticket, and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000002' || lpad(number::text, 2, '0'))::uuid, 'pgtap-rwt' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4200000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000002' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'rwt_yakuza', 'yakuza'),
		(2, 'rwt_member', 'member'),
		(3, 'rwt_member2', 'member')
) as person (number, handle, rank);

insert into public.tickets (number, subject, closed_at)
values ('pgtap-rwt-ticket', 'Ruzie', now());

create function pg_temp.member_id(handle text)
returns bigint
language sql
as $$
	select id from public.members where discord_handle = handle;
$$;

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

-- ---------------------------------------------------------------------------------------------------
-- The columns and who may call the functions
-- ---------------------------------------------------------------------------------------------------

select hasnt_column('public', 'warns', 'ticket_id', 'a warn points at no ticket');
select hasnt_column('public', 'warns', 'discord_link', 'nor at a message in Discord');
select hasnt_column('public', 'bans', 'ticket_id', 'a ban points at no ticket');

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.give_warn(bigint, public.warn_colour, text)', 'execute'),
			has_function_privilege(role, 'public.ban_member(bigint, text, boolean)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false, false), ('authenticated', true, true), ('service_role', false, false)$$,
	'only a signed-in member may call give_warn and ban_member, which decide themselves who may warn and ban'
);

-- ---------------------------------------------------------------------------------------------------
-- Warning, banning and linking, and what the log says
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('rwt_yakuza');

select lives_ok(
	format('select public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'')', pg_temp.member_id('rwt_member')),
	'a yakuza gives a warn with only its colour and reason'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', null, null)', pg_temp.member_id('rwt_member')),
	'42883',
	null,
	'the old warn with a ticket and a link no longer exists'
);
select lives_ok(
	format('select public.ban_member(%s, ''Tweede rode warn'')', pg_temp.member_id('rwt_member2')),
	'a yakuza bans with only a reason'
);
select throws_ok(
	format('select public.ban_member(%s, ''x'', null, true)', pg_temp.member_id('rwt_member')),
	'42883',
	null,
	'nor the old ban with a ticket'
);
select lives_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, ticket_id) values (%s, %s, ''fight'', ''Ruzie over spoilers'', %s)',
		pg_temp.member_id('rwt_member'),
		pg_temp.member_id('rwt_member2'),
		(select id from public.tickets where number = 'pgtap-rwt-ticket')
	),
	'a member link still points at a ticket'
);

reset role;
select results_eq(
	format(
		'select action, array(select key from jsonb_object_keys(details) as key order by key) from public.audit_log where subject_member_id in (%s, %s) order by action',
		pg_temp.member_id('rwt_member'),
		pg_temp.member_id('rwt_member2')
	),
	$$values
		('ban_given', array['also_in_discord', 'reason']),
		('link_added', array['kind', 'other_member_id', 'ticket']),
		('warn_given', array['colour', 'is_combined', 'reason'])$$,
	'the log keeps what each step said, and names a ticket only for a member link'
);

select * from finish();

rollback;
