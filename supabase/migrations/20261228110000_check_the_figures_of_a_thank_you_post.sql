-- The figures of a thank-you post (posts.figures) get the shape the site and the post editor read: a list of objects
-- with only a value and a label, both text ('412' and 'kaarten gescand'). Until now the database checked only that
-- they are a list (posts_figures_check), so a figure of another shape was saved and met only by the code that draws it
-- (the post on the site, its preview and the editor), which reads each value and label as text. The one place that
-- writes figures is the post editor, when an event is chosen (loadThanks in src/modules/content/data/thanks.ts), and it
-- writes exactly this shape.
--
-- - private.are_post_figures_valid(): whether every figure has that shape. Figures that are not a list are left to
--   posts_figures_check, which stays, so a wrong kind of value gets that check's error;
-- - the check posts_figures_shape holds for every row. A project that holds a post with a figure of another shape stops
--   this migration, which then changes nothing there; such a post gets its figures anew in the post editor (choose its
--   event again) before the migration runs again.

-- A check constraint cannot hold a query, so this small function looks at the list; each case looks at a part only
-- once the one before has made sure it can.
create function private.are_post_figures_valid(figures jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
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
$$;

revoke all on function private.are_post_figures_valid(jsonb) from public, anon, authenticated, service_role;

grant execute on function private.are_post_figures_valid(jsonb) to authenticated;

comment on function private.are_post_figures_valid(jsonb) is
	'Whether the figures of a post have the shape the site and the post editor read, for the check on posts.figures. That check runs while an editor saves a post, so it runs as that member and authenticated may execute it.';

alter table public.posts
	add constraint posts_figures_shape check (private.are_post_figures_valid(figures));
