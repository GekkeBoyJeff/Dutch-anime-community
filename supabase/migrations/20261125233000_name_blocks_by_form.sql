-- Every content block is now named after its form, not after the one place it was used: AboutHeader is CollageHeader,
-- Questions is FaqList, HomeAgenda is EventHighlights, and so on. Blocks with the same form became one block:
--   MediaText     = AmeliaHeader, WhoAmeliaIs and ClosingCall (text beside a picture);
--   PhotoCardGrid = PastMeetups, TheStand and WhatWeDo (tall photo cards);
--   MediaGrid     = ForCons and WhereDonationGoes (photos with a title and text under each);
--   CardGrid      = WhatWeStandFor, Report and Commands (cards in a row);
--   NumberedList  = HouseRules.
-- This moves the stored pages over: in every version of every page, history included, each block gets its new name,
-- and a merged block gets its props in the shape of the new block. Where the old block looked different through a
-- default (its colour, the number of cards in a row, the heading level), that choice is written into the block, so no
-- page changes colour or layout through the move.


-- ---------------------------------------------------------------------------------------------------
-- 1. One block
-- ---------------------------------------------------------------------------------------------------

-- Returns `props` with the key `old_key` renamed to `new_key` in every item of its list `items`: the `scene` of each
-- activity of WhatWeDo is the `line` of a photo card. Without the list, `props` stays as it is. Only this migration
-- uses it; it is dropped below.
create function private.rename_item_key(props jsonb, old_key text, new_key text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select case
		when jsonb_typeof(props -> 'items') <> 'array' then props
		else props || jsonb_build_object('items', (
			select coalesce(jsonb_agg(
				case
					when jsonb_typeof(listed.item) = 'object' and listed.item ? old_key
						then (listed.item - old_key) || jsonb_build_object(new_key, listed.item -> old_key)
					else listed.item
				end
				order by listed.position
			), '[]'::jsonb)
			from jsonb_array_elements(props -> 'items') with ordinality as listed (item, position)
		))
	end;
$$;

-- Returns `props` with the separate label, title and intro of an old block moved into one `heading` object, the way
-- MediaText stores its head. A key that is not there is left out.
create function private.move_into_heading(props jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select (props - 'label' - 'title' - 'intro')
		|| jsonb_build_object('heading', jsonb_strip_nulls(jsonb_build_object(
			'label', props -> 'label',
			'title', props -> 'title',
			'intro', props -> 'intro'
		)));
$$;

-- Returns one stored block with its new name and, for a merged block, its props in the shape of the new block. A colour
-- (`colorset`) the old block fell back to is written in only when the block has none of its own: `'{…}' || props` keeps
-- the stored value, because the right side wins.
create function private.name_block_by_form(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := coalesce(block -> 'props', '{}'::jsonb);
	new_name text;
	story text;
begin
	if jsonb_typeof(props) <> 'object' then
		return block;
	end if;

	case block ->> 'block'
		-- Only a new name.
		when 'AboutHeader' then new_name := 'CollageHeader';
		when 'CardReady' then new_name := 'MemberCardFan';
		when 'JoinSteps' then new_name := 'PictureSteps';
		when 'Cons' then new_name := 'CellGrid';
		when 'OpenRoles' then new_name := 'StatusTable';
		when 'Questions' then new_name := 'FaqList';
		when 'PrivacyStatement' then new_name := 'TextWithContents';
		when 'History' then new_name := 'PhotoTimeline';
		when 'Stories' then new_name := 'QuoteWall';
		when 'WhereYouFindUs' then new_name := 'GroupedCards';
		when 'PressKit' then new_name := 'DownloadRows';
		when 'Support' then new_name := 'DonationPicker';
		when 'Agenda' then new_name := 'EventTimeline';
		when 'HomeAgenda' then new_name := 'EventHighlights';
		when 'MoreInAgenda' then new_name := 'EventGrid';
		when 'EveryWeek' then new_name := 'WeeklyEventTabs';
		when 'Event' then new_name := 'EventDetail';
		when 'News' then new_name := 'PostGrid';
		when 'NewsOverview' then new_name := 'PostOverview';
		when 'Team' then new_name := 'TeamGrid';
		when 'SupporterThanks' then new_name := 'SupporterCloud';

		-- MediaText, whose colour falls back to Paper ('light'). AmeliaHeader opened its page on White, with its one
		-- button and Amelia on a blue frame.
		when 'AmeliaHeader' then
			new_name := 'MediaText';
			props := '{"colorset": "white"}'::jsonb
				|| private.move_into_heading(props - 'action')
				|| case when props ? 'action' then jsonb_build_object('actions', jsonb_build_array(props -> 'action')) else '{}'::jsonb end
				|| '{"level": 1, "mediaTint": "blue"}'::jsonb;
		-- WhoAmeliaIs: her portrait on a lilac frame before the text; the opening sentence and the story become one text.
		when 'WhoAmeliaIs' then
			new_name := 'MediaText';
			story := concat(
				case when coalesce(props ->> 'lead', '') <> '' then '<p>' || (props ->> 'lead') || '</p>' end,
				case when coalesce(props ->> 'text', '') <> '' then '<p>' || (props ->> 'text') || '</p>' end
			);
			props := (props - 'lead' - 'text') || '{"mediaTint": "purple", "isReversed": true}'::jsonb;

			if story <> '' then
				props := props || jsonb_build_object('text', story);
			end if;
		-- ClosingCall: Amelia small beside the words, only on a desktop.
		when 'ClosingCall' then
			new_name := 'MediaText';
			props := private.move_into_heading(props) || '{"mediaSize": "small"}'::jsonb;

		-- PhotoCardGrid, whose colour falls back to White. TheStand was on Plum ('dark'); WhatWeDo had its words on top.
		when 'PastMeetups' then
			new_name := 'PhotoCardGrid';
		when 'TheStand' then
			new_name := 'PhotoCardGrid';
			props := '{"colorset": "dark"}'::jsonb || props;
		when 'WhatWeDo' then
			new_name := 'PhotoCardGrid';
			props := private.rename_item_key(props, 'scene', 'line') || '{"isTextOnTop": true}'::jsonb;

		-- MediaGrid, whose colour falls back to White. WhereDonationGoes was on Paper.
		when 'ForCons' then
			new_name := 'MediaGrid';
		when 'WhereDonationGoes' then
			new_name := 'MediaGrid';
			props := '{"colorset": "light"}'::jsonb || props;

		-- CardGrid, whose colour falls back to Paper and which shows three cards in a row. Commands was on White, with
		-- the command of each card as its code.
		when 'WhatWeStandFor' then
			new_name := 'CardGrid';
			props := props || '{"columns": 4}'::jsonb;
		when 'Report' then
			new_name := 'CardGrid';
			props := props || '{"isNumbered": true}'::jsonb;
		when 'Commands' then
			new_name := 'CardGrid';
			props := '{"colorset": "white"}'::jsonb || private.rename_item_key(props, 'command', 'code') || '{"columns": 2}'::jsonb;

		-- NumberedList: HouseRules opened its page, so its title is the page's <h1>.
		when 'HouseRules' then
			new_name := 'NumberedList';
			props := props || '{"level": 1}'::jsonb;

		else
			return block;
	end case;

	return block || jsonb_build_object('block', new_name, 'props', props);
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Every version, history included
-- ---------------------------------------------------------------------------------------------------

-- The check on a changed version would record this move as an edit (its edited_at would become now), and the dashboard
-- would then show every page as changed today. Nobody edited anything, so the check is off during the move.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.name_block_by_form(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_array_length(version.blocks) > 0;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.name_block_by_form(jsonb);
drop function private.move_into_heading(jsonb);
drop function private.rename_item_key(jsonb, text, text);
