-- Personal data is removed once its retention period is over, so what the privacy statement promises actually
-- happens. This migration adds the functions; a later one schedules them every night. It adds:
-- - the foreign keys the clean-up deletes through: a warn's or ban's Discord actions go with it, a warn merged into one
--   that goes loses that link, a member link loses a deleted ticket, a conversation's mails go with it; scans, sign-ups
--   and claims may lose their member, so their counts and amounts stay without the person; and a claim may lose its
--   receipt once it is paid or rejected;
-- - two ways a member leaves: private.remove_site_account() (the site account goes, the person stays a member of the
--   Discord server) and private.forget_member() (also their name, and what only they need); delete_my_account() now
--   forgets the member who calls it;
-- - private.remove_expired_data(), one statement per rule of the privacy statement, returning how many rows each rule
--   changed;
-- - private.receipts_kept_from(), the one place that says until when receipts are kept;
-- - two functions for the Edge Function remove-expired-files, which removes the files SQL cannot remove: receipts past
--   their period and the banners of members without a site account;
-- - the audit log lets go of steps older than two years, and removing a note or a link writes no step when nobody is
--   signed in (the clean-up).


-- ---------------------------------------------------------------------------------------------------
-- 1. Foreign keys the clean-up deletes through
-- ---------------------------------------------------------------------------------------------------

-- A Discord action belongs to its warn or ban: it goes with it.
alter table public.discord_actions
	drop constraint discord_actions_warn_id_fkey,
	add constraint discord_actions_warn_id_fkey foreign key (warn_id) references public.warns (id) on delete cascade,
	drop constraint discord_actions_ban_id_fkey,
	add constraint discord_actions_ban_id_fkey foreign key (ban_id) references public.bans (id) on delete cascade;

-- A yellow warn merged into a red one loses that link when the red one goes.
alter table public.warns
	drop constraint warns_merged_into_fkey,
	add constraint warns_merged_into_fkey foreign key (merged_into) references public.warns (id) on delete set null;

-- A member link keeps standing when the ticket it came from goes.
alter table public.member_links
	drop constraint member_links_ticket_id_fkey,
	add constraint member_links_ticket_id_fkey foreign key (ticket_id) references public.tickets (id) on delete set null;

-- A conversation's mails go with it (and their attachment rows with them).
alter table public.mail_messages
	drop constraint mail_messages_conversation_id_fkey,
	add constraint mail_messages_conversation_id_fkey
		foreign key (conversation_id) references public.mail_conversations (id) on delete cascade;

-- A scan, a sign-up and a claim can lose their member: the counts per event and the amounts in the year overview stay
-- without the person. A claim keeps its key without a delete action, so a forgotten member's row stays until the claim
-- lets go of it (rule 10 of remove_expired_data).
alter table public.scans alter column member_id drop not null;
alter table public.signups alter column member_id drop not null;

-- A claim loses its receipt only once it is done: one that is open or approved always has one.
alter table public.expense_claims
	alter column member_id drop not null,
	alter column receipt_path drop not null,
	add constraint expense_claims_receipt_until_done check (receipt_path is not null or status in ('paid', 'rejected'));


-- ---------------------------------------------------------------------------------------------------
-- 2. Two ways a member leaves
-- ---------------------------------------------------------------------------------------------------

-- When an account goes, only the sign-ups of events that are not over go with it (every spot passes to the waiting
-- list, as when someone cancels). Those of events that are over stay, for the counts; forgetting a member takes the
-- person off them. "Over" as everywhere: a weekly event never is.
create or replace function private.cancel_signups_of_deleted_account()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	freed_event bigint;
begin
	for freed_event in
		select signup.event_id
		from public.signups as signup
		join public.events as event on event.id = signup.event_id
		where signup.member_id = new.id
			and (event.is_weekly or coalesce(event.ends_at, event.starts_at) >= now())
		order by signup.event_id
	loop
		perform 1 from public.events where id = freed_event for update;
		delete from public.signups where event_id = freed_event and member_id = new.id;
		perform private.fill_open_spots(freed_event);
	end loop;
	return new;
