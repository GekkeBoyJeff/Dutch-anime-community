-- The LogoRows block ("Logo’s") chose its look with `layout`: 'grid' or 'strip', names left from when its cons stood
-- in a grid of cells. It now says how many rows the logos slide in: `layout` 'strip' becomes `rows` 1, and 'grid' or no
-- layout becomes no `rows`, which is two rows. This rewrites every version of every page, history included; every other
-- value stays as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. One block
-- ---------------------------------------------------------------------------------------------------

-- Returns one stored block with `layout` turned into `rows` when it is a LogoRows block. Every other block comes back as
-- it is. Only this migration uses it; it is dropped below.
create function private.use_logo_rows_number_of_rows(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
begin
	if block ->> 'block' is distinct from 'LogoRows' or jsonb_typeof(props) is distinct from 'object' or not props ? 'layout' then
		return block;
	end if;

	if props ->> 'layout' = 'strip' then
		props := props || '{"rows": 1}'::jsonb;
	end if;

	return block || jsonb_build_object('props', props - 'layout');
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
	select jsonb_agg(private.use_logo_rows_number_of_rows(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "LogoRows" && exists(@.props.layout))');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.use_logo_rows_number_of_rows(jsonb);
