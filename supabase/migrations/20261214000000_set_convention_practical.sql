-- "Praktisch aanpassen" on a convention saves the whole tab at once: the convention's address on top of it, and its
-- parts in the order they stand, each with its title, its lines and whether the staff reads it. That is a list of
-- inserts, changes and removals that must succeed together, so it is one function, set_convention_practical().
--
-- A part that was not changed is not written, so it keeps who changed it last and when (touch_practical_part stamps
-- every update), which the edition's Praktisch shows as "bijgewerkt door … op …". A part counts as changed when its
-- title, its lines, its "Staff ziet dit" or its place in the order differ; a part that moves up because one above it
-- was removed is therefore stamped too, by whoever removed that one.
--
-- The function runs as the caller (security invoker), so the policies and column grants of create_cons decide, as for
-- a plain update: only Cons with edit access changes Praktisch. The table's checks validate what is saved (a title of
-- 1 to 60 characters, at most 30 lines per part).


-- RPC: sets the address of the convention and its parts. `parts` is the whole list in screen order, each
-- { "id": 12, "title": "Parkeren en ov", "facts": [{ "label": "Auto", "value": "P1 Jaarbeurs" }], "is_for_staff": true };
-- a part without id is new. The convention's parts that are not in the list are removed; a listed id of a part of
-- another convention is left alone. A blank address is none. Refuses (insufficient_privilege) when the convention does
-- not exist or the caller may not change it, before anything is written.
create function public.set_convention_practical(target_convention bigint, convention_address text, parts jsonb)
returns void
language plpgsql
security invoker
set search_path = ''
as $$
begin
	update public.conventions
	set address = nullif(trim(convention_address), '')
	where id = target_convention;

	-- Under RLS an update the caller may not make changes no row, without an error of its own.
	if not found then
		raise exception 'set_convention_practical: no such convention, or no edit access to Cons'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.convention_practical_parts as stored
	where stored.convention_id = target_convention
		and not exists (
			select 1
			from jsonb_array_elements(parts) as listed (part)
			where (listed.part ->> 'id')::bigint = stored.id
		);

	update public.convention_practical_parts as stored
	set
		position = listed.position,
		title = listed.part ->> 'title',
		facts = listed.part -> 'facts',
		is_for_staff = (listed.part ->> 'is_for_staff')::boolean
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where stored.id = (listed.part ->> 'id')::bigint
		and stored.convention_id = target_convention
		and (stored.position, stored.title, stored.facts, stored.is_for_staff) is distinct from (
			listed.position::integer,
			listed.part ->> 'title',
			listed.part -> 'facts',
			(listed.part ->> 'is_for_staff')::boolean
		);

	insert into public.convention_practical_parts (convention_id, position, title, facts, is_for_staff)
	select
		target_convention,
		listed.position,
		listed.part ->> 'title',
		listed.part -> 'facts',
		(listed.part ->> 'is_for_staff')::boolean
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where listed.part ->> 'id' is null;
end;
$$;

revoke all on function public.set_convention_practical(bigint, text, jsonb) from public, anon, authenticated, service_role;

grant execute on function public.set_convention_practical(bigint, text, jsonb) to authenticated;