end;
$$;

-- The site account goes; the person stays a member of the Discord server, with their Discord name, rank and history.
-- Internal roles go first, while the row is still linked, so the audit log records the signed-in member who deleted
-- their account as the one who did it (an empty actor when the clean-up does it). Emptying auth_user_id runs two
-- triggers: cancel_signups_of_deleted_account and clear_bank_details_of_deleted_account. A new card token makes the
-- old QR code worthless. The banner file is removed later by remove-expired-files.
create function private.remove_site_account(target_member bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	account uuid;
begin
	select auth_user_id into account from public.members where id = target_member;

	delete from public.member_internal_roles where member_id = target_member;
	delete from public.notifications where member_id = target_member;
	delete from public.notification_preferences where member_id = target_member;
	delete from public.push_subscriptions where member_id = target_member;

	update public.members
	set
		auth_user_id = null,
		display_name = null,
		favourite_anime = null,
		about = null,
		card_photo = 'discord',
		show_on_thank_you_wall = false,
		card_token = gen_random_uuid(),
		card_banner_path = null,
		shows_card_banner = false
	where id = target_member;

	-- Its sessions and refresh tokens cascade.
	if account is not null then
		delete from auth.users where id = account;
	end if;
end;
$$;

revoke all on function private.remove_site_account(bigint) from public, anon, authenticated, service_role;

-- The member is forgotten: the site account goes, and with it what only they need. Kept while their own rule allows:
-- warns, bans, notes and member links (keeping a banned person out needs the Discord ID), and claims (the money
-- records). Made anonymous, so the counts and results stay: scans, sign-ups of events that are over, survey answers.
-- Deleted: places on a waiting list, staff and roster rows (also of a con still to come: they left), survey
-- participation, Ko-fi name links. The rank and
-- whether the person is still in the server stay: they are facts about the Discord account the moderators need.
-- A survey answered with a Discord name is not linked to the member; it is made anonymous a year after its survey
-- closed (remove_expired_data).
create function private.forget_member(target_member bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
	perform private.remove_site_account(target_member);

	update public.scans set member_id = null where member_id = target_member;
	delete from public.signups where member_id = target_member and status <> 'signed_up';
	update public.signups set member_id = null where member_id = target_member;
	delete from public.staff where member_id = target_member;
	update public.survey_responses
	set member_id = null, discord_handle = null, mode = 'anonymous'
	where member_id = target_member;
	delete from public.survey_participants where member_id = target_member;
	delete from public.kofi_names where member_id = target_member;

	update public.members
	set
		discord_name = 'Verwijderd lid',
		discord_handle = '',
		discord_avatar_url = null,
		deleted_at = now()
	where id = target_member;
end;
$$;

revoke all on function private.forget_member(bigint) from public, anon, authenticated, service_role;

-- "Account verwijderen" under Jij: the signed-in member is forgotten (forget_member). An access token already handed
-- out stays valid until it expires (about an hour), but it no longer belongs to any member, so RLS gives it nothing.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	own_member_id bigint;
begin
	select id into own_member_id from public.members where auth_user_id = (select auth.uid());

	if own_member_id is null then
		raise exception 'delete_my_account: no signed-in member'
			using errcode = 'insufficient_privilege';
	end if;

	perform private.forget_member(own_member_id);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. The audit log and the log triggers
-- ---------------------------------------------------------------------------------------------------

-- The audit log stays append-only, except that the clean-up removes steps older than two years. Only the table's owner
-- can delete here at all (no role has a delete grant), so the age is the only check needed. OLD is empty for TRUNCATE,
-- which this function also serves, hence the nested check.
create or replace function private.refuse_audit_log_change()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	if tg_op = 'DELETE' then
		if old.created_at < now() - interval '2 years' then
			return old;
		end if;
	end if;

	raise exception 'audit_log is append-only: rows cannot be changed or removed'
		using errcode = 'insufficient_privilege';
end;
$$;

-- As before, plus: the clean-up (nobody signed in) removes an old note without a new step, because a new one would keep
-- the removed note's trace two more years. Today a note is only deleted by someone signed in (remove_member_note), so an
-- empty actor means the clean-up.
create or replace function private.log_note_removed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if tg_op = 'UPDATE' then
		if old.archived_at is null and new.archived_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (new.archived_by, 'note_removed', new.member_id, '{}');
		end if;
		return new;
	end if;

	if private.current_member_id() is null then
		return old;
	end if;

	if old.archived_at is null then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (private.current_member_id(), 'note_removed', old.member_id, '{}');
	end if;
	return old;
end;
$$;

-- As before, plus: the clean-up (nobody signed in) removes an old member link without a new step, for the same reason as
-- a note. Today a link is only deleted by a signed-in member under RLS, so an empty actor means the clean-up.
create or replace function private.log_moderation_step()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if tg_table_name = 'member_links' and tg_op = 'DELETE' then
		if private.current_member_id() is null then
			return old;
		end if;

		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (
			private.current_member_id(),
			'link_removed',
			old.member_id,
			jsonb_build_object('other_member_id', old.other_member_id, 'kind', old.kind)
		);
		return old;
	end if;

	if tg_table_name = 'warns' then
		if tg_op = 'INSERT' then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.given_by,
				'warn_given',
				new.member_id,
				jsonb_build_object('colour', new.colour, 'reason', new.reason, 'is_combined', new.is_combined)
			);
		elsif old.revoked_at is null and new.revoked_at is not null then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.revoked_by,
				'warn_revoked',
				new.member_id,
				jsonb_build_object('colour', new.colour, 'reason', new.revoke_reason)
			);
		end if;
		return new;
	end if;

	if tg_table_name = 'bans' then
		if tg_op = 'INSERT' then
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (
				new.banned_by,
				'ban_given',
				new.member_id,
				jsonb_build_object('reason', new.reason, 'also_in_discord', new.also_in_discord)
			);
		elsif old.lifted_at is null and new.lifted_at is not null then
			-- An unban comes from Amelia, so nobody in the dashboard did it.
			insert into public.audit_log (actor_member_id, action, subject_member_id, details)
			values (null, 'ban_lifted', new.member_id, '{}');
		end if;
		return new;
	end if;

	if tg_table_name = 'member_notes' then
		insert into public.audit_log (actor_member_id, action, subject_member_id, details)
		values (new.written_by, 'note_added', new.member_id, '{}');
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (
		new.added_by,
		'link_added',
		new.member_id,
		jsonb_build_object(
			'other_member_id', new.other_member_id,
			'kind', new.kind,
			'ticket', (select ticket.number from public.tickets as ticket where ticket.id = new.ticket_id)
		)
	);
	return new;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. The clean-up
