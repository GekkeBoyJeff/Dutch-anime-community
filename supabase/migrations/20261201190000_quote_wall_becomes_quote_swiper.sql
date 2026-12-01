-- QuoteWall was a wall of quote cards, photos and an invite, each part placed in a column per screen. It is QuoteSwiper
-- now: the quotes in large cards that you swipe through one at a time, and the invite as a note under them. This moves
-- the stored pages over, in every version of every page, history included:
-- - the block is called QuoteSwiper;
-- - the photos go: the block shows what members say, and no member's face;
-- - every quote keeps its words and its member, and loses its kind (`variant`) and its column per screen (`place`);
-- - the invite leaves the list and becomes the block's `note`: its title, its text and its link.
-- The head and the colour stay as they are.


-- One QuoteWall's props as QuoteSwiper's. Props that are not an object are left as they are.
create function private.move_quote_wall_props(props jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	items jsonb;
	quotes jsonb;
	invite jsonb;
begin
	if props is null or jsonb_typeof(props) <> 'object' then
		return props;
	end if;

	items := case when jsonb_typeof(props -> 'items') = 'array' then props -> 'items' else '[]'::jsonb end;

	-- The quotes, in their order: the parts without a kind, or of kind 'quote' or 'large'.
	select coalesce(
		jsonb_agg(
			jsonb_strip_nulls(jsonb_build_object(
				'quote', listed.item -> 'quote',
				'member', listed.item -> 'member'
			))
			order by listed.position
		),
		'[]'::jsonb
	)
	into quotes
	from jsonb_array_elements(items) with ordinality as listed (item, position)
	where coalesce(listed.item ->> 'variant', 'quote') in ('quote', 'large');

	-- The first invite. A wall had one at most.
	select jsonb_strip_nulls(jsonb_build_object(
		'title', listed.item -> 'title',
		'text', listed.item -> 'text',
		'action', listed.item -> 'action'
	))
	into invite
	from jsonb_array_elements(items) with ordinality as listed (item, position)
	where listed.item ->> 'variant' = 'invite'
	order by listed.position
	limit 1;

	props := (props - 'items') || jsonb_build_object('items', quotes);

	if invite is not null then
		props := props || jsonb_build_object('note', invite);
	end if;

	return props;
end;
$$;


-- The check on a changed version would record this move as an edit (its edited_at would become now), and the dashboard
-- would then show every page as changed today. Nobody edited anything, so the check is off during the move.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(
		case
			when listed.block ->> 'block' = 'QuoteWall' then
				listed.block
				|| jsonb_build_object(
					'block', 'QuoteSwiper',
					'props', coalesce(private.move_quote_wall_props(listed.block -> 'props'), '{}'::jsonb)
				)
			else listed.block
		end
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "QuoteWall")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.move_quote_wall_props(jsonb);
