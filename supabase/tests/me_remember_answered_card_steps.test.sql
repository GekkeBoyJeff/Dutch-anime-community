-- pgTAP tests for the steps of a new member's card: all still to do, answered on their own row and nobody else's, 280
-- characters about themselves, and all to do again once the account is gone.

begin;

select plan(6);

insert into auth.users (id, email) values
	('00000000-0000-0000-0000-00000000a0b1', 'pgtap-steps@example.com'),
	('00000000-0000-0000-0000-00000000a0b2', 'pgtap-steps-other@example.com');

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle)
values
	('900000000000000811', '00000000-0000-0000-0000-00000000a0b1', 'Name', 'pgtap_steps'),
	('900000000000000812', '00000000-0000-0000-0000-00000000a0b2', 'Other', 'pgtap_steps_other');

create function pg_temp.answered(handle text) returns public.card_step[] language sql as $$
	select answered_card_steps from public.members where discord_handle = handle
$$;

select is(pg_temp.answered('pgtap_steps'), '{}'::public.card_step[], 'a new member has answered no step yet');

set local role authenticated;
set local request.jwt.claims to '{"sub": "00000000-0000-0000-0000-00000000a0b1", "role": "authenticated"}';

select lives_ok(
	$$ update public.members set favourite_anime = null, answered_card_steps = '{name,anime}' where discord_handle = 'pgtap_steps' $$,
	'a member answers steps on their own row, also without a favourite anime'
);
select is(pg_temp.answered('pgtap_steps'), '{name,anime}'::public.card_step[], 'the answered steps are kept');

update public.members set answered_card_steps = '{name}' where discord_handle = 'pgtap_steps_other';

-- That more than 280 is refused is tested in access_members_and_access.test.sql.
select lives_ok(
	$$ update public.members set about = repeat('a', 280) where discord_handle = 'pgtap_steps' $$,
	'280 characters about yourself fit'
);

reset role;

select is(pg_temp.answered('pgtap_steps_other'), '{}'::public.card_step[], 'nobody answers a step for someone else');
select private.remove_site_account(id) from public.members where discord_handle = 'pgtap_steps';
select is(pg_temp.answered('pgtap_steps'), '{}'::public.card_step[], 'once the account is gone, every step is to do again');

select * from finish();

rollback;
