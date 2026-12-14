-- The survey after a con is no longer a fixed template. "Een enquête?" on a con's "Na afloop" opens "Nieuwe enquête",
-- as "Inhoud › Enquêtes" does: a copy of an earlier survey (the one about the con's previous edition chosen already) or
-- a blank one, made with one insert and linked to the con in that insert. So create_con_survey() goes, and Inhoud with
-- edit access may name the con when it makes a survey: only a con, and still one survey per con (the unique key on
-- surveys.event_id). The link stays out of the update grant: a survey stays about the con it was made for.
--
-- 1. The template goes
-- 2. A new survey may name its con


-- ---------------------------------------------------------------------------------------------------
-- 1. The template goes
-- ---------------------------------------------------------------------------------------------------

drop function public.create_con_survey(bigint);


-- ---------------------------------------------------------------------------------------------------
-- 2. A new survey may name its con
-- ---------------------------------------------------------------------------------------------------

-- The policy reads the event as whoever makes the survey: a published con is read by every member, a draft by the
-- event team, and only the event team sees a con's "Na afloop".
drop policy "Inhoud makes surveys" on public.surveys;

create policy "Inhoud makes surveys"
on public.surveys for insert
to authenticated
with check (
	(select private.access_level('content')) = 'edit'
	and status = 'draft'
	and (
		event_id is null
		or exists (select 1 from public.events as event where event.id = surveys.event_id and event.kind = 'con')
	)
);

grant insert (event_id) on public.surveys to authenticated;