-- ---------------------------------------------------------------------------------------------------

-- The first day of the money years whose receipts are kept: a receipt, and a claim's member, stay until two years after
-- the end of their money year (a claim's money year is its receipt date, a cost's the day it was spent). One place for
-- remove_expired_data(), list_expired_files() and clear_removed_receipts().
create function private.receipts_kept_from()
returns date
language sql
stable
set search_path = ''
as $$
	select (date_trunc('year', (now() at time zone 'Europe/Amsterdam')::date) - interval '2 years')::date;
$$;

revoke all on function private.receipts_kept_from() from public, anon, authenticated, service_role;

-- Removes what is past its period, one statement per rule of the privacy statement, all or nothing: a night that fails
-- keeps the data one more day, and the next night tries again. Returns how many rows each rule changed. Run by pg_cron
-- as the database owner (a later migration schedules it); nobody else may call it.
-- "Over" for an event is what the database uses everywhere: a weekly event never is; otherwise its end, or its start
-- without an end. An empty date never counts as old.
create function private.remove_expired_data()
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

	-- 11. A warn goes a year after it stopped counting, with its Discord actions.
	delete from public.warns where counts_until < now() - interval '1 year';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('warns', affected);

	-- 12. A ban goes once it is lifted, with its Discord actions.
	delete from public.bans where lifted_at is not null;
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('bans', affected);

	-- 13–15. Notes, tickets and member links go after two years. A member link loses a deleted ticket.
	delete from public.member_notes where created_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('notes', affected);

	delete from public.tickets where closed_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('tickets', affected);

	delete from public.member_links where created_at < now() - interval '2 years';
	get diagnostics affected = row_count;
	changed := changed || jsonb_build_object('member_links', affected);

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

