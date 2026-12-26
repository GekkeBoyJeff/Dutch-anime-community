-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.are_pictionary_hint_texts_short (
  hints jsonb
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select case
		when jsonb_typeof(hints) <> 'array' then true
		else not exists (
			select 1
			from jsonb_array_elements(hints) as hint (value)
			where char_length(btrim(hint.value ->> 'text')) > 60
				or (
					select count(*)
					from regexp_split_to_table(hint.value ->> 'text', '\s+') as word
					where word <> ''
				) > 6
		)
	end;
$function$;

COMMENT ON FUNCTION private.are_pictionary_hint_texts_short(jsonb) IS 'Whether every text of the hints is short enough to read at a glance, for the check on pictionary_anime.hints. That check runs while someone at the stand saves hints, so it runs as that member and authenticated may execute it.';

GRANT ALL ON FUNCTION private.are_pictionary_hint_texts_short(jsonb) TO authenticated;