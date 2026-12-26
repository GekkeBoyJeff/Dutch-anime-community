-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.are_post_figures_valid (
  figures jsonb
)
  RETURNS boolean
  LANGUAGE sql
  IMMUTABLE
  SET search_path TO ''
  AS $function$
	select case
		when jsonb_typeof(figures) <> 'array' then true
		else not exists (
			select 1
			from jsonb_array_elements(figures) as figure (value)
			where case
				when jsonb_typeof(figure.value) <> 'object' then true
				when figure.value - 'value' - 'label' <> '{}'::jsonb then true
				else jsonb_typeof(figure.value -> 'value') is distinct from 'string'
					or jsonb_typeof(figure.value -> 'label') is distinct from 'string'
			end
		)
	end;
$function$;

COMMENT ON FUNCTION private.are_post_figures_valid(jsonb) IS 'Whether the figures of a post have the shape the site and the post editor read, for the check on posts.figures. That check runs while an editor saves a post, so it runs as that member and authenticated may execute it.';

GRANT ALL ON FUNCTION private.are_post_figures_valid(jsonb) TO authenticated;