-- The block of the cons ("Hier waren we.") shows the logos themselves, sliding past in rows, so it is named after that
-- form: CellGrid becomes LogoRows ("Logo’s"). What DAC does at a con is no longer shown per con, so `line` goes from
-- every item. The last cell "Organiseer je een con?" with its link to Voor cons en partners is gone; that link is now
-- the head's own link under the intro, so a head without a link gets it, and a page keeps showing it until an editor
-- takes it out. This rewrites every version of every page, history included; every other value stays as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. One block
-- ---------------------------------------------------------------------------------------------------

-- Returns one stored block as a LogoRows block when it is a CellGrid: the new name, no `line` on its items and the link
-- under the head's intro. Every other block comes back as it is. Only this migration uses it; it is dropped below.
create function private.use_logo_rows(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
begin
	if block ->> 'block' is distinct from 'CellGrid' then
		return block;
	end if;

	if jsonb_typeof(props -> 'items') = 'array' then
		props := props || jsonb_build_object('items', (
			select coalesce(jsonb_agg(
				case when jsonb_typeof(listed.item) = 'object' then listed.item - 'line' else listed.item end
				order by listed.position
			), '[]'::jsonb)
			from jsonb_array_elements(props -> 'items') with ordinality as listed (item, position)
		));
	end if;

	if jsonb_typeof(props -> 'heading') = 'object' and not (props -> 'heading') ? 'link' then
		props := props || jsonb_build_object('heading', (props -> 'heading') || jsonb_build_object(
			'link',
			jsonb_build_object('value', 'Voor cons en partners', 'url', '/partners')
		));
	end if;

	if jsonb_typeof(props) = 'object' then
		return block || jsonb_build_object('block', 'LogoRows', 'props', props);
	end if;

	return block || jsonb_build_object('block', 'LogoRows');
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Every version, history included
-- ---------------------------------------------------------------------------------------------------

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.use_logo_rows(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "CellGrid")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.use_logo_rows(jsonb);
