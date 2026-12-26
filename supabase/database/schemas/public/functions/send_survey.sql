-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.send_survey (
  target_survey bigint,
  audience      public.survey_audience
)
  RETURNS void
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
declare
	survey public.surveys;
	problem text;
	question_count integer;
	reached integer;
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_survey: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into survey from public.surveys where id = target_survey for update;

	if survey.id is null or survey.status <> 'draft' then
		raise exception 'send_survey: not a concept' using errcode = 'check_violation';
	end if;

	if send_survey.audience in ('scanned', 'con_staff') and survey.event_id is null then
		raise exception 'send_survey: this group is only for a survey about a con' using errcode = 'check_violation';
	end if;

	problem := private.find_survey_problem(survey.pages);

	if problem is not null then
		raise exception 'send_survey: %', problem using errcode = 'check_violation';
	end if;

	if survey.closes_on < (now() at time zone 'Europe/Amsterdam')::date then
		raise exception 'send_survey: the closing day is over' using errcode = 'check_violation';
	end if;

	select count(*) into question_count from private.list_survey_questions(survey.pages) as listed where listed.parent is null;

	insert into public.notifications (member_id, kind, title, body, href)
	select member.id, 'surveys', survey.title, private.survey_length(question_count) || '. Tik om mee te doen.',
		'/enquete/?id=' || survey.id
	from public.members as member
	where member.auth_user_id is not null
		and (
			send_survey.audience = 'everyone'
			or (send_survey.audience = 'staff' and member.rank <> 'member')
			or (send_survey.audience = 'meetup_visitors' and exists (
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
			or (send_survey.audience = 'scanned' and exists (
				select 1 from public.scans as scan where scan.event_id = survey.event_id and scan.member_id = member.id
			))
			or (send_survey.audience = 'con_staff' and exists (
				select 1 from public.staff where staff.event_id = survey.event_id and staff.member_id = member.id
			))
		);

	get diagnostics reached = row_count;

	update public.surveys
	set status = 'open',
		sent_by = private.current_member_id(),
		sent_at = now(),
		audience = send_survey.audience,
		audience_count = reached
	where id = survey.id;
end;
$function$;

COMMENT ON FUNCTION public.send_survey(bigint,public.survey_audience) IS 'Sends a draft to its audience, for Inhoud with edit access, after checking its pages (find_survey_problem()). Security definer because no role may write the status, who it went to or the notifications.';

GRANT ALL ON FUNCTION public.send_survey(bigint, public.survey_audience) TO authenticated;