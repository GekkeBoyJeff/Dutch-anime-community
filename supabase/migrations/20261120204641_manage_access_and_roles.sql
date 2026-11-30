-- Beheer: changing the access table (Rollen), giving and taking away internal roles (Interne rollen) and reading
-- every change (Logboek). The tables, the fixed cells, the role policies and the log of role changes are in the
-- first migration (create_members_and_access); this one adds what the Beheer screens need on top:
--
-- - Beheer reads every member, to show who has a role and to find someone to give one.
-- - save_module_access(): changes cells of the access table, all or nothing.
-- - The oyabun's own Beheer cell is fixed, and nobody takes away their own access to Beheer (decision V30).
-- - Every changed cell writes a log row, like a given or removed role already does.
-- - Whoever gets a role gets a notification (and so a push) that says what is new for them.


-- ---------------------------------------------------------------------------------------------------
-- 1. A notification kind for a new internal role
-- ---------------------------------------------------------------------------------------------------

-- "Je bent nu redacteur". Jij › Meldingen shows no switch for it: it answers a change in what you may do, which you
-- must hear about.
alter type public.notification_kind add value 'internal_roles';


-- ---------------------------------------------------------------------------------------------------
-- 2. Beheer reads every member
-- ---------------------------------------------------------------------------------------------------

-- Beheer gives roles to members, so it sees who they are: name, rank, photo. Policies on one table add up (a row is
-- readable when any policy allows it), so this stands beside "Members read themselves; Leden reads everyone". The
-- column grants of the first migration still keep card_token out of reach.
create policy "Beheer reads every member"
on public.members for select
to authenticated
using ((select private.access_level('manage')) <> 'none');


-- ---------------------------------------------------------------------------------------------------
-- 3. The fixed cells, one more
-- ---------------------------------------------------------------------------------------------------

-- The same fixed cells as before (Start and Jij for every rank, Berichten for the oyabun alone), plus the oyabun's
-- Beheer: only the oyabun gives web_developer, and nobody may take their own Beheer away, so nobody may take the
-- oyabun's either. Without it a hoofd yakuza could lock the oyabun out of the one place they alone can act in.
-- The trigger protect_fixed_access_cells (first migration) calls this function, so it applies at once.
create or replace function private.fixed_access(
	cell_rank public.member_rank,
	cell_internal_role public.internal_role,
	cell_module public.dashboard_module
)
returns public.access
language sql
immutable
set search_path = ''
as $$
	select case
		when cell_module in ('start', 'me') and cell_rank is not null then 'edit'
		when cell_module in ('start', 'me') then 'none'
		when cell_module = 'messages' and cell_rank = 'oyabun' then 'edit'
		when cell_module = 'messages' then 'none'
		when cell_module = 'manage' and cell_rank = 'oyabun' then 'edit'
	end::public.access;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Every changed cell in the audit log
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that writes a log row when a cell of the access table changes, whoever changes it. SECURITY
-- DEFINER because nobody may insert into audit_log directly; this trigger is a way in. The details hold the whole
-- cell, so the log reads "Yakuza: Geld van Bewerken naar Lezen" without a join.
create function private.log_module_access_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
	if new.access = old.access then
		return new;
	end if;

	insert into public.audit_log (actor_member_id, action, details)
	values (
		private.current_member_id(),
		'module_access_changed',
		jsonb_build_object(
			'rank', new.rank,
			'internal_role', new.internal_role,
			'module', new.module,
			'from', old.access,
			'to', new.access
		)
	);
	return new;
end;
$$;

create trigger log_module_access_change
after update on public.module_access
for each row execute function private.log_module_access_change();


-- ---------------------------------------------------------------------------------------------------
-- 5. Nobody takes their own Beheer away
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that refuses to take away a member's own role when that role is what gives them edit access to
-- Beheer: after the delete, their rank's cell and the cells of their other roles must still give edit.
--
-- It is SECURITY INVOKER on purpose: current_user is then the role of the request, 'authenticated' for the browser,
-- and the lookup below runs under the caller's RLS (whoever may delete a role has Beheer, so reads the access table
-- and every role). Functions of this database that remove roles for good reasons run as their owner
-- (delete_my_account removes every role of an account that is being deleted), and those pass.
create function private.keep_own_manage_access()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
	access_left public.access;
