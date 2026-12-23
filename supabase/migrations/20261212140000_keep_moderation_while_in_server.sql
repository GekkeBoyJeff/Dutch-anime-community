-- Moderation stays longer than the clean-up of migration remove_old_personal_data kept it: warns (also once they no
-- longer count), notes, account links and lifted bans stay as long as their member is in the Discord server or has a
-- ban that still holds, and five years after the member left, so someone who comes back is recognised. A ticket stays
-- until five years after it closed and nobody in it is kept any more. A ban that holds always stays. This replaces
-- rules 11 to 15 of private.remove_expired_data().


-- ---------------------------------------------------------------------------------------------------
-- 1. Whose moderation is kept
-- ---------------------------------------------------------------------------------------------------

-- Whether the moderation about a member stays: while they are in the server, while a ban of theirs holds, and until
-- five years after Amelia last saw them once they left. An unknown member, or one never seen, is kept: an empty date
-- never counts as old. The one place this period is written.
create function private.moderation_is_kept(target_member bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select coalesce((
		select member.in_server
			or member.last_seen_at is null
			or member.last_seen_at >= now() - interval '5 years'
			or exists (select 1 from public.bans as ban where ban.member_id = member.id and ban.lifted_at is null)
		from public.members as member
		where member.id = target_member
	), true);
$$;

revoke all on function private.moderation_is_kept(bigint) from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. The clean-up, with rules 11 to 15 replaced
-- ---------------------------------------------------------------------------------------------------

-- As before (migration remove_old_personal_data), with moderation kept as the owner chose: while its member is kept.
-- Removes what is past its period, one statement per rule of the privacy statement, all or nothing: a night that fails
-- keeps the data one more day, and the next night tries again. Returns how many rows each rule changed. Run by pg_cron
-- as the database owner (a later migration schedules it); nobody else may call it.
-- "Over" for an event is what the database uses everywhere: a weekly event never is; otherwise its end, or its start
-- without an end. An empty date never counts as old.
create or replace function private.remove_expired_data()
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
	today date := (now() at time zone 'Europe/Amsterdam')::date;
	changed jsonb := '{}';
	affected bigint;
	leaving bigint;
begin
	-- 1. A site account without sign-in or refreshed session for two years goes; the person stays a member. Supabase
	-- does not update last_sign_in_at when an installed app refreshes its session, so the newest session counts too.
	-- auth.sessions.refreshed_at has no time zone and is in UTC.
	affected := 0;
	for leaving in
		select member.id
		from public.members as member
		join auth.users as account on account.id = member.auth_user_id
		where greatest(
			account.last_sign_in_at,
			(
				select max(greatest(session.refreshed_at at time zone 'UTC', session.updated_at))
				from auth.sessions as session
				where session.user_id = account.id
			)
		) < now() - interval '2 years'
	loop
		perform private.remove_site_account(leaving);
		affected := affected + 1;
	end loop;
	changed := changed || jsonb_build_object('site_accounts', affected);

	-- 2. A member who left the server and was not seen there for two years is forgotten.
	affected := 0;
	for leaving in
		select id from public.members
		where not in_server and last_seen_at < now() - interval '2 years' and deleted_at is null
	loop
		perform private.forget_member(leaving);
		affected := affected + 1;
	end loop;
	changed := changed || jsonb_build_object('forgotten_members', affected);

	-- 3. Badge scans lose their member after two years.
	update public.scans set member_id = null
	where member_id is not null and scanned_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('scans', affected);

	-- 4. A year after an event is over, its waiting list goes and its sign-ups lose their member.
	delete from public.signups as signup
	using public.events as event
	where event.id = signup.event_id
		and signup.status <> 'signed_up'
		and not event.is_weekly
		and coalesce(event.ends_at, event.starts_at) < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('waiting_list', affected);

	update public.signups as signup
	set member_id = null
	from public.events as event
	where event.id = signup.event_id
		and signup.member_id is not null
		and not event.is_weekly
		and coalesce(event.ends_at, event.starts_at) < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('signups', affected);

	-- 5. A year after an event is over, its staff goes, with their days, roster, withdrawals and packing list.
	delete from public.staff as staff
	using public.events as event
	where event.id = staff.event_id
		and not event.is_weekly
		and coalesce(event.ends_at, event.starts_at) < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('staff', affected);

	-- 6. A year after a survey closed, its answers become anonymous and who took part goes; the results stay.
	update public.survey_responses as response
	set member_id = null, discord_handle = null, mode = 'anonymous'
	from public.surveys as survey
	where survey.id = response.survey_id
		and response.mode <> 'anonymous'
		and survey.closes_on < (today - interval '1 year')::date;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('survey_answers', affected);

	delete from public.survey_participants as participant
	using public.surveys as survey
	where survey.id = participant.survey_id
		and survey.closes_on < (today - interval '1 year')::date;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('survey_participants', affected);

	-- 7. Contact form messages and mail conversations go two years after their last message.
	delete from public.form_messages where created_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('form_messages', affected);

	delete from public.mail_conversations where last_message_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('mail_conversations', affected);

	-- 8. A Ko-fi income keeps its amount and date but loses the supporter's name after two years, and a Ko-fi name's
	-- link to a member goes after two years.
	update public.incomes
	set source = 'Ko-fi'
	where kind = 'kofi' and source <> 'Ko-fi' and received_on < (today - interval '2 years')::date;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('kofi_names_on_incomes', affected);

	delete from public.kofi_names where linked_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('kofi_links', affected);

	-- 9. A claim that is paid or rejected needs no bank details any more.
	update public.expense_claims
	set iban = null, account_holder = null
	where status in ('paid', 'rejected') and (iban is not null or account_holder is not null);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('bank_details', affected);

	-- 10. Two years after its money year, a paid or rejected claim keeps its amount and description but loses its
	-- member. Its receipt file goes through remove-expired-files.
	update public.expense_claims
	set member_id = null
	where status in ('paid', 'rejected') and member_id is not null and receipt_date < private.receipts_kept_from();
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('claims', affected);

	-- 11–15. Moderation stays while its member is kept (moderation_is_kept): warns, also once they no longer count,
	-- lifted bans, notes and member links go together, five years after the member left the server, unless a ban still
	-- holds. A ticket goes five years after it closed when nobody in it is kept any more. A warn's or ban's Discord
	-- actions go with it; a member link loses a deleted ticket.
	delete from public.warns where not private.moderation_is_kept(member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('warns', affected);

	delete from public.bans where lifted_at is not null and not private.moderation_is_kept(member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('bans', affected);

	delete from public.member_notes where not private.moderation_is_kept(member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('notes', affected);

	delete from public.member_links
	where not private.moderation_is_kept(member_id) and not private.moderation_is_kept(other_member_id);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('member_links', affected);

	delete from public.tickets as ticket
	where ticket.closed_at < now() - interval '5 years'
		and not exists (
			select 1
			from public.members as member
			where member.discord_id in (
				select participant.discord_id from public.ticket_participants as participant where participant.ticket_id = ticket.id
				union
				select ticket.opened_by_discord_id
			)
				and private.moderation_is_kept(member.id)
		);
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('tickets', affected);

	-- 16. A notification goes once it is read.
	delete from public.notifications where read_at is not null;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('notifications', affected);

	-- 17. The hourly counters of submissions per internet address keep an hour, also without a new submission.
	delete from private.form_submissions_by_ip where created_at < now() - interval '1 hour';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('form_counters', affected);

	delete from private.survey_answers_by_ip where created_at < now() - interval '1 hour';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('survey_counters', affected);

	-- 19. A forgotten member who is no longer in the server goes altogether once nothing refers to them any more. The
	-- foreign keys decide: a warn, ban, note or link that still points at them keeps the row. While someone is in the
	-- server, Amelia would make the row again, so it stays.
	affected := 0;
	for leaving in
		select id from public.members where deleted_at is not null and not in_server
	loop
		begin
			delete from public.members where id = leaving;
			affected := affected + 1;
		exception
			when foreign_key_violation then
				null;
		end;
	end loop;
	changed := changed || jsonb_build_object('member_rows', affected);

	-- 18. Last, so the steps this run wrote are young: audit steps older than two years go.
	delete from public.audit_log where created_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('audit_steps', affected);

	return changed;
end;
$$;

