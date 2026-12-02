-- The SupporterCloud block ("Wolk van supporters") no longer scatters the names of supporters around one big word: it
-- shows them in lines under it, the highest tier first. It is named after that form: SupporterCloud becomes
-- SupporterNames ("Namen van supporters"). Only the block's name changes; its props stay as they are. This rewrites
-- every version of every page, history included.


-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(
		case
			when listed.block ->> 'block' = 'SupporterCloud' then listed.block || jsonb_build_object('block', 'SupporterNames')
			else listed.block
		end
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "SupporterCloud")');

alter table public.page_versions enable trigger check_page_version_change;
