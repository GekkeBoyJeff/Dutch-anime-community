-- The audit log names the dashboard module each step belongs to, in a column of its own. Until now the module was worked
-- out in three places: the policy that lets Leden read its eight moderation steps, a list of those steps in the
-- dashboard's code, and the code that writes each step's sentence. Now the database decides it once:
-- private.audit_action_module() names the module of every kind of step, and the column is generated from the step's
-- action, so it can never disagree with that list and no function that writes a step changes. Leden's policy reads
-- module = 'members'.

-- The module of every kind of step the database writes. A new kind of step gets its line here, in the migration that
-- starts writing it: without one, writing that step fails (module is not null), so its own test catches the gap.
create function private.audit_action_module(action text)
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
	end)::public.dashboard_module;
$$;

revoke all on function private.audit_action_module(text) from public, anon, authenticated;

-- Adding a stored generated column rewrites the table and fills the steps already in the log, without the row triggers
-- that keep the log append-only.
alter table public.audit_log
	add column module public.dashboard_module generated always as (private.audit_action_module(action)) stored not null;

comment on column public.audit_log.module is
	'The dashboard module the step belongs to, generated from its action by private.audit_action_module().';

-- Leden reads the steps of its own module; Beheer still reads every step ("Beheer reads the audit log").
drop policy "Leden reads the moderation steps" on public.audit_log;

create policy "Leden reads the moderation steps" on public.audit_log
for select to authenticated
using (
	(select private.access_level('members')) <> 'none'
	and module = 'members'
);
