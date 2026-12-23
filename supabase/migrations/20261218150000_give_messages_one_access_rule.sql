-- Who opens "Berichten" is decided by one rule in the database, and the menu and the closings follow it.
--
-- Until now three things said it, each a little differently: the dashboard's map of modules (from the rank), the
-- Berichten cells of the access table (which nothing read any more since may_hold_mailbox() looks at the rank), and
-- private.can_answer_mail() for the closings, which asks that someone holds a mailbox. So a yakuza without a mailbox saw
-- "Afsluiting" in the menu, but the database refused them DAC's closing and their own, and the page never loaded.
--
-- 1. private.may_open_messages(): whether a member may open Berichten. The Oyabun, for the site's forms; whoever may
--    hold a mailbox (yakuza and higher), also before a web developer gives them one; and every web developer, who uses
--    every mailbox. member_access_level() gives it for the module 'messages' as Bewerken or nothing, so access_level()
--    and my_access(), and with it the menu, follow it.
-- 2. The Berichten cells of the access table go, and the access table takes no new one: "Beheer › Rollen" no longer
--    offers a choice that does nothing. The notification of a new internal role still names Berichten when the role
--    opens it ("Je ziet nu Inhoud en Berichten" for a web developer below yakuza).
-- 3. The closings: whoever may open Berichten reads DAC's closing and writes their own. Answering mail still takes a
--    mailbox (can_use_mailbox), and the contacts of the cons stay with who answers (can_answer_mail).


-- ---------------------------------------------------------------------------------------------------
-- 1. The rule
-- ---------------------------------------------------------------------------------------------------

-- `without_role` leaves one of the member's internal roles out, to tell whether that role is what opens Berichten for
-- them (notify_internal_role_given).
create function private.may_open_messages(target_member_id bigint, without_role public.internal_role default null)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
	select private.may_use_forms(target_member_id)
		or private.may_hold_mailbox(target_member_id)
		or exists (
			select 1
			from public.member_internal_roles as held
			where held.member_id = target_member_id
				and held.internal_role = 'web_developer'
				and held.internal_role is distinct from without_role
		);
$$;

-- The access a member has to one module: for Berichten, Bewerken when may_open_messages() lets them open it and nothing
-- otherwise; for every other module the highest of the cell for their rank and the cells for each of their internal
-- roles. 'none' for a member who does not exist.
create or replace function private.member_access_level(target_member_id bigint, target_module public.dashboard_module)
returns public.access
language sql
stable
security definer
set search_path = ''
as $$
	select case
		when target_module <> 'messages' then (
			select coalesce(max(cell.access), 'none')
			from public.module_access as cell
			join public.members as member on member.id = target_member_id
			where cell.module = target_module
				and (
					cell.rank = member.rank
					or cell.internal_role in (
						select held.internal_role
						from public.member_internal_roles as held
						where held.member_id = member.id
					)
				)
		)
		when private.may_open_messages(target_member_id) then 'edit'
		else 'none'
	end::public.access;
$$;

revoke all on function private.may_open_messages(bigint, public.internal_role) from public, anon, authenticated, service_role;


-- ---------------------------------------------------------------------------------------------------
-- 2. No Berichten cells
-- ---------------------------------------------------------------------------------------------------

delete from public.module_access where module = 'messages';

-- As in migration create_members_and_access, and a new cell of Berichten is refused: may_open_messages() is its access.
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

	if tg_op = 'INSERT' and new.module = 'messages' then
		raise exception 'module_access: Berichten has no cells; private.may_open_messages() decides who opens it'
			using errcode = 'check_violation';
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


-- As in migration create_cons, and Berichten counts among the modules a new role opens when may_open_messages() says
-- the role is what opens it.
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
			when 'messages' then 'Berichten'
			when 'manage' then 'Beheer'
			else 'Jij'
		end
		order by gained.module
	)
	into new_modules
	from (
		select cell.module
		from public.module_access as cell
		join public.members as member on member.id = new.member_id
		where cell.internal_role = new.internal_role
			and cell.access > (
				select coalesce(max(had.access), 'none')
				from public.module_access as had
				where had.module = cell.module
					and (
						had.rank = member.rank
						or had.internal_role in (
							select held.internal_role
							from public.member_internal_roles as held
							where held.member_id = member.id and held.internal_role <> new.internal_role
						)
					)
			)
		union all
		select 'messages'::public.dashboard_module
		where private.may_open_messages(new.member_id)
			and not private.may_open_messages(new.member_id, new.internal_role)
	) as gained;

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
-- 3. The closings
-- ---------------------------------------------------------------------------------------------------

drop policy "Who answers reads DAC's closing" on public.mail_closings;
drop policy "Who answers writes their own closing" on public.mail_closings;
drop policy "Who answers changes their own closing" on public.mail_closings;

create policy "Who opens Berichten reads DAC's closing"
on public.mail_closings for select
to authenticated
using (member_id is null and (select private.access_level('messages')) = 'edit');

create policy "Who opens Berichten writes their own closing"
on public.mail_closings for insert
to authenticated
with check (member_id = (select private.current_member_id()) and (select private.access_level('messages')) = 'edit');

create policy "Who opens Berichten changes their own closing"
on public.mail_closings for update
to authenticated
using (member_id = (select private.current_member_id()) and (select private.access_level('messages')) = 'edit')
with check (member_id = (select private.current_member_id()) and (select private.access_level('messages')) = 'edit');