begin
	if current_user <> 'authenticated' or old.member_id <> private.current_member_id() then
		return old;
	end if;

	select coalesce(max(cell.access), 'none')
	into access_left
	from public.module_access as cell
	join public.members as member on member.id = old.member_id
	where cell.module = 'manage'
		and (
			cell.rank = member.rank
			or cell.internal_role in (
				select held.internal_role
				from public.member_internal_roles as held
				where held.member_id = member.id and held.internal_role <> old.internal_role
			)
		);

	if access_left <> 'edit' then
		raise exception 'member_internal_roles: you cannot take away your own access to Beheer'
			using errcode = 'check_violation';
	end if;
	return old;
end;
$$;

create trigger keep_own_manage_access
before delete on public.member_internal_roles
for each row execute function private.keep_own_manage_access();


-- ---------------------------------------------------------------------------------------------------
-- 6. A notification for a new role
-- ---------------------------------------------------------------------------------------------------

-- Trigger function that tells a member about a role they were given: "Je bent nu redacteur · Name gaf je de rol
-- Redacteur. Je ziet nu Inhoud." It names the modules where the role gives more than the member already had through
-- their rank and other roles. The notification leads to Start, where "Nieuw voor jou" lists those modules, and the
-- trigger send_push_for_notification pushes it. Only a role given by someone in Beheer (granted_by is set) is told; a
-- role set in the database itself is not news to anyone. SECURITY DEFINER because nobody may insert notifications
-- directly.
create function private.notify_internal_role_given()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	role_label text := case new.internal_role
		when 'editor' then 'Redacteur'
		when 'treasurer' then 'Penningmeester'
		else 'Web-developer'
	end;
	giver text := private.first_name(new.granted_by);
	new_modules text[];
	module_count integer;
	module_list text;
begin
	if new.granted_by is null then
		return new;
	end if;

	select array_agg(
		case gained.module
			when 'start' then 'Start'
			when 'events' then 'Evenementen'
			when 'members' then 'Leden'
			when 'money' then 'Geld'
			when 'content' then 'Inhoud'
			when 'messages' then 'Berichten'
			when 'manage' then 'Beheer'
			else 'Jij'
		end
		order by gained.module
	)
	into new_modules
	from public.module_access as gained
	join public.members as member on member.id = new.member_id
	where gained.internal_role = new.internal_role
		and gained.access > (
			select coalesce(max(had.access), 'none')
			from public.module_access as had
			where had.module = gained.module
				and (
					had.rank = member.rank
					or had.internal_role in (
						select held.internal_role
						from public.member_internal_roles as held
						where held.member_id = member.id and held.internal_role <> new.internal_role
					)
				)
		);

	module_count := coalesce(array_length(new_modules, 1), 0);

	-- "Inhoud", "Inhoud en Evenementen", "Geld, Inhoud en Evenementen".
	if module_count = 1 then
		module_list := new_modules[1];
	elsif module_count > 1 then
		module_list := array_to_string(new_modules[1:module_count - 1], ', ') || ' en ' || new_modules[module_count];
	end if;

	insert into public.notifications (member_id, kind, title, body, href)
	values (
		new.member_id,
		'internal_roles',
		'Je bent nu ' || lower(role_label),
		coalesce(giver, 'Beheer') || ' gaf je de rol ' || role_label || '.' || coalesce(' Je ziet nu ' || module_list || '.', ''),
		'/dashboard/'
	);
	return new;
end;
$$;

create trigger notify_internal_role_given
after insert on public.member_internal_roles
for each row execute function private.notify_internal_role_given();


-- ---------------------------------------------------------------------------------------------------
-- 7. What Beheer › Rollen calls
-- ---------------------------------------------------------------------------------------------------

-- RPC for Beheer › Rollen › Opslaan: changes one or more cells of the access table, all together or none. `changes`
-- is a list such as [{"id": 12, "access": "edit"}], one item per changed cell, by the cell's id.
--
-- An RPC and not an update policy, because a save needs a check RLS cannot express: after the change, the caller
-- must still have edit access to Beheer (nobody takes their own away, decision V30). The check runs after all the
-- updates, and raising undoes every one of them. The fixed cells are refused by the trigger
-- protect_fixed_access_cells, and every changed cell is logged by log_module_access_change. SECURITY DEFINER because
-- the browser has no update grant on module_access: this function is the only way to change it.
create function public.save_module_access(changes jsonb)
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
-- 8. Grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.log_module_access_change(),
	private.keep_own_manage_access(),
	private.notify_internal_role_given(),
	public.save_module_access(jsonb)
from public, anon, authenticated, service_role;

grant execute on function public.save_module_access(jsonb) to authenticated;
