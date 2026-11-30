-- Enquêtes (surveys) under Inhoud: the redactie asks the members something (after a con, about a plan) and reads the
-- answers back. A survey is made as a concept (questions and three settings), sent once (a push to whoever has the
-- dashboard as an app, plus a link the redactie shares itself), filled in by members, and closed by hand or on its
-- closing day. Inhoud (module 'content') with read access sees the surveys, their questions and the answers without
-- names (decision 22 November: the yakuza reads "Wat leden willen" on Start); who answered with a name, the export and
-- closing stay with edit access.
--
-- Anyone with the link fills it in, also without an account, and picks how the answers are kept (decision 21
-- November):
--   anonymous     nobody can see who answered, not even the redactie;
--   discord_name  the answers carry the Discord name the person typed;
--   account       signed in: the answers are linked to the member, who can change or remove them later.
-- A signed-in member answers a survey once, whichever way. Without an account there is nobody to count "once" for,
-- so instead one internet address gives at most 20 answers to a survey per hour. Like the limit on the forms (migration
-- rate_limit_form_messages), the address is only kept as a keyed hash, for an hour.
--
-- How "anonymous" holds while "once per member" also holds: two separate tables.
--   survey_participants  who took part: (survey, member) and nothing else. No time, no response id. Only the member
--                        reads their own row; nobody else, not even the redactie.
--   survey_responses     the answers: a random id (gen_random_uuid, version 4, so the id holds no time either), the
--                        way it was filled in, and only for discord_name the name and for account the member.
-- There is no column a reader could use to join the two: no timestamps, no shared id, no sequence number. The answers
-- (survey_answers) hang on the random response id and have no id or time of their own. The one link between a
-- member and an anonymous response exists only inside submit_survey_response() while it runs.


-- ---------------------------------------------------------------------------------------------------
-- 1. Types
-- ---------------------------------------------------------------------------------------------------

-- A concept (only Inhoud sees it), sent and taking answers (open), or closed by hand. An open survey whose closing
-- day is over also takes no answers (private.is_survey_open), without a job having to close it.
create type public.survey_status as enum ('draft', 'open', 'closed');

-- How a member fills it in: fully anonymous, with their Discord name, or linked to their account.
create type public.survey_fill_mode as enum ('anonymous', 'discord_name', 'account');

-- The kinds of question: one choice (round buttons), several choices (checkboxes), a score from 1 to 5, or open text.
create type public.survey_question_kind as enum ('single', 'multiple', 'rating', 'open');

-- Who gets the push when a survey is sent: every member, who came to a meetup this year, or the staff (stand-staff
-- and up).
create type public.survey_audience as enum ('everyone', 'meetup_visitors', 'staff');


-- ---------------------------------------------------------------------------------------------------
-- 2. Tables
-- ---------------------------------------------------------------------------------------------------

-- Whether every option of a choice question is a short line of text. A check constraint cannot hold a query, so this
-- small function looks at the array.
create function private.are_survey_options_valid(options text[])
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(char_length(trim(option)) between 1 and 100), true)
	from unnest(options) as option;
$$;

create table public.surveys (
	id bigint generated always as identity primary key,
	title text not null check (char_length(title) between 1 and 120),
	status public.survey_status not null default 'draft',
	-- The ways a member may fill it in ("Invullen"). At least one.
	fill_modes public.survey_fill_mode[] not null default '{anonymous,discord_name,account}'
		check (cardinality(fill_modes) between 1 and 3),
	-- The last day answers come in ("Sluit 30 november"): until 23:59 Dutch time that day.
	closes_on date not null default (current_date + 14),
	-- How many members answered. Kept by submit_survey_response() and delete_my_survey_response(), so the list and
	-- Inhoud with read access show the number without reading a single answer.
	response_count integer not null default 0 check (response_count >= 0),
	created_by bigint default private.current_member_id() references public.members (id) on delete set null,
	created_at timestamptz not null default now(),
	-- Who sent it and when; set by send_survey().
	sent_by bigint references public.members (id) on delete set null,
	sent_at timestamptz,
	check (status = 'draft' or sent_at is not null)
);

