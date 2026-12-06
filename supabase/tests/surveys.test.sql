-- pgTAP tests for Enquêtes (migration create_surveys): who reads and writes surveys and questions; that a concept is
-- Inhoud's alone and a sent survey no longer changes; that sending opens it, notifies the audience and logs it; that an
-- anonymous response is never linked to the member, not even through a column a reader could join on; that the
-- answers are never readable without edit access to Inhoud; that each member answers once (account mode changes its
-- own answers instead); that a visitor without an account reads a sent survey, answers anonymously or with a typed
-- Discord name, and is held to 20 answers per internet address; and that a closed survey refuses answers. Everything
-- runs in one transaction that is rolled back at the end.

begin;

select plan(76);

-- ---------------------------------------------------------------------------------------------------
-- Test people, created as the database owner so RLS does not get in the way here.
-- ---------------------------------------------------------------------------------------------------

insert into auth.users (id, email, raw_app_meta_data, raw_user_meta_data)
select ('e8000000-0000-4000-8000-0000000000' || lpad(number::text, 2, '0'))::uuid, 'pgtap-surveys-' || number || '@test.invalid', '{"provider": "email"}', '{}'
from generate_series(1, 6) as number;

insert into public.members (discord_id, auth_user_id, discord_name, discord_handle, rank, in_server)
select '7800000000000000' || person.number,
	('e8000000-0000-4000-8000-0000000000' || lpad(person.number::text, 2, '0'))::uuid,
	'Name Surname ' || person.number,
	person.handle,
	person.rank::public.member_rank,
	true
from (
	values
		(1, 'sv_member', 'member'),
		(2, 'sv_member_two', 'member'),
		(3, 'sv_yakuza', 'yakuza'),
		(4, 'sv_editor', 'stand_staff'),
		(5, 'sv_event_manager', 'event_manager'),
		(6, 'sv_member_three', 'member')
) as person (number, handle, rank);

insert into public.member_internal_roles (member_id, internal_role)
select id, 'editor'::public.internal_role from public.members where discord_handle = 'sv_editor';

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

-- The ids of test rows. Security definer, so they find the row whoever is signed in; RLS would hide it from most.
create function pg_temp.survey_id()
returns bigint
language sql
security definer
as $$
	select id from public.surveys where title = 'Pgtap enquête';
$$;

create function pg_temp.question_id(question_title text)
returns bigint
language sql
security definer
as $$
	select id from public.survey_questions where survey_id = pg_temp.survey_id() and title = question_title;
$$;

create function pg_temp.member_id(handle text)
returns bigint
language sql
security definer
as $$
	select id from public.members where discord_handle = handle;
$$;

-- The staff count as the database owner sees it, to compare count_staff() with.
create function pg_temp.staff_count()
returns integer
language sql
security definer
as $$
	select count(*)::integer from public.members where rank <> 'member' and auth_user_id is not null;
$$;

-- Answers to all three questions: choice 1 of the choice question, a 4, and an open text.
create function pg_temp.full_answers(text_answer text)
returns jsonb
language sql
security definer
as $$
	select jsonb_build_object(
		pg_temp.question_id('Welke meetup?')::text, 1,
		pg_temp.question_id('Hoe was het?')::text, 4,
		pg_temp.question_id('Nog een idee?')::text, text_answer
	);
$$;


-- ---------------------------------------------------------------------------------------------------
-- RLS is on, and an anonymous response has nothing to join on
-- ---------------------------------------------------------------------------------------------------

select ok(
	(select bool_and(relrowsecurity) from pg_class where oid in (
		'public.surveys'::regclass, 'public.survey_questions'::regclass, 'public.survey_participants'::regclass,
		'public.survey_responses'::regclass, 'public.survey_answers'::regclass
	)),
	'RLS is on for every survey table'
);
select is(
	(select array_agg(column_name::text order by column_name::text) from information_schema.columns
	where table_schema = 'public' and table_name = 'survey_participants'),
	array['member_id', 'survey_id'],
	'a participation holds only the survey and the member: no time, no response'
);
select is(
	(select count(*)::int from information_schema.columns
	where table_schema = 'public' and table_name in ('survey_responses', 'survey_answers')
		and (data_type like 'timestamp%' or data_type = 'date' or column_default like 'nextval%')),
	0, 'responses and answers have no time and no sequence number'
);
select is(
	(select column_default from information_schema.columns
	where table_schema = 'public' and table_name = 'survey_responses' and column_name = 'id'),
	'gen_random_uuid()', 'a response id is random (version 4), so it holds no time'
);


-- ---------------------------------------------------------------------------------------------------
-- Making a concept: Inhoud with edit access only
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select throws_ok(
	$$ insert into public.surveys (title) values ('Pgtap enquête') $$,
	'42501', null, 'a member makes no survey'
);

