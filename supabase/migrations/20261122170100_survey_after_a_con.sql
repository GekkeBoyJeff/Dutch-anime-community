-- A survey after a con (DS6-23 3.4 and 3.5): from the con's Na afloop, "Een enquête?" makes a survey with the fixed
-- questions after a con, linked to that con, and sends it with a push to who was scanned at the stand, to the con's
-- staff, or to every member. Its results are read inside the con as well as under Inhoud.
--
-- Who may do it stays as decision V29 says: making and sending a survey is for Inhoud with edit access; reading its
-- results for anyone with access to Inhoud. Only the costs of an event moved to the event team (22 November).


-- ---------------------------------------------------------------------------------------------------
-- 1. A survey belongs to at most one event
-- ---------------------------------------------------------------------------------------------------

-- The con a survey asks about, or null for a survey about nothing in particular. One survey per con. Set only by
-- create_con_survey(): it is not in the insert or update grant. When the con is deleted the survey and its answers
-- stay, as a survey about nothing in particular.
alter table public.surveys add column event_id bigint unique references public.events (id) on delete set null;

-- Two more groups to send a push to, for a survey about a con: whose card was scanned at its stand, and its staff.
-- The new values can be used once this migration has committed; send_survey() below only reads them when it runs.
alter type public.survey_audience add value 'scanned';
alter type public.survey_audience add value 'con_staff';


-- ---------------------------------------------------------------------------------------------------
-- 2. Making the survey after a con
-- ---------------------------------------------------------------------------------------------------

-- RPC for "Een enquête?": the concept "Hoe was <con>?" with the fixed questions after a con, closing a week from today,
-- or the con's survey that already exists. One function, so a survey never ends up with only some of its questions.
-- The fixed questions:
--   Vond je de stand leuk?     Ja, Neutraal, Nee
--   Wat deed je bij de stand?  every part of the con's programme, then Even hoi gezegd and Niets (several may be ticked)
--   Kom je volgend jaar weer?  Ja, Misschien, Nee
--   Wat kan beter?             open, may be skipped
-- The concept can still be changed under Inhoud before it is sent.
create function public.create_con_survey(target_event bigint)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
	con public.events;
	survey_id bigint;
	activities text[];
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'create_con_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into con from public.events where id = target_event;

	if con.id is null or con.kind <> 'con' then
		raise exception 'create_con_survey: not a con' using errcode = 'check_violation';
	end if;

	select id into survey_id from public.surveys where event_id = con.id;

	if survey_id is not null then
		return survey_id;
	end if;

	insert into public.surveys (title, event_id, closes_on)
	values (left('Hoe was ' || con.name || '?', 120), con.id, (now() at time zone 'Europe/Amsterdam')::date + 7)
	returning id into survey_id;

	-- The programme's parts once each, in the order of the day, leaving room for the two fixed options.
	select coalesce(array_agg(part.title order by part.first_start), '{}')
	into activities
	from (
		select item.title, min(item.starts_at) as first_start
		from public.programme_items as item
		where item.event_id = con.id
		group by item.title
		order by min(item.starts_at)
		limit 28
	) as part;

	insert into public.survey_questions (survey_id, position, kind, title, options, is_required)
	values
		(survey_id, 0, 'single', 'Vond je de stand leuk?', array['Ja', 'Neutraal', 'Nee'], true),
		(survey_id, 1, 'multiple', 'Wat deed je bij de stand?', activities || array['Even hoi gezegd', 'Niets'], true),
		(survey_id, 2, 'single', 'Kom je volgend jaar weer?', array['Ja', 'Misschien', 'Nee'], true),
		(survey_id, 3, 'open', 'Wat kan beter?', '{}', false);

	return survey_id;
end;
$$;

revoke all on function public.create_con_survey(bigint) from public, anon;
grant execute on function public.create_con_survey(bigint) to authenticated;


-- ---------------------------------------------------------------------------------------------------
-- 3. Sending: two more groups
-- ---------------------------------------------------------------------------------------------------

-- send_survey() as before, with two groups for a survey about a con: 'scanned' (every member whose card was scanned at
-- its stand, on any day) and 'con_staff' (the con's staff with an account). A survey about no con cannot use them.
create or replace function public.send_survey(target_survey bigint, audience public.survey_audience)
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

	if audience in ('scanned', 'con_staff') and survey.event_id is null then
		raise exception 'send_survey: this group is only for a survey about a con' using errcode = 'check_violation';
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
			or (audience = 'scanned' and exists (
				select 1 from public.scans as scan where scan.event_id = survey.event_id and scan.member_id = member.id
			))
			or (audience = 'con_staff' and exists (
				select 1 from public.staff where staff.event_id = survey.event_id and staff.member_id = member.id
			))
		);
end;
$$;
