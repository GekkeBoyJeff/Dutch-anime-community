-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.notify_internal_role_given()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION private.notify_internal_role_given() IS 'Trigger that tells a member about an internal role they were given and the modules it opens for them. Security definer because nobody may insert notifications directly.';