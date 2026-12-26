-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION public.set_edition_practical (
  target_event bigint,
  parts        jsonb
)
  RETURNS void
  LANGUAGE plpgsql
  SET search_path TO ''
  AS $function$
begin
	-- Under RLS a delete the caller may not make removes nothing without an error, and an empty list inserts nothing,
	-- so without this a save by someone without access would seem to succeed.
	if not ((select private.access_level('events')) = 'edit' or (select private.access_level('cons')) = 'edit') then
		raise exception 'set_edition_practical: needs edit access to Evenementen or Cons'
			using errcode = 'insufficient_privilege';
	end if;

	delete from public.edition_practical_parts where event_id = target_event;

	insert into public.edition_practical_parts (event_id, convention_part_id, is_hidden, position, title, icon, facts)
	select
		target_event,
		(listed.part ->> 'convention_part_id')::bigint,
		coalesce((listed.part ->> 'is_hidden')::boolean, false),
		listed.position,
		listed.part ->> 'title',
		(listed.part ->> 'icon')::public.practical_part_icon,
		listed.part -> 'facts'
	from jsonb_array_elements(parts) with ordinality as listed (part, position);
end;
$function$;

COMMENT ON FUNCTION public.set_edition_practical(bigint,jsonb) IS 'Saves what the Informatie of an edition changes from its convention, all at once. Security invoker, so the policies on edition_practical_parts decide who may, and refuse a part of another convention.';

GRANT ALL ON FUNCTION public.set_edition_practical(bigint, jsonb) TO authenticated;