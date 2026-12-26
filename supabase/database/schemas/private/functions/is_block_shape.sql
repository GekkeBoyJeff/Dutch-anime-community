-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.is_block_shape (
  block jsonb
)
  RETURNS boolean
  LANGUAGE plpgsql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
begin
	if jsonb_typeof(block) <> 'object' then
		return false;
	end if;

	return jsonb_typeof(block -> 'id') = 'string'
		and jsonb_typeof(block -> 'block') = 'string'
		and jsonb_typeof(block -> 'props') = 'object'
		and coalesce(jsonb_typeof(block -> 'hidden'), 'boolean') = 'boolean'
		and not exists (select 1 from jsonb_object_keys(block) as key where key not in ('id', 'block', 'props', 'hidden'))
		and coalesce(block -> 'props' -> 'colorset' in ('"white"', '"light"', '"secondary"', '"primary"', '"yellow"', '"dark"'), true);
end;
$function$;