revoke all on function private.remove_expired_data() from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 5. The files the clean-up removes through the Storage API
-- ---------------------------------------------------------------------------------------------------

-- RPC for remove-expired-files only (service role): the files past their period that still exist, read from
-- storage.objects so a night that failed halfway simply finds the rest again. Receipts of paid or rejected claims and of
-- costs two years after their money year (a claim's money year is its receipt date, a cost's the day it was spent), as
-- long as no row still inside its period points at the same file; and every banner in the folder of a member without a
-- site account (only a signed-in member can upload one).
create function public.list_expired_files()
returns table (bucket text, path text)
language sql
stable
security definer
set search_path = ''
as $$
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'receipts'
		and object.name in (
			select claim.receipt_path
			from public.expense_claims as claim
			where claim.status in ('paid', 'rejected') and claim.receipt_date < private.receipts_kept_from()
			union
			select cost.receipt_path
			from public.costs as cost
			where cost.spent_on < private.receipts_kept_from()
		)
		-- A cost made from a claim shares its receipt: the file stays while any row that still keeps it points at it.
		and not exists (
			select 1
			from public.expense_claims as claim
			where claim.receipt_path = object.name
				and (claim.status not in ('paid', 'rejected') or claim.receipt_date >= private.receipts_kept_from())
		)
		and not exists (
			select 1
			from public.costs as cost
			where cost.receipt_path = object.name and cost.spent_on >= private.receipts_kept_from()
		)
	union all
	select object.bucket_id, object.name
	from storage.objects as object
	where object.bucket_id = 'card-banners'
		and not exists (
			select 1
			from public.members as member
			where member.id::text = split_part(object.name, '/', 1) and member.auth_user_id is not null
		);
$$;

revoke all on function public.list_expired_files() from public, anon, authenticated;
grant execute on function public.list_expired_files() to service_role;

-- RPC for remove-expired-files only (service role), after it removed files: a finished claim or a cost past its money
-- year whose receipt file no longer exists loses the path. It looks at what is gone, not at what this run removed, so a
-- path is cleared on a later night when a run failed after removing the file. Returns how many rows lost their receipt.
create function public.clear_removed_receipts()
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	cleared integer;
	cleared_costs integer;
begin
	update public.expense_claims as claim
	set receipt_path = null
	where claim.receipt_path is not null
		and claim.status in ('paid', 'rejected')
		and claim.receipt_date < private.receipts_kept_from()
		and not exists (
			select 1 from storage.objects as object
			where object.bucket_id = 'receipts' and object.name = claim.receipt_path
		);
	get diagnostics cleared = row_count;

	update public.costs as cost
	set receipt_path = null
	where cost.receipt_path is not null
		and cost.spent_on < private.receipts_kept_from()
		and not exists (
			select 1 from storage.objects as object
			where object.bucket_id = 'receipts' and object.name = cost.receipt_path
		);
	get diagnostics cleared_costs = row_count;

	return cleared + cleared_costs;
end;
$$;

revoke all on function public.clear_removed_receipts() from public, anon, authenticated;
grant execute on function public.clear_removed_receipts() to service_role;
