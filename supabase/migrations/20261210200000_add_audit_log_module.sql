-- The audit log names the dashboard module each step belongs to, in a column of its own. Until now the module was worked
-- out in three places: the policy that lets Leden read its eight moderation steps, a list of those steps in the
-- dashboard's code, and the code that writes each step's sentence. Now the database decides it once:
-- private.module_of_audit_action() names the module of every kind of step, a trigger fills the column on every new step
-- (so no function that writes a step has to change), the steps already in the log are filled here, and Leden's policy
-- reads module = 'members'.

alter table public.audit_log add column module public.dashboard_module;

comment on column public.audit_log.module is
	'The dashboard module the step belongs to, filled from its action by set_audit_log_module; null for a kind of step module_of_audit_action does not name.';

-- The module of every kind of step the database writes. A new kind of step gets its line here, in the migration that
-- starts writing it; a kind it does not name has no module, and the dashboard shows it as "Overig".
create function private.module_of_audit_action(action text)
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

revoke all on function private.module_of_audit_action(text) from public, anon, authenticated;

-- Fills the module of a new step from its action, unless the function that writes it gave one. Every step is written by
-- a SECURITY DEFINER function, so this runs as the owner.
create function private.set_audit_log_module()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
	new.module := coalesce(new.module, private.module_of_audit_action(new.action));

	return new;
end;
$$;

revoke all on function private.set_audit_log_module() from public, anon, authenticated;

create trigger set_audit_log_module
before insert on public.audit_log
for each row execute function private.set_audit_log_module();

-- The steps written before this migration get their module too. The log refuses every change
-- (refuse_audit_log_change), so that guard steps aside for this one update and is back before the migration ends.
alter table public.audit_log disable trigger refuse_audit_log_change;

update public.audit_log set module = private.module_of_audit_action(action);

alter table public.audit_log enable trigger refuse_audit_log_change;

-- Leden reads the steps of its own module; Beheer still reads every step ("Beheer reads the audit log").
drop policy "Leden reads the moderation steps" on public.audit_log;

create policy "Leden reads the moderation steps" on public.audit_log
for select to authenticated
using (
	(select private.access_level('members')) <> 'none'
	and module = 'members'
);