create index surveys_created_by_idx on public.surveys (created_by);
create index surveys_sent_by_idx on public.surveys (sent_by);

alter table public.surveys enable row level security;

create table public.survey_questions (
	id bigint generated always as identity primary key,
	survey_id bigint not null references public.surveys (id) on delete cascade,
	-- The order in the survey: lowest first. Eerder and Later swap it with the question next to it.
	position integer not null default 0,
	kind public.survey_question_kind not null,
	title text not null check (char_length(title) between 1 and 200),
	-- The options of a choice question, in order. An answer stores the option's place in this list, which is why the
	-- questions cannot change once the survey is sent.
	options text[] not null default '{}' check (cardinality(options) <= 30 and private.are_survey_options_valid(options)),
	-- Off for a question that may be skipped ("niet verplicht").
	is_required boolean not null default true,
	check (kind not in ('single', 'multiple') or cardinality(options) >= 2),
	check (kind in ('single', 'multiple') or cardinality(options) = 0)
);

create index survey_questions_survey_id_position_idx on public.survey_questions (survey_id, position);

alter table public.survey_questions enable row level security;

-- Who took part in a survey: one row per member and survey, for "once per member". Deliberately nothing else (see the
-- top of this file).
create table public.survey_participants (
	survey_id bigint not null references public.surveys (id) on delete cascade,
	member_id bigint not null references public.members (id) on delete cascade,
	primary key (survey_id, member_id)
);

create index survey_participants_member_id_idx on public.survey_participants (member_id);

alter table public.survey_participants enable row level security;

-- One filled-in survey. No created_at on purpose: a time could be matched with when someone was seen online.
create table public.survey_responses (
	-- Random (version 4): the id says nothing about when it was made or in which order.
	id uuid primary key default gen_random_uuid(),
	survey_id bigint not null references public.surveys (id) on delete cascade,
	mode public.survey_fill_mode not null,
	-- discord_name: the Discord name the person typed. Nobody checks it, so it is a name, not proof of who answered.
	discord_handle text check (char_length(discord_handle) between 1 and 100),
	-- account: the member. Set to null when the members row is ever removed, so the answers stay in the results.
	member_id bigint references public.members (id) on delete set null,
	check (mode = 'discord_name' or discord_handle is null),
	check (mode <> 'discord_name' or discord_handle is not null),
	check (mode = 'account' or member_id is null),
	unique (survey_id, member_id)
);

create index survey_responses_member_id_idx on public.survey_responses (member_id);

alter table public.survey_responses enable row level security;

-- One answer to one question. A skipped question that is not required has no row.
create table public.survey_answers (
	response_id uuid not null references public.survey_responses (id) on delete cascade,
	question_id bigint not null references public.survey_questions (id) on delete cascade,
	-- single and multiple: the places of the chosen options in the question's options, from 0.
	choices smallint[] check (cardinality(choices) between 1 and 30),
	-- rating: 1 to 5.
	rating smallint check (rating between 1 and 5),
	-- open: the text.
	text_answer text check (char_length(text_answer) between 1 and 2000),
	check (num_nonnulls(choices, rating, text_answer) = 1),
	primary key (response_id, question_id)
);

create index survey_answers_question_id_idx on public.survey_answers (question_id);

alter table public.survey_answers enable row level security;

-- One row per answer without an account, by the hash of the internet address it came from, kept for an hour: what
-- the limit of 20 per survey counts. In `private`, so the API cannot reach it. It holds no response id, and a response
-- holds no time, so a row here cannot be matched to the answers.
create table private.survey_answers_by_ip (
	survey_id bigint not null references public.surveys (id) on delete cascade,
	ip_hash text not null check (char_length(ip_hash) = 64),
	created_at timestamptz not null default now()
);

create index survey_answers_by_ip_survey_id_ip_hash_idx on private.survey_answers_by_ip (survey_id, ip_hash, created_at);

