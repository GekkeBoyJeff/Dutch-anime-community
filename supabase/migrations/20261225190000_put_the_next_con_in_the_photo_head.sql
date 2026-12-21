-- On "Op de con" the next con stands as a white bar under the words, in the photo of the head; on a phone as a white
-- tile under the photo. Until now it was a Paginakop (PageHeader) of its own that held only the next con, under the
-- Hero. This moves it into the Hero right before it, in every version of every page, history included: that Hero gets
-- the next con as nextCon, and the Paginakop that held only it goes; a hidden one goes without moving its next con, so
-- nothing hidden comes into view. Every other Paginakop loses a next con it may still hold: it shows none any more.

-- Whether a stored block is a Paginakop that holds only a next con.
create function private.is_next_con_only(block jsonb)
returns boolean
language sql
immutable
set search_path to ''
as $$
	select block ->> 'block' = 'PageHeader'
		and coalesce(block -> 'props' -> 'heading' ->> 'title', '') = ''
		and coalesce(block -> 'props' -> 'nextCon' ->> 'title', '') <> '';
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select coalesce(jsonb_agg(
		case
			when neighbours.block ->> 'block' = 'Hero'
				and private.is_next_con_only(neighbours.next_block)
				and (neighbours.next_block ->> 'hidden') is distinct from 'true'
				then jsonb_set(neighbours.block, '{props,nextCon}', neighbours.next_block -> 'props' -> 'nextCon')
			when neighbours.block ->> 'block' = 'PageHeader'
				then jsonb_set(neighbours.block, '{props}', coalesce(neighbours.block -> 'props', '{}'::jsonb) - 'nextCon')
			else neighbours.block
		end
		order by neighbours.position
	), '[]'::jsonb)
	from (
		select
			listed.block,
			listed.position,
			lead(listed.block) over (order by listed.position) as next_block,
			lag(listed.block) over (order by listed.position) as previous_block
		from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
	) as neighbours
	where not (
		private.is_next_con_only(neighbours.block)
		and (neighbours.previous_block ->> 'block') is not distinct from 'Hero'
	)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "PageHeader")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.is_next_con_only(jsonb);
