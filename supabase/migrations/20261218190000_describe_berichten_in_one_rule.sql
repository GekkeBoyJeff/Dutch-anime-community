-- Berichten is described by one rule, private.may_open_messages(), and by nothing else.
--
-- Migration give_messages_one_access_rule took the Berichten cells out of the access table, but described Berichten in
-- two more places: the guard of the access table refused a new Berichten cell with a copy of the whole guard, and the
-- notification of a new internal role named Berichten through a second form of the rule, while "Nieuw voor jou" on
-- Start and "Beheer › Interne rollen" read only the cells and did not. So a new web developer heard "Berichten" in the
-- bell and nowhere else. Now:
-- 1. A check on the access table refuses a Berichten cell, and its guard is again the one of create_members_and_access.
-- 2. The notification of a new internal role names the modules whose cells the role opens, as Start and Beheer do.
-- 3. private.may_open_messages() has one form, and no line for the forms of the site: every Oyabun may hold a mailbox.


-- ---------------------------------------------------------------------------------------------------
-- 1. The access table
-- ---------------------------------------------------------------------------------------------------

-- Berichten has no cells: private.may_open_messages() decides who opens it.
alter table public.module_access add constraint module_access_has_no_messages check (module <> 'messages');

-- As in migration create_members_and_access.
create or replace function private.protect_fixed_access_cells()
returns trigger
language plpgsql
set search_path = ''
as $$
declare
	fixed public.access;
begin
	if tg_op = 'DELETE' then
		if private.fixed_access(old.rank, old.internal_role, old.module) is not null then
			raise exception 'module_access: the % cell is fixed and cannot be removed', old.module
				using errcode = 'check_violation';
		end if;
		return old;
	end if;

	if tg_op = 'UPDATE' and (
		new.rank is distinct from old.rank
		or new.internal_role is distinct from old.internal_role
		or new.module <> old.module
	) then
		raise exception 'module_access: a cell cannot move; change its access instead'
			using errcode = 'check_violation';
	end if;

	fixed := private.fixed_access(new.rank, new.internal_role, new.module);
	if fixed is not null and new.access <> fixed then
		raise exception 'module_access: the % cell is fixed at %', new.module, fixed
			using errcode = 'check_violation';
	end if;
	return new;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The notification of a new internal role
-- ---------------------------------------------------------------------------------------------------

-- As in migration create_cons, without Berichten, which has no cells.
create or replace function private.notify_internal_role_given()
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
			when 'cons' then 'Cons'
			when 'members' then 'Leden'
			when 'money' then 'Geld'
			when 'content' then 'Inhoud'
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


-- ---------------------------------------------------------------------------------------------------
-- 3. The rule
-- ---------------------------------------------------------------------------------------------------

drop function private.may_open_messages(bigint, public.internal_role);

-- Whether a member may open Berichten: whoever may hold a mailbox (yakuza and higher, the Oyabun with the site's forms
-- among them), also before a web developer gives them one; and every web developer, who uses every mailbox.
-- member_access_level() gives it for the module 'messages'.
create function private.may_open_messages(target_member_id bigint)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select private.may_hold_mailbox(target_member_id)
		or exists (
			select 1
			from public.member_internal_roles as held
			where held.member_id = target_member_id
				and held.internal_role = 'web_developer'
		);
$$;

revoke all on function private.may_open_messages(bigint) from public, anon, authenticated, service_role;
