-- Two additions to Beheer (after manage_access_and_roles):
--
-- 1. Only the oyabun changes what the web_developer role opens. Only the oyabun gives that role, so nobody else may
--    widen or narrow it either: save_module_access() refuses a web_developer cell from anyone else.
-- 2. More steps in the audit log, so Beheer › Logboek shows them under Geld and Evenementen: a claim marked paid and
--    an event published. Inhoud's steps (a post published, a page version approved) are logged in its own migration,
--    log_content_steps.


-- ---------------------------------------------------------------------------------------------------
-- 1. The web_developer column is the oyabun's
-- ---------------------------------------------------------------------------------------------------

-- The same function as in manage_access_and_roles, with one more check per cell: a cell of the web_developer role
-- only changes when the oyabun saves it. It is checked here and not in protect_fixed_access_cells, because a
-- migration or the database owner may still set that column.
create or replace function public.save_module_access(changes jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	change record;
begin
	if private.access_level('manage') <> 'edit' then
		raise exception 'save_module_access: only Beheer with edit access changes the access table'
			using errcode = 'insufficient_privilege';
	end if;

	for change in
		select item.id, item.access
		from jsonb_to_recordset(changes) as item (id bigint, access public.access)
	loop
		if private.current_rank() is distinct from 'oyabun' and exists (
			select 1 from public.module_access as cell
			where cell.id = change.id and cell.internal_role = 'web_developer' and cell.access <> change.access
		) then
			raise exception 'save_module_access: only the oyabun changes what web_developer opens'
				using errcode = 'insufficient_privilege';
		end if;

		update public.module_access as cell
		set access = change.access
		where cell.id = change.id;

		if not found then
			raise exception 'save_module_access: there is no cell %', change.id
				using errcode = 'no_data_found';
		end if;
	end loop;

	if private.access_level('manage') <> 'edit' then
		raise exception 'save_module_access: you cannot take away your own access to Beheer'
			using errcode = 'check_violation';
	end if;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. A paid claim and a published event in the audit log
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that logs a claim the moment it is marked paid (mark_expense_claims_paid in migration
-- create_money). The amount and what it was for are copied into the details, so the log reads "Declaratie van Name
-- Surname uitbetaald · € 12,50" without a join. SECURITY DEFINER because nobody may insert into audit_log directly.
create function private.log_expense_claim_paid()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if old.status = 'paid' or new.status <> 'paid' then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, subject_member_id, details)
	values (
		new.paid_by,
		'expense_claim_paid',
		new.member_id,
		jsonb_build_object('claim_id', new.id, 'amount_cents', new.amount_cents, 'description', new.description)
	);
	return new;
end;
$$;

create trigger log_expense_claim_paid
after update of status on public.expense_claims
for each row execute function private.log_expense_claim_paid();

-- Trigger function that logs an event the moment it is published: made as published, or a concept that becomes
-- published. The one who did it is the signed-in member, or the event's maker when it happened in the database
-- itself (the seed). The name is copied into the details, so the log keeps it after the event is renamed or deleted.
create function private.log_event_published()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.status <> 'published' or (tg_op = 'UPDATE' and old.status = 'published') then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		coalesce(private.current_member_id(), new.created_by),
		'event_published',
		jsonb_build_object('event_id', new.id, 'name', new.name, 'slug', new.slug)
	);
	return new;
end;
$$;

create trigger log_event_published
after insert or update of status on public.events
for each row execute function private.log_event_published();

revoke all on function
	private.log_expense_claim_paid(),
	private.log_event_published()
from public, anon, authenticated, service_role;
