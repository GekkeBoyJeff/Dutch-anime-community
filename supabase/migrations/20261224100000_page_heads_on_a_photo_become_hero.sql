-- A page head with a photo is now one block, Hero ("Kop op een foto"): the photo fills the head and the words stand on it.
-- With key figures (Home) the words stand in the bottom left; without them the title is larger with the intro beside it.
-- This moves the stored pages over, in every version of every page, history included:
-- - Hero: the pill with the logo goes. Its name and the words after it become the word above the title, joined with
--   " · " ("Dutch Anime Community · de grootste van Nederland"); the logo is no longer shown. A button loses its shorter
--   text for a phone ("Agenda"): every screen shows the button's own text ("Bekijk de agenda").
-- - A Paginakop (PageHeader) with a photo becomes a Hero: its word, title and intro stay, its one button becomes the
--   first of the Hero's buttons (yellow, as it was, when it had no look of its own), and its photo and colour go along.
-- - A Paginakop with a photo and the next con (Op de con) becomes that Hero followed by a Paginakop that holds only the
--   next con, as a strip under the photo. That new block gets the id of the old one with "-next-con" after it, the same
--   in every version.
-- A Paginakop without a photo keeps its words; a photo field it kept (an alt text without a picture) goes, as the
-- Paginakop has no photo any more. No words change.


-- One stored block in its new shape, as a list of one or two blocks: a Hero without its pill, a Paginakop with a photo as
-- a Hero (and the next con after it), or any other block as it is.
create function private.move_page_head_to_hero(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := coalesce(block -> 'props', '{}'::jsonb);
	heading jsonb := coalesce(block -> 'props' -> 'heading', '{}'::jsonb);
	label text;
	hero jsonb;
	strip jsonb;
begin
	if block ->> 'block' = 'Hero' then
		label := concat_ws(' · ', nullif(props ->> 'name', ''), nullif(props ->> 'tagline', ''));
		props := props - 'name' - 'tagline' - 'logoUrl';

		if jsonb_typeof(props -> 'actions') = 'array' then
			props := props || jsonb_build_object('actions', (
				select coalesce(jsonb_agg(listed.action - 'phoneValue' order by listed.position), '[]'::jsonb)
				from jsonb_array_elements(props -> 'actions') with ordinality as listed (action, position)
			));
		end if;

		if label <> '' then
			props := props || jsonb_build_object('label', label);
		end if;

		return jsonb_build_array(block || jsonb_build_object('props', props));
	end if;

	if block ->> 'block' is distinct from 'PageHeader' then
		return jsonb_build_array(block);
	end if;

	if coalesce(props -> 'media' ->> 'src', '') = '' then
		return jsonb_build_array(block || jsonb_build_object('props', props - 'media'));
	end if;

	hero := jsonb_strip_nulls(jsonb_build_object(
		'label', heading -> 'label',
		'title', heading -> 'title',
		'intro', heading -> 'intro',
		'actions', case
			when jsonb_typeof(heading -> 'action') = 'object'
				then jsonb_build_array(jsonb_build_object('variant', 'primary') || (heading -> 'action'))
		end,
		'media', props -> 'media',
		'colorset', props -> 'colorset'
	));

	if coalesce(props -> 'nextCon' ->> 'title', '') = '' then
		return jsonb_build_array(block || jsonb_build_object('block', 'Hero', 'props', hero));
	end if;

	strip := block || jsonb_build_object(
		'id', (block ->> 'id') || '-next-con',
		'props', jsonb_build_object('nextCon', props -> 'nextCon')
	);

	return jsonb_build_array(block || jsonb_build_object('block', 'Hero', 'props', hero), strip);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(moved.block order by listed.position, moved.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
	cross join lateral jsonb_array_elements(private.move_page_head_to_hero(listed.block)) with ordinality as moved (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "Hero" || @.block == "PageHeader")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.move_page_head_to_hero(jsonb);
