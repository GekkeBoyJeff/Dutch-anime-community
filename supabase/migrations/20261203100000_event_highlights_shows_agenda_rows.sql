-- The EventHighlights block ("Uitgelichte evenementen") now shows the next three events as the rows of the agenda,
-- without filters, without the next meetup large, without event cards and without the evenings of every week. This
-- takes the props that no longer exist out of the stored blocks (filters and weeklyTitle; what the loader fills in is
-- never stored), and moves the link under everything ("Hele agenda", action) to the link under the intro
-- (heading.link), where every section head keeps its link, with only its words and its address. It rewrites every
-- version of every page, history included; the words stay as they are. It adds one thing everywhere: ideasUrl, the
-- Discord channel the button "Zelf iets voorstellen" opens when nothing is planned, set to the invite of the DAC server.

-- Returns one stored block in its new shape when it is an EventHighlights; every other block comes back as it is. Only
-- this migration uses it; it is dropped below.
create function private.trim_event_highlights(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
	heading jsonb := coalesce(block -> 'props' -> 'heading', '{}'::jsonb);
begin
	if block ->> 'block' is distinct from 'EventHighlights' then
		return block;
	end if;

	if props -> 'action' ? 'url' and not heading ? 'link' then
		heading := heading || jsonb_build_object(
			'link',
			jsonb_build_object('value', props -> 'action' -> 'value', 'url', props -> 'action' -> 'url')
		);
		props := props || jsonb_build_object('heading', heading);
	end if;

	props := props - 'action' - 'filters' - 'weeklyTitle';

	if not props ? 'ideasUrl' then
		props := props || jsonb_build_object('ideasUrl', 'https://discord.gg/dutchanimecommunity');
	end if;

	return block || jsonb_build_object('props', props);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.trim_event_highlights(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "EventHighlights")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.trim_event_highlights(jsonb);