select pg_temp.sign_in('sv_yakuza');
select throws_ok(
	$$ insert into public.surveys (title) values ('Pgtap enquête') $$,
	'42501', null, 'a yakuza (Inhoud read) makes no survey'
);

select pg_temp.sign_in('sv_editor');
select lives_ok(
	$$ insert into public.surveys (title) values ('Pgtap enquête') $$,
	'an editor makes a survey'
);
select is((select status::text from public.surveys where id = pg_temp.survey_id()), 'draft', 'a new survey is a concept');
select throws_ok(
	format($$ update public.surveys set status = 'open' where id = %s $$, pg_temp.survey_id()),
	'42501', null, 'the status is not changed directly'
);
select lives_ok(
	format($$ insert into public.survey_questions (survey_id, position, kind, title, items) values
		(%1$s, 1, 'single', 'Welke meetup?', '{Spelletjesmiddag,Karaoke,Picknick}'),
		(%1$s, 2, 'rating', 'Hoe was het?', '{}'),
		(%1$s, 3, 'open', 'Nog een idee?', '{}') $$, pg_temp.survey_id()),
	'an editor adds questions to a concept'
);
update public.survey_questions set is_required = false where id = pg_temp.question_id('Nog een idee?');
select throws_ok(
	format($$ insert into public.survey_questions (survey_id, kind, title, items) values (%s, 'single', 'Eén optie', '{Alleen}') $$, pg_temp.survey_id()),
	'23514', null, 'a choice question has at least two choices'
);
select throws_ok(
	format($$ insert into public.survey_questions (survey_id, kind, title, items) values (%s, 'single', 'Te lang', array['Ja', repeat('a', 101)]) $$, pg_temp.survey_id()),
	'23514', null, 'every choice is a line of at most 100 characters'
);
select has_column('public', 'survey_questions', 'items', 'a question keeps its choices in items');
select hasnt_column('public', 'survey_questions', 'options', 'and no longer in options');

select pg_temp.sign_in('sv_member');
select is((select count(*)::int from public.surveys where id = pg_temp.survey_id()), 0, 'a member does not see a concept');
select is((select count(*)::int from public.survey_questions where survey_id = pg_temp.survey_id()), 0, 'nor its questions');
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', '{}') $$, pg_temp.survey_id()),
	'P0002', null, 'a concept takes no answers'
);

select pg_temp.sign_in('sv_yakuza');
select is((select count(*)::int from public.survey_questions where survey_id = pg_temp.survey_id()), 3, 'a yakuza (Inhoud read) reads a concept and its questions');


-- ---------------------------------------------------------------------------------------------------
-- Sending
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id()),
	'42501', null, 'a member sends no survey'
);

select pg_temp.sign_in('sv_yakuza');
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id()),
	'42501', null, 'a yakuza (Inhoud read) sends no survey'
);

select pg_temp.sign_in('sv_editor');
select lives_ok(
	format($$ select public.send_survey(%s, 'staff') $$, pg_temp.survey_id()),
	'an editor sends the survey to the staff'
);
select is((select status::text from public.surveys where id = pg_temp.survey_id()), 'open', 'a sent survey is open');
select throws_ok(
	format($$ select public.send_survey(%s, 'everyone') $$, pg_temp.survey_id()),
	'23514', null, 'a survey is sent once'
);

reset role;
select is(
	(select count(*)::int from public.notifications
	where href = '/e/?id=' || pg_temp.survey_id() and member_id in (pg_temp.member_id('sv_yakuza'), pg_temp.member_id('sv_editor'))),
	2, 'the staff gets a notification that leads to the fill-in page'
);
select is(
	(select count(*)::int from public.notifications
	where href = '/e/?id=' || pg_temp.survey_id() and member_id = pg_temp.member_id('sv_member')),
	0, 'a member outside the audience gets none'
);
select is(
	(select body from public.notifications
	where href = '/e/?id=' || pg_temp.survey_id() and member_id = pg_temp.member_id('sv_editor')),
	'3 vragen, 2 minuten. Tik om mee te doen.', 'the push says how long it takes'
);
select is(
	(select details ->> 'title' from public.audit_log where action = 'survey_sent' and (details ->> 'survey_id')::bigint = pg_temp.survey_id()),
	'Pgtap enquête', 'sending is in the audit log with the title'
);

select pg_temp.sign_in('sv_editor');
update public.surveys set title = 'Veranderd' where id = pg_temp.survey_id();
update public.survey_questions set title = 'Veranderd' where survey_id = pg_temp.survey_id();
delete from public.survey_questions where survey_id = pg_temp.survey_id();
select is(
	(select count(*)::int from public.survey_questions where survey_id = pg_temp.survey_id() and title <> 'Veranderd'),
	3, 'a sent survey and its questions no longer change'
);


