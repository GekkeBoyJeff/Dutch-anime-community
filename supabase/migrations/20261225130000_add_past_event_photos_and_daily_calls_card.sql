-- On /agenda, "Geweest" gets the anchor its buttons "Ook eerder geweest" jump to (geweest), and its cards become four
-- events with a photo of that day; the MHA concert takes the place of Heroes Dutch Comic Con. On /community, and in a
-- draft of Home, the first card becomes the daily calls in the voice channels. These words go live without an approval:
-- a changed page gets a new live version, so "Versies" can put the old one back; an open draft changes in place. A
-- block is found by its stored id, so a page without it is left as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. Helpers
-- ---------------------------------------------------------------------------------------------------

-- Returns the blocks of a version with the blocks below rewritten by their id. Only this migration uses it; it is
-- dropped below.
create function private.with_past_events_and_calls(blocks jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	block jsonb;
	result jsonb := '[]'::jsonb;
begin
	for block in select value from jsonb_array_elements(blocks) loop
		case block->>'id'
			-- /agenda: the anchor the buttons "Ook eerder geweest" link to (/agenda#geweest), and four events that took
			-- place, each with a photo of that day.
			when 'agenda-3' then
				block := jsonb_set(block, '{props,id}', to_jsonb('geweest'::text));
				block := jsonb_set(block, '{props,items}', $json$[
					{"url": "/events/efteling-meet-2026/", "line": "Zo 6 december · Kaatsheuvel", "title": "Efteling-meet", "media": {"alt": "Leden samen in de Efteling, op de dag van de meet", "src": "/media/efteling-meet.webp"}},
					{"url": "/events/isekaicon-2026/", "line": "Za 24 oktober · Rotterdam", "title": "IsekaiCon", "media": {"alt": "De zaal bij Guess the Anime op IsekaiCon", "src": "/media/isekaicon-guess-the-anime.webp"}},
					{"url": "/events/mha-concertmeet-2026/", "line": "Wo 23 september · Amsterdam", "title": "My Hero Academia-concert", "media": {"alt": "Leden samen voor het podium in AFAS Live", "src": "/media/mha-concertmeet.webp"}},
					{"url": "/events/zomerse-picknick-2026/", "line": "Zo 16 augustus · Rotterdam", "title": "Zomerse picknick", "media": {"alt": "Leden op de picknick in het Zuiderpark", "src": "/media/zomerse-picknick.webp"}}
				]$json$::jsonb);

			-- /community (and Home in a draft): the first card, the gamenights, becomes the calls that happen every day.
			when 'community-3', 'home-3' then
				block := jsonb_set(block, '{props,items,0}', $json${"url": "https://discord.gg/dutchanimecommunity", "line": "Elke dag in de voice-kanalen: samen gamen of iets kijken.", "title": "Samen bellen", "placeholder": "online"}$json$::jsonb);

			else
				null;
		end case;

		result := result || jsonb_build_array(block);
	end loop;

	return result;
end;
$$;

-- Puts these blocks live on the page, as approving a version does: its live version becomes history (replaced), and a
-- new live version takes its settings, menu bar and footer with the new blocks. Only this migration uses it; it is
-- dropped below.
create function private.put_blocks_live(target_page bigint, new_blocks jsonb)
returns void
language plpgsql
set search_path = ''
as $$
declare
	live public.page_versions;
	new_version bigint;
begin
	select version.* into live
	from public.pages as page
	join public.page_versions as version on version.id = page.live_version_id
	where page.id = target_page;

	update public.page_versions set status = 'replaced' where id = live.id;

	insert into public.page_versions (
		page_id,
		blocks,
		status,
		title,
		path,
		description,
		share_image_path,
		is_visible,
		navigation,
		footer,
		active_menu_url,
		decided_at
	)
	values (
		target_page,
		new_blocks,
		'live',
		live.title,
		live.path,
		live.description,
		live.share_image_path,
		live.is_visible,
		live.navigation,
		live.footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version where id = target_page;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The live pages and the open drafts
-- ---------------------------------------------------------------------------------------------------

select private.put_blocks_live(page.id, private.with_past_events_and_calls(version.blocks))
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.with_past_events_and_calls(version.blocks) <> version.blocks;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show the draft as changed today. Nobody edited it, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.with_past_events_and_calls(blocks)
where status in ('draft', 'waiting', 'returned') and private.with_past_events_and_calls(blocks) <> blocks;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.with_past_events_and_calls(jsonb);
drop function private.put_blocks_live(bigint, jsonb);
