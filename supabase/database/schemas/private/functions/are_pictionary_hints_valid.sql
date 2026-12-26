-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.are_pictionary_hints_valid (
  hints jsonb
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select case
		when jsonb_typeof(hints) <> 'array' then false
		when jsonb_array_length(hints) not between 1 and 3 then false
		else not exists (
			select 1
			from jsonb_array_elements(hints) as hint (value)
			where case
				when jsonb_typeof(hint.value) <> 'object' then true
				when hint.value - 'kind' - 'text' <> '{}'::jsonb then true
				when jsonb_typeof(hint.value -> 'kind') is distinct from 'string' then true
				when jsonb_typeof(hint.value -> 'text') is distinct from 'string' then true
				else hint.value ->> 'kind' not in ('character', 'object', 'place', 'moment', 'creature', 'power')
					or hint.value ->> 'text' !~ '\S'
			end
		)
	end;
$function$;

COMMENT ON FUNCTION private.are_pictionary_hints_valid(jsonb) IS 'Whether hints have the shape the game reads, for the check on pictionary_anime.hints. That check runs while someone at the stand saves hints, so it runs as that member and authenticated may execute it.';

GRANT ALL ON FUNCTION private.are_pictionary_hints_valid(jsonb) TO authenticated;