-- ---------------------------------------------------------------------------------------------------
-- Filling in
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member');
select is((select count(*)::int from public.survey_questions where survey_id = pg_temp.survey_id()), 3, 'a member reads a sent survey''s questions');
select throws_ok(
	format($$ insert into public.survey_responses (survey_id, mode) values (%s, 'anonymous') $$, pg_temp.survey_id()),
	'42501', null, 'nobody writes a response directly'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', jsonb_build_object(%s::text, 1)) $$, pg_temp.survey_id(), pg_temp.question_id('Welke meetup?')),
	'23514', null, 'a required question needs an answer'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', jsonb_build_object(%s::text, 7, %s::text, 4)) $$,
		pg_temp.survey_id(), pg_temp.question_id('Welke meetup?'), pg_temp.question_id('Hoe was het?')),
	'23514', null, 'an answer must be one of the choices'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', jsonb_build_object(%s::text, 1, %s::text, 9)) $$,
		pg_temp.survey_id(), pg_temp.question_id('Welke meetup?'), pg_temp.question_id('Hoe was het?')),
	'23514', null, 'a score is 1 to 5'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.full_answers('Een middag samen tekenen.')) $$, pg_temp.survey_id()),
	'a member answers anonymously'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.full_answers('Nog een keer.')) $$, pg_temp.survey_id()),
	'23505', null, 'a member answers once, also in another mode'
);
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id()), 1, 'a member reads their own participation');
select is((select count(*)::int from public.survey_responses where survey_id = pg_temp.survey_id()), 0, 'but not their anonymous response');

reset role;
select is(
	(select count(*)::int from public.survey_responses
	where survey_id = pg_temp.survey_id() and mode = 'anonymous' and member_id is null and discord_handle is null),
	1, 'the anonymous response holds no member and no name'
);

select pg_temp.sign_in('sv_member_two');
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'discord_name', pg_temp.full_answers('Ramen eten in Rotterdam.'), '  noor.draws ') $$, pg_temp.survey_id()),
	'a member answers with a Discord name'
);

select pg_temp.sign_in('sv_member_three');
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.full_answers('Een gamenight.')) $$, pg_temp.survey_id()),
	'a member answers logged in'
);
select is((select count(*)::int from public.survey_responses where survey_id = pg_temp.survey_id()), 1, 'a member reads their own linked response');
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.full_answers('Toch een karaoke-avond.')) $$, pg_temp.survey_id()),
	'logged in, answering again changes the answers'
);
select is(
	(select text_answer from public.survey_answers where question_id = pg_temp.question_id('Nog een idee?')),
	'Toch een karaoke-avond.', 'the changed answer replaced the old one'
);
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id() and member_id <> pg_temp.member_id('sv_member_three')), 0, 'a member never reads who else took part');

select pg_temp.sign_in('sv_editor');
select is(
	(select discord_handle from public.survey_responses where survey_id = pg_temp.survey_id() and mode = 'discord_name'),
	'noor.draws', 'the typed Discord name is kept, without the spaces around it'
);
select is((select response_count from public.surveys where id = pg_temp.survey_id()), 3, 'three members answered; the change counted once');
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id()), 0, 'the redactie never reads who took part');
select is((select count(*)::int from public.survey_answers where question_id = pg_temp.question_id('Nog een idee?')), 3, 'an editor reads the answers');
select is(
	(public.survey_results(pg_temp.survey_id()) -> 'questions' -> 0 -> 'counts'),
	'[0, 3, 0]'::jsonb, 'survey_results counts each choice'
);
select is(
	(public.survey_results(pg_temp.survey_id()) ->> 'anonymous'),
	'1', 'survey_results counts the anonymous answers'
);
select is(
	(select jsonb_agg(person - 'response') from jsonb_array_elements(public.survey_results(pg_temp.survey_id()) -> 'people') as person),
	'[{"mode": "account", "name": "Name Surname 6"}, {"mode": "discord_name", "name": "noor.draws"}]'::jsonb,
	'and names the others, also members the redactie cannot read itself'
);
select is(public.count_staff(), pg_temp.staff_count(), 'count_staff counts stand-staff and up with an account');

