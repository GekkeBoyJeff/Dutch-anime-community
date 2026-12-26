-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.set_convention_practical (
  target_convention  bigint,
  convention_address text,
  parts              jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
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
		icon = coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
		facts = listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where stored.id = (listed.part ->> 'id')::bigint
		and stored.convention_id = target_convention
		and (stored.position, stored.title, stored.icon, stored.facts) is distinct from (
			listed.position::integer,
			listed.part ->> 'title',
			coalesce((listed.part ->> 'icon')::public.practical_part_icon, stored.icon),
			listed.part -> 'facts'
		);

	insert into public.convention_practical_parts (convention_id, position, title, icon, facts)
	select
		target_convention,
		listed.position,
		listed.part ->> 'title',
		coalesce((listed.part ->> 'icon')::public.practical_part_icon, 'info'),
		listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position)
	where listed.part ->> 'id' is null;
end;
$function$;

COMMENT ON FUNCTION public.set_convention_practical(bigint,text,jsonb) IS 'Saves the address of a convention and the parts of its Informatie at once. Security invoker, so the policies and column grants decide as for a plain update: only Cons with edit access, and it refuses (insufficient_privilege) before anything is written when the convention does not exist or the caller may not change it.';

GRANT ALL ON FUNCTION public.set_convention_practical(bigint, text, jsonb) TO authenticated;