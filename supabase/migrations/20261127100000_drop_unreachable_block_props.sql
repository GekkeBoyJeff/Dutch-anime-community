-- The stored pages held values that no field of the page editor reaches and that the site never shows, so nobody could
-- change or empty them. This takes them out of every version of every page, history included:
-- - The heading level (`level`, and `level` in a block's `heading`). The page now gives the first block on it level 1
--   and every other block level 2 (PageBlocks.tsx), so an editor who moves a block never has to choose.
-- - What a loader fills in when the site is built: the events of EventTimeline, EventHighlights and EventGrid, the posts
--   of PostGrid and PostOverview, the evenings of WeeklyEventTabs and the names of SupporterCloud. The loader always
--   writes over them, so the stored copies were old test data.
-- - `eager` of Hero, which no prop reads.
-- - The faces on the card of Over DAC in the menu bar (Navigation). The site now takes them from the team
--   (loadTeamFaces.ts).
-- Only keys go; every other value stays as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. What goes, for one block
-- ---------------------------------------------------------------------------------------------------

-- Returns the props of one block without the values above, by the name of the block. Only this migration uses it; it
-- is dropped below.
create function private.drop_unreachable_props(block_name text, props jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
	if jsonb_typeof(props) <> 'object' then
		return props;
	end if;

	props := props - 'level';

	if jsonb_typeof(props -> 'heading') = 'object' then
		props := jsonb_set(props, '{heading}', (props -> 'heading') - 'level');
	end if;

	case block_name
		when 'EventTimeline', 'EventGrid', 'PostGrid', 'PostOverview', 'WeeklyEventTabs' then
			props := props - 'items';
		when 'EventHighlights' then
			props := props - array['items', 'weekly', 'featured'];
		when 'SupporterCloud' then
			props := props - array['items', 'anonymousCount'];
		when 'Hero' then
			props := props - 'eager';
		when 'Navigation' then
			if jsonb_typeof(props #> '{featured,about}') = 'object' then
				props := jsonb_set(props, '{featured,about}', (props #> '{featured,about}') - 'faces');
			end if;
		else
			null;
	end case;

	return props;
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
	select jsonb_agg(
		listed.block || jsonb_build_object('props', private.drop_unreachable_props(listed.block ->> 'block', listed.block -> 'props'))
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_array_length(version.blocks) > 0;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.drop_unreachable_props(text, jsonb);
