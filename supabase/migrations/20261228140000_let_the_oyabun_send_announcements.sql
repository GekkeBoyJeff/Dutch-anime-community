-- The Oyabun can send a notification of their own words, from the app "Melding versturen" under Apps, to everyone or to
-- the members of chosen ranks and internal roles. It arrives as a push for whoever switched pushes on and has that kind
-- switched on; pressing it opens the page the sender linked, or else "Meldingen", where the whole text stands.
-- Until now every notification came from something that happened (a new event, a survey, a warn); the team had no way
-- to tell members something in the dashboard.
--
-- 1. A notification kind of its own, 'announcements', so the bell gives it its own icon and a member can switch its push
--    off under "Jij › Meldingen", as every kind with a switch: no row in notification_preferences means it is on.
-- 2. can_send_announcements(): the Oyabun alone may send, and count who a message reaches, because it reaches every
--    member at once. Written once, so the count and the send ask the same.
-- 3. announcement_audience(): who receives. A member in the Discord server (members.in_server) who has an account,
--    with one of the chosen ranks or internal roles; a member who has both gets it once. Everyone is all seven ranks,
--    because every member has one. The count and the send both read it, so the number the dialog shows before sending
--    is the number of rows the send writes.
-- 4. count_announcement_audience(): how many that is, for the dialog before sending.
-- 5. send_announcement(): checks the words and the link, writes one notification per member in one statement (the
--    trigger send_push_for_notification pushes each as it pushes every notification), and writes one step in the audit
--    log with the title, the link, the roles and how many it reached. Not the text: a notice to the moderators may name
--    a member, and the text lives only in the notifications themselves, which go once read and after 30 days at most.
--    A link is a path of this site: it starts with "/" and holds no "//" and no backslash anywhere. A push opens only
--    this site, and in the bell's list a browser reads a backslash as "/" and drops "." and ".." from a path, so
--    "//other.site", "/\other.site" and "/.//other.site" would each lead to another site.
-- 6. The step's module, Apps, in audit_action_module(): without it the step cannot be written (audit_log.module is
--    not null). The comments of the audit log and of the log triggers said the triggers are the only way in; they now
--    say that only functions of this database write it, as their owner.
-- The privacy statement needs no change: it names notifications and pushes with consent that can be withdrawn, keeps
-- notifications until read and 30 days at most, and the log two years; this adds a kind of each, nothing new.


-- ---------------------------------------------------------------------------------------------------
-- 1. The kind
-- ---------------------------------------------------------------------------------------------------

alter type public.notification_kind add value 'announcements';


-- ---------------------------------------------------------------------------------------------------
-- 2. Who may send
-- ---------------------------------------------------------------------------------------------------

create function private.can_send_announcements()
returns boolean
language sql
stable
set search_path = ''
as $$
	select coalesce(private.current_rank() = 'oyabun', false);
$$;

revoke all on function private.can_send_announcements() from public, anon, authenticated, service_role;

comment on function private.can_send_announcements() is
	'Whether the signed-in member may send a notification of their own to everyone or to roles (send_announcement()) and count who it reaches (count_announcement_audience()): the oyabun alone, because it reaches every member at once. Only those two call it, as their owner, so nobody else may execute it; it runs as that caller and reads the rank through current_rank().';


-- ---------------------------------------------------------------------------------------------------
-- 3. Who receives
-- ---------------------------------------------------------------------------------------------------

create function private.announcement_audience(ranks public.member_rank[], internal_roles public.internal_role[])
returns setof bigint
language sql
stable
set search_path = ''
as $$
	select member.id
	from public.members as member
	where member.in_server
		and member.auth_user_id is not null
		and (
			member.rank = any (announcement_audience.ranks)
			or exists (
				select 1
				from public.member_internal_roles as held
				where held.member_id = member.id and held.internal_role = any (announcement_audience.internal_roles)
			)
		);
$$;

revoke all on function private.announcement_audience(public.member_rank[], public.internal_role[])
	from public, anon, authenticated, service_role;

comment on function private.announcement_audience(public.member_rank[], public.internal_role[]) is
	'The members a notification of the oyabun reaches: in the Discord server (members.in_server) and with an account, holding one of these ranks or one of these internal roles, each member once. The one rule both count_announcement_audience() and send_announcement() read, so the count is the send. Only those two call it, as their owner, so nobody else may execute it; it runs as that caller, who reads every member.';


-- ---------------------------------------------------------------------------------------------------
-- 4. How many it reaches
-- ---------------------------------------------------------------------------------------------------

create function public.count_announcement_audience(ranks public.member_rank[], internal_roles public.internal_role[])
returns integer
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
	if not private.can_send_announcements() then
		raise exception 'count_announcement_audience: only the oyabun' using errcode = 'insufficient_privilege';
	end if;

	return (
		select count(*)::integer
		from private.announcement_audience(count_announcement_audience.ranks, count_announcement_audience.internal_roles)
	);
end;
$$;

revoke all on function public.count_announcement_audience(public.member_rank[], public.internal_role[])
	from public, anon, authenticated, service_role;
grant execute on function public.count_announcement_audience(public.member_rank[], public.internal_role[]) to authenticated;

comment on function public.count_announcement_audience(public.member_rank[], public.internal_role[]) is
	'How many members a notification to these ranks and internal roles reaches (announcement_audience()), for the dialog before it is sent, for the oyabun alone (can_send_announcements()). Security definer because a member reads only their own row of members and nobody but Leden and Beheer reads everyone; it checks who asks itself and gives only the number.';


