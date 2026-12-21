-- The page "Op de con" (/op-de-con) goes, with its versions. The menu bar becomes Home · Nieuws · Agenda · Community ·
-- Amelia · Over DAC: Home comes first, Nieuws before Agenda, and Op de con leaves it; the footer loses its link under
-- "Meedoen"; a card or button that led to the page ("Nooit alleen naar een con.", "Over de stand") leads to the agenda,
-- where the cons stand. These words go straight onto the site because the owner asked for it, on Home and on Community:
-- a page whose live version changes gets a new live version, and the version that was live becomes history, so
-- "Versies" shows the change and can put the old words back. An open draft gets the same change in place, so approving
-- it later does not bring the old ones back; nobody edited it, so the check that records an edit is off meanwhile.

-- Removing a page asks for a new build of the site. Nothing has to ask here: the site is built right after the
-- migrations reach its database (deploy-directadmin.yml).
alter table public.pages disable trigger deploy_after_page_delete;

delete from public.pages where path = '/op-de-con';

alter table public.pages enable trigger deploy_after_page_delete;

-- Blocks with every link to the page pointed at the agenda. Only this migration uses it; it is dropped below.
create function private.with_agenda_links(blocks jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select replace(blocks::text, '"/op-de-con"', '"/agenda"')::jsonb;
$$;

-- The menu bar with Home first, then Nieuws, Agenda, Community, Amelia and Over DAC, each with its own menu as it was,
-- and without Op de con. An item with another address, or none yet, keeps its place after them. Only this migration
-- uses it; it is dropped below.
create function private.with_new_menu(navigation jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select case when navigation is null or jsonb_typeof(navigation -> 'items') <> 'array' then navigation else jsonb_set(navigation, '{items}', (
		'[{"url": "/", "value": "Home"}]'::jsonb || coalesce((
			select jsonb_agg(item order by array_position(array['/nieuws', '/agenda', '/community', '/amelia', '/over-dac'], item ->> 'url'), position)
			from jsonb_array_elements(navigation -> 'items') with ordinality as listed (item, position)
			where coalesce(item ->> 'url', '') not in ('/', '/op-de-con')
		), '[]'::jsonb)
	)) end;
$$;

-- The footer without its link to Op de con; a footer without one stays as it is. Only this migration uses it; it is
-- dropped below.
create function private.without_op_de_con_link(footer jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select case when footer is null or not jsonb_path_exists(footer, '$.navColumns[*].links[*] ? (@.url == "/op-de-con")') then footer else jsonb_set(footer, '{navColumns}', (
		select jsonb_agg(
			jsonb_set(column_group, '{links}', (
				select coalesce(jsonb_agg(link order by link_position), '[]'::jsonb)
				from jsonb_array_elements(column_group -> 'links') with ordinality as links (link, link_position)
				where (link ->> 'url') is distinct from '/op-de-con'
			))
			order by column_position
		)
		from jsonb_array_elements(footer -> 'navColumns') with ordinality as columns (column_group, column_position)
	)) end;
$$;

-- Puts new blocks, a new menu bar and a new footer live on a page, as approving a version does: its live version becomes
-- history (replaced), and a new live version takes its other settings. Only this migration uses it; it is dropped below.
create function private.put_page_live(target_page bigint, new_blocks jsonb, new_navigation jsonb, new_footer jsonb)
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
		new_navigation,
		new_footer,
		live.active_menu_url,
		now()
	)
	returning id into new_version;

	update public.pages set live_version_id = new_version where id = target_page;
end;
$$;

select private.put_page_live(
	page.id,
	private.with_agenda_links(version.blocks),
	private.with_new_menu(version.navigation),
	private.without_op_de_con_link(version.footer)
)
from public.pages as page
join public.page_versions as version on version.id = page.live_version_id
where private.with_agenda_links(version.blocks) <> version.blocks
	or private.with_new_menu(version.navigation) is distinct from version.navigation
	or private.without_op_de_con_link(version.footer) is distinct from version.footer;

alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.with_agenda_links(blocks),
	navigation = private.with_new_menu(navigation),
	footer = private.without_op_de_con_link(footer)
where status in ('draft', 'waiting', 'returned')
	and (
		private.with_agenda_links(blocks) <> blocks
		or private.with_new_menu(navigation) is distinct from navigation
		or private.without_op_de_con_link(footer) is distinct from footer
	);

alter table public.page_versions enable trigger check_page_version_change;

drop function private.put_page_live(bigint, jsonb, jsonb, jsonb);
drop function private.without_op_de_con_link(jsonb);
drop function private.with_new_menu(jsonb);
drop function private.with_agenda_links(jsonb);
