-- pgTAP tests for an edition's own Informatie (migration let_an_edition_change_its_information): the event team saves
-- what differs from the convention at once (a part hidden, a part changed, a part of its own), the staff of the edition
-- reads it and a plain member does not, the staff may not change it, a part of another convention and a part of its own
-- without a name are refused, the staff gets the name of who changed it, removing the convention's part takes its
-- change along, and who may call the function.
-- Everything runs in one transaction that is rolled back at the end.

begin;

select plan(10);

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e4100000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-edition-info-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 3) as number;

-- Someone on the staff of the edition, a yakuza (the event team, without Cons) and a member with neither.
insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank)
select '7410000000000000' || person.number,
	('e4100000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank
from (
	values
		(1, 'ei_staff', 'stand_staff'),
		(2, 'ei_yakuza', 'yakuza'),
		(3, 'ei_member', 'member')
) as person (number, handle, rank);

update public.module_access set access = 'none' where rank in ('member', 'stand_staff', 'yakuza') and module = 'cons';

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

insert into public.events (slug, kind, status, name, starts_at, ends_at, place)
values ('pgtap-edition-info', 'con', 'published', 'Con A', now() + interval '30 days', now() + interval '31 days', 'Jaarbeurs Utrecht');

insert into public.conventions (name, short_name, has_stand, has_events, place)
values
	('Con A edition info', 'CA', true, false, 'Jaarbeurs Utrecht'),
	('Con B edition info', 'CB', true, false, 'World Forum, Den Haag');

update public.con_editions
set convention_id = (select id from public.conventions where name = 'Con A edition info')
where event_id = (select id from public.events where slug = 'pgtap-edition-info');

insert into public.staff (event_id, member_id)
select id, pg_temp.member_id('ei_staff') from public.events where slug = 'pgtap-edition-info';

insert into public.convention_practical_parts (convention_id, position, title, facts)
select convention.id, part.position, part.title, '[]'
from public.conventions as convention
join (
	values
		('Con A edition info', 1, 'Parkeren en ov'),
		('Con A edition info', 2, 'Opbouw en afbouw'),
		('Con B edition info', 1, 'De stand')
) as part (convention_name, position, title) on part.convention_name = convention.name;

-- Ids, read as the owner, for whoever signs in.
select set_config('pgtap.event', (select id::text from public.events where slug = 'pgtap-edition-info'), true);
select set_config('pgtap.parking', (select id::text from public.convention_practical_parts where title = 'Parkeren en ov'), true);
select set_config('pgtap.setup', (select id::text from public.convention_practical_parts where title = 'Opbouw en afbouw'), true);
select set_config('pgtap.other', (select id::text from public.convention_practical_parts where title = 'De stand'), true);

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

-- What the edition holds, as one line per row in its order.
create function pg_temp.edition_rows()
returns text
language sql
security definer
as $$
	select coalesce(string_agg(
		concat_ws(' ', part.position, coalesce(convention_part.title, '(eigen)'), case when part.is_hidden then 'verborgen' end, part.title, part.icon),
		' | ' order by part.position
	), '(niets)')
	from public.edition_practical_parts as part
	left join public.convention_practical_parts as convention_part on convention_part.id = part.convention_part_id
	where part.event_id = current_setting('pgtap.event')::bigint;
$$;

select pg_temp.sign_in('ei_yakuza');

select lives_ok(
	$$
		select public.set_edition_practical(current_setting('pgtap.event')::bigint, jsonb_build_array(
			jsonb_build_object('convention_part_id', current_setting('pgtap.parking')::bigint, 'is_hidden', true),
			jsonb_build_object('convention_part_id', current_setting('pgtap.setup')::bigint, 'title', 'Opbouw', 'icon', 'clock', 'facts', '[{"label": "Opbouw", "value": "Vrijdag 10:00"}]'::jsonb),
			jsonb_build_object('title', 'Cosplaywedstrijd', 'icon', 'info', 'facts', '[{"label": "", "value": "Zaterdag om 14:00"}]'::jsonb)
		))
	$$,
	'the event team saves what differs for the edition'
);
select is(
	pg_temp.edition_rows(),
	'1 Parkeren en ov verborgen | 2 Opbouw en afbouw Opbouw clock | 3 (eigen) Cosplaywedstrijd info',
	'a part hidden, a part changed and a part of its own, in the order sent'
);

select pg_temp.sign_in('ei_staff');
select is(
	(select count(*)::int from public.edition_practical_parts where event_id = current_setting('pgtap.event')::bigint),
	3,
	'the staff of the edition reads it'
);
select throws_ok(
	$$ select public.set_edition_practical(current_setting('pgtap.event')::bigint, '[]'::jsonb) $$,
	'42501', null, 'but may not change it'
);

select pg_temp.sign_in('ei_member');
select is(
	(select count(*)::int from public.edition_practical_parts),
	0,
	'a plain member reads nothing of it'
);

select pg_temp.sign_in('ei_yakuza');
select throws_ok(
	$$
		select public.set_edition_practical(current_setting('pgtap.event')::bigint, jsonb_build_array(
			jsonb_build_object('convention_part_id', current_setting('pgtap.other')::bigint, 'is_hidden', true)
		))
	$$,
	'42501', null, 'a part of another convention is refused'
);
select throws_ok(
	$$
		select public.set_edition_practical(current_setting('pgtap.event')::bigint, jsonb_build_array(
			jsonb_build_object('facts', '[]'::jsonb)
		))
	$$,
	'23514', null, 'a part of its own without a name is refused'
);

select pg_temp.sign_in('ei_staff');
select results_eq(
	$$ select name from public.cons_people(array[pg_temp.member_id('ei_yakuza')]) $$,
	$$ values ('Name Surname 2') $$,
	'the staff gets the name of who changed the edition last'
);

reset role;
delete from public.convention_practical_parts where title = 'Opbouw en afbouw';
select is(
	pg_temp.edition_rows(),
	'1 Parkeren en ov verborgen | 3 (eigen) Cosplaywedstrijd info',
	'removing the convention''s part takes its change for the edition along'
);

select results_eq(
	$$
		select role, has_function_privilege(role, 'public.set_edition_practical(bigint, jsonb)', 'execute')
		from (values ('anon'), ('authenticated')) as caller (role)
		order by role
	$$,
	$$ values ('anon', false), ('authenticated', true) $$,
	'only a signed-in member may call it'
);

select * from finish();
rollback;