-- ---------------------------------------------------------------------------------------------------
-- 5. Sending
-- ---------------------------------------------------------------------------------------------------

create function public.send_announcement(
	title text,
	body text,
	href text,
	ranks public.member_rank[],
	internal_roles public.internal_role[]
)
returns integer
language plpgsql
security definer
set search_path = ''
as $$
declare
	clean_title text := regexp_replace(send_announcement.title, '^\s+|\s+$', '', 'g');
	clean_body text := regexp_replace(send_announcement.body, '^\s+|\s+$', '', 'g');
	clean_href text := nullif(regexp_replace(send_announcement.href, '^\s+|\s+$', '', 'g'), '');
	reached integer;
begin
	if not private.can_send_announcements() then
		raise exception 'send_announcement: only the oyabun' using errcode = 'insufficient_privilege';
	end if;

	if coalesce(char_length(clean_title), 0) not between 1 and 60 then
		raise exception 'send_announcement: the title is 1 to 60 characters' using errcode = 'check_violation';
	end if;

	if coalesce(char_length(clean_body), 0) not between 1 and 280 then
		raise exception 'send_announcement: the text is 1 to 280 characters' using errcode = 'check_violation';
	end if;

	if clean_href is not null and not (clean_href ~ '^/' and clean_href !~ '//|\\|\s' and char_length(clean_href) <= 300) then
		raise exception 'send_announcement: the link is a path of this site: a / at the start, no // and no backslash'
			using errcode = 'check_violation';
	end if;

	if coalesce(cardinality(send_announcement.ranks), 0) + coalesce(cardinality(send_announcement.internal_roles), 0) = 0 then
		raise exception 'send_announcement: no rank or role chosen' using errcode = 'check_violation';
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	select audience.member_id, 'announcements', clean_title, clean_body, clean_href
	from private.announcement_audience(send_announcement.ranks, send_announcement.internal_roles) as audience (member_id);

	get diagnostics reached = row_count;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		private.current_member_id(),
		'announcement_sent',
		jsonb_build_object(
			'title', clean_title,
			'href', clean_href,
			'ranks', coalesce(send_announcement.ranks, '{}'),
			'internal_roles', coalesce(send_announcement.internal_roles, '{}'),
			'reached', reached
		)
	);

	return reached;
end;
$$;

revoke all on function public.send_announcement(text, text, text, public.member_rank[], public.internal_role[])
	from public, anon, authenticated, service_role;
grant execute on function public.send_announcement(text, text, text, public.member_rank[], public.internal_role[]) to authenticated;

comment on function public.send_announcement(text, text, text, public.member_rank[], public.internal_role[]) is
	'Sends a notification of the oyabun''s own words (can_send_announcements()) to the members of these ranks and internal roles (announcement_audience()), one row each in one statement, and answers how many it reached. It trims the words, refuses a title outside 1 to 60 characters, a text outside 1 to 280, a link that is not a path of this site (a / at the start, no // and no backslash anywhere, no whitespace, at most 300 characters) and no rank or role at all, and logs the title, the link, the roles and the reach, never the text. Security definer because nobody may write notifications or the audit log directly.';


-- ---------------------------------------------------------------------------------------------------
-- 6. The audit log
-- ---------------------------------------------------------------------------------------------------

create or replace function private.audit_action_module(action text)
returns public.dashboard_module
language sql
immutable
set search_path = ''
as $$
	select (case action
		when 'warn_given' then 'members'
		when 'warn_revoked' then 'members'
		when 'ban_given' then 'members'
		when 'ban_lifted' then 'members'
		when 'note_added' then 'members'
		when 'note_removed' then 'members'
		when 'link_added' then 'members'
		when 'link_removed' then 'members'
		when 'module_access_changed' then 'manage'
		when 'internal_role_granted' then 'manage'
		when 'internal_role_revoked' then 'manage'
		when 'expense_claim_paid' then 'money'
		when 'event_published' then 'events'
		when 'post_published' then 'content'
		when 'page_version_approved' then 'content'
		when 'survey_sent' then 'content'
		when 'announcement_sent' then 'apps'
	end)::public.dashboard_module;
$$;

comment on table public.audit_log is
	'The changes of module access and internal roles, the moderation steps (warns, bans, notes and links), and from money, events, content, surveys and apps only a claim paid, an event or post published, a page version approved, a survey sent and a notification the oyabun sent; for the Logboek of Beheer and Leden. Rows come only from functions of this database that run as their owner (the log triggers, and send_announcement(), which has no row of its own to hang a trigger on): no role has an insert, update or delete grant, and refuse_audit_log_change() refuses every change and every removal of a step younger than two years, so the log proves what happened. No foreign keys on purpose, so a step outlives the members it names.';

comment on function private.log_post_published() is
	'Trigger that writes a step in the audit log when a post is published. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';

comment on function private.log_expense_claim_paid() is
	'Trigger that writes a step in the audit log when a claim is marked paid. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';

comment on function private.log_page_version_approved() is
	'Trigger that writes a step in the audit log when a version of a page goes live. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';

comment on function private.log_internal_role_change() is
	'Trigger that writes a step in the audit log when an internal role is given or taken away. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';

comment on function private.log_module_access_change() is
	'Trigger that writes a step in the audit log for every changed cell of the access table, whoever changes it. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';

comment on function private.log_survey_sent() is
	'Trigger that writes a step in the audit log when a survey is sent. Security definer because nobody may insert into audit_log directly: only functions of this database write it, as their owner.';
