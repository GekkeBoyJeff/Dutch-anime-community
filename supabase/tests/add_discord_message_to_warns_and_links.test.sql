-- pgTAP tests for the message in Discord a warn or a member link is about (migration
-- add_discord_message_to_warns_and_links): give_warn takes it or leaves it out, only a link to a message in Discord is
-- stored, a yakuza adds a link with one, and a member still adds none. Everything runs in one transaction that is
-- rolled back at the end.

begin;

select plan(12);

-- ---------------------------------------------------------------------------------------------------
-- Test people and helpers
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('c0000000-0000-4000-8000-0000000003' || lpad(number::text, 2, '0'))::uuid, 'pgtap-dmw' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '4300000000000000' || lpad(person.number::text, 2, '0'),
	('c0000000-0000-4000-8000-0000000003' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname',
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'dmw_yakuza', 'yakuza'),
		(2, 'dmw_member', 'member'),
		(3, 'dmw_member2', 'member')
) as person (number, handle, rank);

-- A lookup as the database owner (security definer), so it also works while signed in as someone who may not read
-- members.
create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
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
-- The columns and who may call give_warn
-- ---------------------------------------------------------------------------------------------------

select has_column('public', 'warns', 'discord_message_url', 'a warn may point at a message in Discord');
select has_column('public', 'member_links', 'discord_message_url', 'and so may a member link');

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.give_warn(bigint, public.warn_colour, text, text)', 'execute')
		from (values ('anon'), ('authenticated'), ('service_role')) as caller (role)
		order by role
	$$,
	$$values ('anon', false), ('authenticated', true), ('service_role', false)$$,
	'only a signed-in member may call give_warn, which decides itself who may warn'
);

-- ---------------------------------------------------------------------------------------------------
-- Warns with and without a message
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('dmw_yakuza');

select lives_ok(
	format(
		'select public.give_warn(%s, ''yellow'', ''Spoilers zonder spoilertag'', ''https://discord.com/channels/1/2/3'')',
		pg_temp.member_id('dmw_member')
	),
	'a yakuza gives a warn with the message it is about'
);
select lives_ok(
	format('select public.give_warn(%s, ''red'', ''Schelden'')', pg_temp.member_id('dmw_member2')),
	'and one without, leaving the message out'
);
select lives_ok(
	format('select public.give_warn(%s, ''red'', ''Schelden'', ''  '')', pg_temp.member_id('dmw_member')),
	'or leaving it empty'
);
select throws_ok(
	format('select public.give_warn(%s, ''yellow'', ''x'', ''https://example.com/channels/1/2/3'')', pg_temp.member_id('dmw_member2')),
	'23514',
	null,
	'an address that is not a message in Discord is refused'
);

reset role;
select results_eq(
	format(
		'select reason, discord_message_url from public.warns where member_id in (%s, %s) order by id',
		pg_temp.member_id('dmw_member'),
		pg_temp.member_id('dmw_member2')
	),
	$$values
		('Spoilers zonder spoilertag', 'https://discord.com/channels/1/2/3'),
		('Schelden', null),
		('Schelden', null)$$,
	'each warn keeps its message, an empty one as none'
);

-- ---------------------------------------------------------------------------------------------------
-- Member links with a message
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('dmw_yakuza');

select lives_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, discord_message_url) values (%s, %s, ''drove_away'', ''Joeg iemand weg'', ''https://discord.com/channels/1/2/4'')',
		pg_temp.member_id('dmw_member'),
		pg_temp.member_id('dmw_member2')
	),
	'a yakuza adds a link with the message it is about'
);
select throws_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, discord_message_url) values (%s, %s, ''fight'', ''Ruzie'', ''discord.com/channels/1/2/5'')',
		pg_temp.member_id('dmw_member'),
		pg_temp.member_id('dmw_member2')
	),
	'23514',
	null,
	'a link to anything but a message in Discord is refused'
);
select is(
	(select discord_message_url from public.member_links where note = 'Joeg iemand weg'),
	'https://discord.com/channels/1/2/4',
	'the link keeps its message'
);

select pg_temp.sign_in('dmw_member');

select throws_ok(
	format(
		'insert into public.member_links (member_id, other_member_id, kind, note, discord_message_url) values (%s, %s, ''fight'', ''x'', ''https://discord.com/channels/1/2/6'')',
		pg_temp.member_id('dmw_member2'),
		pg_temp.member_id('dmw_yakuza')
	),
	'42501',
	null,
	'a member still adds no link'
);

select * from finish();

rollback;
