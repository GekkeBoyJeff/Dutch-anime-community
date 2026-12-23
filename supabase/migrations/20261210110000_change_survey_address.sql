-- The survey page moves from /e/ to /enquete/, because nobody could guess from /e/ that it is where a survey is filled
-- in. Two functions follow:
--   - send_survey() writes the address into every notification it makes, so it writes the new one; it is otherwise the
--     same as in 20261122170100_survey_after_a_con.sql. Notifications already sent keep /e/?id=…, which the site's
--     server sends on to /enquete/ (public/.htaccess), so they keep working without rewriting stored rows.
--   - is_page_address() keeps editors' pages off /enquete, where the code now has its page, and still off /e, which the
--     server sends on and a page there could never be reached; it is otherwise the same as in
--     20261129120000_nested_addresses_and_menu_in_navigation.sql.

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
		'/enquete/?id=' || survey.id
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

-- Whether an address can be a page: lower-case words and numbers with a dash between them, in parts split by a slash
-- (/over-dac/geschiedenis), at most 80 characters. Not where the code has a page or a folder of its own: the dashboard,
-- sign-in, the editor's preview, the survey page (/enquete, and /e, its old address), the page after deleting an
-- account, the files in public/ (media, downloads), the 404 page, and the pages of events and posts (/events/<slug>,
-- /nieuws/<slug>). The same rule is in the page editor (findPathProblem.ts). Replacing the function keeps its grants.
create or replace function private.is_page_address(address text)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select address ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$'
		and char_length(address) <= 80
		and address !~ '^/(dashboard|login|voorbeeld|e|enquete|account-verwijderd|media|downloads|404)(/|$)'
		and address !~ '^/(events|nieuws)/';
$$;