revoke all on table private.survey_answers_by_ip from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 3. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Whether a survey takes answers now: sent, not closed by hand, and its closing day (Dutch time) not over yet.
create function private.is_survey_open(survey public.surveys)
returns boolean
language sql
stable
set search_path = ''
as $$
	select survey.status = 'open'
		and now() < ((survey.closes_on + 1)::timestamp at time zone 'Europe/Amsterdam');
$$;

-- Refuses an answer without an account when its internet address already gave 20 answers to this survey in the last
-- hour; otherwise counts this one. PostgREST puts the request's headers in request.headers, and the first address in
-- X-Forwarded-For is the visitor's. Without that header (a call from inside the database) there is nothing to count.
-- The header can be forged, so this slows a flood down rather than stopping a determined one.
create function private.limit_survey_answers_by_ip(target_survey bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	forwarded_for text := nullif(current_setting('request.headers', true), '')::json ->> 'x-forwarded-for';
	visitor_ip text := nullif(btrim(split_part(coalesce(forwarded_for, ''), ',', 1)), '');
	visitor_ip_hash text;
begin
	if visitor_ip is null then
		return;
	end if;

	select encode(extensions.hmac(convert_to(visitor_ip, 'UTF8'), (select limit_key.key from private.rate_limit_key as limit_key), 'sha256'), 'hex')
	into visitor_ip_hash;

	delete from private.survey_answers_by_ip where created_at <= now() - interval '1 hour';

	if (
		select count(*) from private.survey_answers_by_ip
		where survey_id = target_survey and ip_hash = visitor_ip_hash
	) >= 20 then
		raise exception 'Too many answers from this connection, try again in an hour' using errcode = 'PT429';
	end if;

	insert into private.survey_answers_by_ip (survey_id, ip_hash) values (target_survey, visitor_ip_hash);
end;
$$;

revoke all on function private.limit_survey_answers_by_ip(bigint) from public, anon, authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 4. Row level security
-- ---------------------------------------------------------------------------------------------------

-- Start from nothing: no role keeps a default privilege on these tables or helpers, so everything a role can do is
-- granted on purpose below.
revoke all on table public.surveys, public.survey_questions, public.survey_participants, public.survey_responses,
	public.survey_answers
from public, anon, authenticated, service_role;

revoke all on function
	private.are_survey_options_valid(text[]),
	private.is_survey_open(public.surveys)
from public, anon, authenticated, service_role;

-- The check on survey_questions.options calls this while an editor inserts a question, so it runs as that editor.
grant execute on function private.are_survey_options_valid(text[]) to authenticated;

-- surveys: a sent survey is read by every signed-in member, because they fill it in from the link or the push. A
-- concept only by Inhoud. An event manager without Inhoud sees no list of surveys (V29): that list is a page of Inhoud.
create policy "Members read sent surveys; Inhoud reads every survey"
on public.surveys for select
to authenticated
using (status <> 'draft' or (select private.access_level('content')) <> 'none');

-- A visitor without an account opens the link too, so a sent survey is readable without signing in. The column grant
-- below keeps it to what the fill-in page shows: not the number of answers, nor who made or sent it.
create policy "Visitors read sent surveys"
on public.surveys for select
to anon
using (status <> 'draft');

create policy "Inhoud makes surveys"
on public.surveys for insert
to authenticated
with check ((select private.access_level('content')) = 'edit' and status = 'draft');

-- A survey changes only while it is a concept: once sent, members answer exactly what it asked.
create policy "Inhoud changes concepts"
on public.surveys for update
to authenticated
using ((select private.access_level('content')) = 'edit' and status = 'draft')
with check ((select private.access_level('content')) = 'edit' and status = 'draft');

-- The status, the count and who sent it are not in the column grant: send_survey(), close_survey() and the answers
-- keep them.
grant select on public.surveys to authenticated;
grant select (id, title, status, fill_modes, closes_on) on public.surveys to anon;
grant insert (title, fill_modes, closes_on), update (title, fill_modes, closes_on) on public.surveys to authenticated;

-- survey_questions: read with the survey they belong to (for a visitor: a sent one); written by Inhoud (edit) while
-- the survey is a concept.
create policy "Questions are read with their survey"
on public.survey_questions for select
to anon, authenticated
using (exists (select 1 from public.surveys as survey where survey.id = survey_questions.survey_id));

create policy "Inhoud adds questions to a concept"
on public.survey_questions for insert
to authenticated
with check (
	(select private.access_level('content')) = 'edit'
	and exists (select 1 from public.surveys as survey where survey.id = survey_questions.survey_id and survey.status = 'draft')
);

create policy "Inhoud changes questions of a concept"
on public.survey_questions for update
to authenticated
using (
	(select private.access_level('content')) = 'edit'
	and exists (select 1 from public.surveys as survey where survey.id = survey_questions.survey_id and survey.status = 'draft')
)
with check (
	(select private.access_level('content')) = 'edit'
	and exists (select 1 from public.surveys as survey where survey.id = survey_questions.survey_id and survey.status = 'draft')
);

create policy "Inhoud removes questions of a concept"
on public.survey_questions for delete
to authenticated
using (
	(select private.access_level('content')) = 'edit'
	and exists (select 1 from public.surveys as survey where survey.id = survey_questions.survey_id and survey.status = 'draft')
);

grant select, delete on public.survey_questions to authenticated;
grant select on public.survey_questions to anon;
grant insert (survey_id, position, kind, title, options, is_required),
	update (position, kind, title, options, is_required)
on public.survey_questions to authenticated;

-- survey_participants: only your own rows, so the page can say you already answered. Nobody reads who else took part:
-- that list next to the anonymous answers is exactly what must stay apart.
create policy "Members read their own participation"
on public.survey_participants for select
to authenticated
using (member_id = (select private.current_member_id()));

grant select on public.survey_participants to authenticated;

-- survey_responses and survey_answers: a response says how it was filled in and in whose name, so it is for Inhoud with
-- edit access; the answers themselves hold no name, so Inhoud with read access reads them too. A member reads their own
-- linked response and answers (to change them). Nobody writes them directly: submit_survey_response() does.
create policy "Inhoud (edit) reads responses; members read their own"
on public.survey_responses for select
to authenticated
using (
	(select private.access_level('content')) = 'edit'
	or member_id = (select private.current_member_id())
);

grant select on public.survey_responses to authenticated;

create policy "Inhoud reads answers; members read their own"
on public.survey_answers for select
to authenticated
using (
	(select private.access_level('content')) <> 'none'
	or exists (
		select 1
		from public.survey_responses as response
		where response.id = survey_answers.response_id and response.member_id = (select private.current_member_id())
	)
);

grant select on public.survey_answers to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 5. Functions the dashboard calls
-- ---------------------------------------------------------------------------------------------------

-- RPC: stores a filled-in survey, from a signed-in member or a visitor without an account. answers is an object from
-- question id to answer: an option's place (single), a list of places (multiple), 1 to 5 (rating) or text (open); a
-- skipped question is left out or null. discord_name is the name typed for the discord_name way. The survey must be
-- open and allow the way. A signed-in member answers once: a second time is refused, except in account mode, where
-- the same call changes the member's earlier answers. Without an account, account mode is refused and the limit per
-- internet address applies.
create function public.submit_survey_response(
	target_survey bigint,
	fill_mode public.survey_fill_mode,
	answers jsonb,
	discord_name text default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	-- Null for a visitor without an account.
	answering_member bigint := private.current_member_id();
	clean_name text := nullif(btrim(submit_survey_response.discord_name), '');
	survey public.surveys;
	question public.survey_questions;
	answer jsonb;
	saved_response uuid;
	picked smallint[];
begin
	select * into survey from public.surveys where id = target_survey and status <> 'draft';

	if survey.id is null then
		raise exception 'submit_survey_response: no such survey' using errcode = 'no_data_found';
	end if;

	if not private.is_survey_open(survey) then
		raise exception 'submit_survey_response: the survey is closed' using errcode = 'check_violation';
	end if;

	if not fill_mode = any (survey.fill_modes) then
		raise exception 'submit_survey_response: this survey cannot be filled in that way' using errcode = 'check_violation';
	end if;

	if fill_mode = 'account' and answering_member is null then
		raise exception 'submit_survey_response: sign in to answer with your account' using errcode = 'insufficient_privilege';
	end if;

	if fill_mode = 'discord_name' and (clean_name is null or char_length(clean_name) > 100) then
		raise exception 'submit_survey_response: a Discord name is 1 to 100 characters' using errcode = 'check_violation';
	end if;

	if jsonb_typeof(answers) is distinct from 'object' or exists (
		select 1
		from jsonb_object_keys(answers) as answered (key)
		where not exists (
			select 1 from public.survey_questions as known where known.survey_id = survey.id and known.id::text = answered.key
		)
	) then
		raise exception 'submit_survey_response: answers must be an object of this survey''s questions'
			using errcode = 'check_violation';
	end if;

	if fill_mode = 'account' then
		select id into saved_response from public.survey_responses where survey_id = survey.id and member_id = answering_member;
	end if;

	if saved_response is not null then
		delete from public.survey_answers where response_id = saved_response;
	else
		if answering_member is null then
			perform private.limit_survey_answers_by_ip(survey.id);
		else
			insert into public.survey_participants (survey_id, member_id)
			values (survey.id, answering_member)
			on conflict do nothing;

			if not found then
				raise exception 'submit_survey_response: you already answered this survey' using errcode = 'unique_violation';
			end if;
		end if;

		insert into public.survey_responses (survey_id, mode, discord_handle, member_id)
		values (
			survey.id,
			fill_mode,
			case when fill_mode = 'discord_name' then clean_name end,
			case when fill_mode = 'account' then answering_member end
		)
		returning id into saved_response;

		update public.surveys set response_count = response_count + 1 where id = survey.id;
	end if;

	for question in select * from public.survey_questions where survey_id = survey.id loop
		answer := answers -> question.id::text;

		if answer is null or answer = 'null'::jsonb or answer = '[]'::jsonb or answer = '""'::jsonb then
			if question.is_required then
				raise exception 'submit_survey_response: question % needs an answer', question.id using errcode = 'check_violation';
			end if;
			continue;
		end if;

		if question.kind in ('single', 'multiple') then
			if question.kind = 'single' and jsonb_typeof(answer) = 'number' then
				answer := jsonb_build_array(answer);
			end if;

			if jsonb_typeof(answer) <> 'array'
				or (question.kind = 'single' and jsonb_array_length(answer) <> 1)
				or exists (
					select 1
					from jsonb_array_elements(answer) as item (value)
					where case
						when jsonb_typeof(item.value) <> 'number' then true
						else item.value::numeric <> trunc(item.value::numeric)
							or item.value::numeric not between 0 and cardinality(question.options) - 1
					end
				) then
				raise exception 'submit_survey_response: not an option of question %', question.id using errcode = 'check_violation';
			end if;

			select array_agg(distinct item.value::smallint order by item.value::smallint) into picked
			from jsonb_array_elements_text(answer) as item (value);

			insert into public.survey_answers (response_id, question_id, choices) values (saved_response, question.id, picked);
		elsif question.kind = 'rating' then
			if jsonb_typeof(answer) <> 'number' then
				raise exception 'submit_survey_response: a score is 1 to 5' using errcode = 'check_violation';
			end if;

			if answer::numeric not in (1, 2, 3, 4, 5) then
				raise exception 'submit_survey_response: a score is 1 to 5' using errcode = 'check_violation';
			end if;

			insert into public.survey_answers (response_id, question_id, rating)
			values (saved_response, question.id, answer::smallint);
		else
			if jsonb_typeof(answer) <> 'string' or char_length(trim(answer #>> '{}')) > 2000 then
				raise exception 'submit_survey_response: an open answer is at most 2000 characters' using errcode = 'check_violation';
			end if;

			-- Only spaces counts as skipped.
			if trim(answer #>> '{}') = '' then
				if question.is_required then
					raise exception 'submit_survey_response: question % needs an answer', question.id using errcode = 'check_violation';
				end if;
				continue;
			end if;

			insert into public.survey_answers (response_id, question_id, text_answer)
			values (saved_response, question.id, trim(answer #>> '{}'));
		end if;
	end loop;
end;
$$;

-- RPC: removes the signed-in member's linked answers (account mode), so they can answer again while the survey is open.
-- Removing your own answers is always possible, also after closing; anonymous answers cannot be found, so they stay.
create function public.delete_my_survey_response(target_survey bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	answering_member bigint := private.current_member_id();
begin
	if answering_member is null then
		raise exception 'delete_my_survey_response: sign in first' using errcode = 'insufficient_privilege';
	end if;

	delete from public.survey_responses where survey_id = target_survey and member_id = answering_member;

	if not found then
		raise exception 'delete_my_survey_response: no answers of yours to remove' using errcode = 'no_data_found';
	end if;

	delete from public.survey_participants where survey_id = target_survey and member_id = answering_member;
	update public.surveys set response_count = response_count - 1 where id = target_survey;
end;
$$;

-- RPC: the numbers of a survey for Resultaten and for "Wat leden willen" on Start, for anyone with access to Inhoud.
-- Per question in order: how many answered it, and for a choice or a score how many picked each option (single and
-- multiple, in the order of the options) or each score (1 to 5). For the tab Wie and the csv: how many answered
-- anonymously, and, for edit access only, per other response its id and name (the typed Discord name, or the member's
-- name in account mode), because the redactie may not read the members table itself. Those people chose to answer with a name, so linking
-- the name to the answers is what they asked for. The open answers themselves are read from survey_answers, which RLS gives the same
-- people.
create function public.survey_results(target_survey bigint)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if private.access_level('content') = 'none' then
		raise exception 'survey_results: no access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	return jsonb_build_object(
		'responses', (select count(*) from public.survey_responses where survey_id = target_survey),
		'members', (select count(*) from public.members where in_server),
		'anonymous', (select count(*) from public.survey_responses where survey_id = target_survey and mode = 'anonymous'),
		-- The names only for edit access (the tab Wie and the csv); read access gets the numbers alone.
		'people', case when private.access_level('content') <> 'edit' then '[]'::jsonb else coalesce((
			select jsonb_agg(jsonb_build_object('response', person.id, 'name', person.name, 'mode', person.mode) order by lower(person.name))
			from (
				select response.id, coalesce(response.discord_handle, member.discord_name, 'Verwijderd lid') as name, response.mode
				from public.survey_responses as response
				left join public.members as member on member.id = response.member_id
				where response.survey_id = target_survey and response.mode <> 'anonymous'
			) as person
		), '[]'::jsonb) end,
		'questions', coalesce((
			select jsonb_agg(jsonb_build_object(
				'id', question.id,
				'answered', (select count(*) from public.survey_answers as answer where answer.question_id = question.id),
				'counts', case
					when question.kind in ('single', 'multiple') then (
						select jsonb_agg((
							select count(*) from public.survey_answers as answer
							where answer.question_id = question.id and (place - 1)::smallint = any (answer.choices)
						) order by place)
						from generate_series(1, cardinality(question.options)) as place
					)
					when question.kind = 'rating' then (
						select jsonb_agg((
							select count(*) from public.survey_answers as answer
							where answer.question_id = question.id and answer.rating = score
						) order by score)
						from generate_series(1, 5) as score
					)
					else '[]'::jsonb
				end
			) order by question.position, question.id)
			from public.survey_questions as question
			where question.survey_id = target_survey
		), '[]'::jsonb)
	);
end;
$$;

-- "4 vragen, 2 minuten": half a minute per question, at least one.
create function private.survey_length(question_count integer)
returns text
language sql
immutable
set search_path = ''
as $$
	select question_count || case when question_count = 1 then ' vraag, ' else ' vragen, ' end
		|| greatest(1, ceil(question_count / 2.0))::integer
		|| case when greatest(1, ceil(question_count / 2.0)) = 1 then ' minuut' else ' minuten' end;
$$;

revoke all on function private.survey_length(integer) from public, anon, authenticated, service_role;

-- RPC: how many members are staff (stand-staff and up), for "De staff · 38 mensen" in Enquête versturen. Only the
-- number: the redactie may not read the members table itself.
create function public.count_staff()
returns integer
language sql
stable
security definer
set search_path = ''
as $$
	select count(*)::integer from public.members where rank <> 'member' and auth_user_id is not null;
$$;

-- RPC: sends a concept. It opens for answers, and every member in the audience who has an account gets a notification
-- that leads to the fill-in page; the trigger of migration send_push pushes it to whoever has the dashboard as an app
-- (and wants pushes about surveys). How many that are, nobody can know, so nothing counts them.
create function public.send_survey(target_survey bigint, audience public.survey_audience)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	survey public.surveys;
	question_count integer;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into survey from public.surveys where id = target_survey for update;

	if survey.id is null or survey.status <> 'draft' then
		raise exception 'send_survey: not a concept' using errcode = 'check_violation';
	end if;

	select count(*) into question_count from public.survey_questions where survey_id = survey.id;

	if question_count = 0 then
		raise exception 'send_survey: a survey needs a question' using errcode = 'check_violation';
	end if;

	if survey.closes_on < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'send_survey: the closing day is over' using errcode = 'check_violation';
	end if;

	update public.surveys
	set status = 'open', sent_by = private.current_member_id(), sent_at = now()
	where id = survey.id;

	insert into public.notifications (member_id, kind, title, body, href)
	select member.id, 'surveys', survey.title, private.survey_length(question_count) || '. Tik om mee te doen.',
		'/e/?id=' || survey.id
	from public.members as member
	where member.auth_user_id is not null
		and (
			audience = 'everyone'
			or (audience = 'staff' and member.rank <> 'member')
			or (audience = 'meetup_visitors' and exists (
				select 1
				from public.signups as signup
				join public.events as event on event.id = signup.event_id
				where signup.member_id = member.id
					and signup.status = 'signed_up'
					and event.kind = 'meetup'
					and event.status = 'published'
					and event.starts_at < now()
					and event.starts_at >= date_trunc('year', now() at time zone 'Europe/Amsterdam') at time zone 'Europe/Amsterdam'
			))
		);
end;
$$;

-- RPC: closes an open survey by hand (Enquête sluiten). The answers stay.
create function public.close_survey(target_survey bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'close_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	update public.surveys set status = 'closed' where id = target_survey and status = 'open';

	if not found then
		raise exception 'close_survey: not an open survey' using errcode = 'check_violation';
	end if;
end;
$$;

-- Functions in public can be called by anyone by default. Filling in is for everyone with the link, also without an
-- account; the rest is for signed-in members only.
revoke all on function
	public.submit_survey_response(bigint, public.survey_fill_mode, jsonb, text),
	public.delete_my_survey_response(bigint),
	public.survey_results(bigint),
	public.count_staff(),
	public.send_survey(bigint, public.survey_audience),
	public.close_survey(bigint)
from public, anon;

grant execute on function public.submit_survey_response(bigint, public.survey_fill_mode, jsonb, text) to anon, authenticated;

grant execute on function
	public.delete_my_survey_response(bigint),
	public.survey_results(bigint),
	public.count_staff(),
	public.send_survey(bigint, public.survey_audience),
	public.close_survey(bigint)
to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 6. The audit log
-- ---------------------------------------------------------------------------------------------------

-- Logs a survey the moment it is sent ("Verstuurde enquête <titel>"), for Beheer › Logboek under Inhoud, the same way
-- migration log_content_steps logs a published post. The title is copied into the details, so the log keeps it.
-- SECURITY DEFINER because nobody may insert into audit_log directly.
create function private.log_survey_sent()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status <> 'open' or old.status <> 'draft' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.sent_by),
		'survey_sent',
		jsonb_build_object('survey_id', new.id, 'title', new.title)
	);
	return new;
end;
$$;

revoke all on function private.log_survey_sent() from public, anon, authenticated;

create trigger log_survey_sent
after update of status on public.surveys
for each row execute function private.log_survey_sent();
