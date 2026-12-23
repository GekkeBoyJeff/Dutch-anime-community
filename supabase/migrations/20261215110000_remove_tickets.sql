-- The dashboard no longer keeps a copy of the closed Discord tickets: "Leden › Tickets", a ticket's page, the count of
-- this week's tickets and the tickets in a member's dossier go, because getting every closed ticket into the dashboard
-- is more work than it is worth. A ticket is still made and handled in Discord (Ticket Tool in #contact-staff); only
-- its copy here goes, with what was written in it. The Edge Function amelia-webhook no longer takes a ticket.
--
-- Dropped:
-- - public.member_links.ticket_id, the ticket a link was about, with its foreign key member_links_ticket_id_fkey, its
--   index member_links_ticket_id_idx and its insert grant to authenticated;
-- - public.ticket_participants, who was in a ticket, with its policy "The moderation ranks read who was in a ticket",
--   its index ticket_participants_discord_id_idx, its checks and its grants;
-- - public.tickets, with its policy "The moderation ranks read tickets", its index tickets_closed_at_idx, its checks
--   and its grants;
-- - private.can_read_tickets(), which only those two policies called.
--
-- Changed, as migration remove_old_personal_data and remove_old_notifications left them otherwise:
-- - private.log_moderation_step(): the step of a new member link no longer names a ticket. Steps already in the log
--   keep theirs: the log is never changed.
-- - private.remove_expired_data(): the rule that removed a ticket five years after it closed goes, and its count
--   ('tickets') with it; the moderation rules 11–15 become 11–14, and the other rules keep their numbers.
--
-- No storage bucket, scheduled job, permission or module row was ever about tickets.
--
-- The privacy statement on /privacy (its "Tekst met inhoudsopgave" block, from migration change_legal_pages) says DAC
-- keeps tickets among what it keeps of moderation, in two sentences: "Moderatie: warns, bans, notities, tickets en
-- koppelingen tussen accounts." under what we keep, and "Moderatie (warns, ook als ze niet meer meetellen, opgeheven
-- bans, notities, tickets en koppelingen): …" under how long. Both lose "tickets"; every other word stays, as does
-- whatever else an editor wrote. Like the legal texts and the ticket wording before it, these words go straight onto
-- the site because the owner asked for everything about tickets to go: a page whose live version holds one of them
-- gets a new live version with the new words, and the version that was live becomes history, so "Versies" shows the
-- change and can put the old words back. An open draft gets the same words in place, so approving it later does not
-- bring the old ones back; nobody edited it, so the check that records an edit is off meanwhile. Nothing asks for a
-- build here: the test site is built right after the migrations reach the test database (deploy-directadmin.yml), and
-- the live site is built by hand once migrate-live.yml has run.


-- ---------------------------------------------------------------------------------------------------
-- 1. The functions that named tickets, without them
-- ---------------------------------------------------------------------------------------------------

-- As before, without the ticket in the step of a new member link: the clean-up (nobody signed in) removes an old member
-- link without a new step, for the same reason as a note. Today a link is only deleted by a signed-in member under RLS,
-- so an empty actor means the clean-up.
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
		jsonb_build_object('other_member_id', new.other_member_id, 'kind', new.kind)
	);
	return new;
end;
$$;

-- As before (migrations remove_old_personal_data, keep_moderation_while_in_server and remove_old_notifications),
-- without the tickets. Removes what is past its period, one statement per rule of the privacy statement, all or
-- nothing: a night that fails keeps the data one more day, and the next night tries again. Returns how many rows each
-- rule changed. Run by pg_cron as the database owner; nobody else may call it.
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

	-- 11–14. Moderation stays while its member is kept (moderation_is_kept): warns, also once they no longer count,
	-- lifted bans, notes and member links go together, five years after the member left the server, unless a ban still
	-- holds. A warn's or ban's Discord actions go with it.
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

	-- 16. A notification goes once it is read, and 30 days after it came, read or not.
	delete from public.notifications where read_at is not null or created_at < now() - interval '30 days';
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


-- ---------------------------------------------------------------------------------------------------
-- 2. The tickets themselves
-- ---------------------------------------------------------------------------------------------------

-- Its foreign key, index and column grant go with the column.
alter table public.member_links drop column ticket_id;

-- Each table's policy, indexes, checks and grants go with it.
drop table public.ticket_participants;
drop table public.tickets;

drop function private.can_read_tickets();


-- ---------------------------------------------------------------------------------------------------
-- 3. The privacy statement
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks of a version with the two sentences of the privacy statement that count tickets among what DAC
-- keeps of moderation, without the tickets. The texts of a block are strings in its JSON, so each sentence is replaced
-- in that text. Only this migration uses it; it is dropped below.
create function private.remove_tickets_from_privacy(blocks jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	blocks_text text := blocks::text;
	wording text[];
begin
	foreach wording slice 1 in array array[
		[
			'Moderatie: warns, bans, notities, tickets en koppelingen tussen accounts.',
			'Moderatie: warns, bans, notities en koppelingen tussen accounts.'
		],
		[
			'Moderatie (warns, ook als ze niet meer meetellen, opgeheven bans, notities, tickets en koppelingen):',
			'Moderatie (warns, ook als ze niet meer meetellen, opgeheven bans, notities en koppelingen):'
		]
	] loop
		blocks_text := replace(blocks_text, wording[1], wording[2]);
	end loop;

	return blocks_text::jsonb;
end;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. The same as in change_ticket_wording,
-- which dropped its own. Only this migration uses it; it is dropped below.
create function private.put_blocks_live(target_page bigint, new_blocks jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
	live public.page_versions;
	new_version bigint;
begin
	select version.* into live
	from public.pages as page
	join public.page_versions as version on version.id = page.live_version_id
	where page.id = target_page;

	update public.page_versions set status = 'replaced' where id = live.id;

	insert into public.page_versions (
		page_id,
		blocks,
		status,
		title,
		path,
		description,
		share_image_path,
		is_visible,
		navigation,
		footer,
		active_menu_url,
		decided_at
	)
	values (
		target_page,
		new_blocks,
		'live',
		live.title,
		live.path,
		live.description,
		live.share_image_path,
		live.is_visible,
		live.navigation,
		live.footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version where id = target_page;
end;
$$;

select private.put_blocks_live(page.id, private.remove_tickets_from_privacy(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.remove_tickets_from_privacy(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.remove_tickets_from_privacy(blocks)
where status in ('draft', 'waiting', 'returned') and private.remove_tickets_from_privacy(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.remove_tickets_from_privacy(jsonb);
drop function private.put_blocks_live(bigint, jsonb);