select pg_temp.sign_in('sv_yakuza');
select is((select count(*)::int from public.survey_responses where survey_id = pg_temp.survey_id()), 0, 'a yakuza (Inhoud read) reads no responses, so no names');
select is((select count(*)::int from public.survey_answers where question_id = pg_temp.question_id('Nog een idee?')), 3, 'but reads the answers, which hold no name');
select is(
	(public.survey_results(pg_temp.survey_id()) -> 'questions' -> 0 -> 'counts'),
	'[0, 3, 0]'::jsonb, 'and the numbers'
);
select is(
	(public.survey_results(pg_temp.survey_id()) -> 'people'),
	'[]'::jsonb, 'without the names of who answered with one'
);

select pg_temp.sign_in('sv_event_manager');
select is((select count(*)::int from public.survey_answers where question_id = pg_temp.question_id('Nog een idee?')), 0, 'an event manager without Inhoud reads no answers (V29)');


-- ---------------------------------------------------------------------------------------------------
-- Filling in without an account
-- ---------------------------------------------------------------------------------------------------

-- A concept next to the sent survey, to check a visitor never sees one.
reset role;
insert into public.surveys (title) values ('Pgtap concept');

-- Acts as a visitor without an account (the anon role), coming from the given internet address, the way PostgREST
-- passes it on in request.headers.
create function pg_temp.visit_from(ip text)
returns void
language plpgsql
as $$
begin
	reset role;
	perform set_config('request.jwt.claims', '{"role": "anon"}', true);
	perform set_config('request.headers', json_build_object('x-forwarded-for', ip || ', 10.0.0.1')::text, true);
	set local role anon;
end;
$$;

select pg_temp.visit_from('203.0.113.7');
select is((select count(*)::int from public.surveys where title = 'Pgtap enquête'), 1, 'a visitor reads a sent survey');
select is((select count(*)::int from public.surveys where title = 'Pgtap concept'), 0, 'but never a concept');
select is((select count(*)::int from public.survey_questions where survey_id = pg_temp.survey_id()), 3, 'a visitor reads a sent survey''s questions');
select throws_ok(
	$$ select response_count from public.surveys $$,
	'42501', null, 'a visitor does not read how many answered'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.full_answers('Een boekenruil met manga.')) $$, pg_temp.survey_id()),
	'a visitor answers anonymously'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'discord_name', pg_temp.full_answers('Karaoke.'), 'kiwi.cos') $$, pg_temp.survey_id()),
	'a visitor answers with a Discord name'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'discord_name', pg_temp.full_answers('Zonder naam.'), '   ') $$, pg_temp.survey_id()),
	'23514', null, 'the Discord name way needs a name'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.full_answers('Zonder account.')) $$, pg_temp.survey_id()),
	'42501', null, 'a visitor cannot answer with an account'
);
select throws_ok(
	$$ select count(*) from public.survey_responses $$,
	'42501', null, 'a visitor reads no responses'
);
select throws_ok(
	$$ select public.count_staff() $$,
	'42501', null, 'a visitor counts no staff'
);
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.full_answers('Nog een.')) from generate_series(1, 18) $$, pg_temp.survey_id()),
	'one internet address gives 20 answers in an hour'
);
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.full_answers('De 21e.')) $$, pg_temp.survey_id()),
	'PT429', null, 'the 21st from that address is refused'
);

select pg_temp.visit_from('198.51.100.4');
select lives_ok(
	format($$ select public.submit_survey_response(%s, 'anonymous', pg_temp.full_answers('Van een ander adres.')) $$, pg_temp.survey_id()),
	'another address still answers'
);

reset role;
select is(
	(select array_agg(column_name::text order by column_name::text) from information_schema.columns
	where table_schema = 'private' and table_name = 'survey_answers_by_ip'),
	array['created_at', 'ip_hash', 'survey_id'],
	'what the limit keeps holds no response and no address, only its hash'
);
select is(
	(select response_count from public.surveys where id = pg_temp.survey_id()),
	24, 'the 21 answers of visitors count, the refused one does not'
);


-- ---------------------------------------------------------------------------------------------------
-- Removing your answers, and closing
-- ---------------------------------------------------------------------------------------------------

select pg_temp.sign_in('sv_member_three');
select lives_ok(
	format($$ select public.delete_my_survey_response(%s) $$, pg_temp.survey_id()),
	'a member removes their linked answers'
);
select is((select count(*)::int from public.survey_participants where survey_id = pg_temp.survey_id()), 0, 'and may answer again');

select pg_temp.sign_in('sv_editor');
select lives_ok(
	format($$ select public.close_survey(%s) $$, pg_temp.survey_id()),
	'an editor closes the survey'
);

select pg_temp.sign_in('sv_member_three');
select throws_ok(
	format($$ select public.submit_survey_response(%s, 'account', pg_temp.full_answers('Te laat.')) $$, pg_temp.survey_id()),
	'23514', null, 'a closed survey refuses answers'
);

select * from finish();

rollback;
