-- The TeamGrid block ("Teamkaarten") shows everyone as the same card. Its choice between large cards per group (Het
-- team) and small cards in a row (Over DAC) becomes whether a row of pills for the groups stands above the cards:
-- `cardSize` 'large' becomes `hasGroups` true, and 'small' becomes false. This rewrites every version of every page,
-- history included; every other value stays as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. The new prop, for one block
-- ---------------------------------------------------------------------------------------------------

-- Returns the props of one block with `cardSize` turned into `hasGroups`, by the name of the block. Only this
-- migration uses it; it is dropped below.
create function private.use_team_grid_has_groups(block_name text, props jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
	if block_name is distinct from 'TeamGrid' or jsonb_typeof(props) <> 'object' or not props ? 'cardSize' then
		return props;
	end if;

	return (props - 'cardSize') || jsonb_build_object('hasGroups', props ->> 'cardSize' is distinct from 'small');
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
		listed.block || jsonb_build_object('props', private.use_team_grid_has_groups(listed.block ->> 'block', listed.block -> 'props'))
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_array_length(version.blocks) > 0;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.use_team_grid_has_groups(text, jsonb);
