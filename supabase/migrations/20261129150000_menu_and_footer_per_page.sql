-- The menu bar and the footer move from their own record into the pages. Home holds the menu bar and the footer that
-- every page follows; any other page may hold its own (a copy that is changed for that page alone), or none, and then it
-- follows Home. Each page also says which item of the menu is current on it (active_menu_url). They are edited in the
-- page's own editor, drafted and approved with the page, so the record "Navigatie en footer" (the kind site) goes.


-- ---------------------------------------------------------------------------------------------------
-- 1. The columns
-- ---------------------------------------------------------------------------------------------------

-- The menu bar and the footer of a version, as the props of Navigation and Footer; null: the page follows Home. The
-- current item of the menu: the address of the item the editor chose; null: none chosen.
alter table public.page_versions
	add column navigation jsonb check (navigation is null or jsonb_typeof(navigation) = 'object'),
	add column footer jsonb check (footer is null or jsonb_typeof(footer) = 'object'),
	add column active_menu_url text check (active_menu_url is null or (active_menu_url ~ '^/' and char_length(active_menu_url) <= 300));

-- The current item as it is live. Set only by approve_page_version() (no column grant), like the other settings. The
-- menu bar and footer themselves stay in the live version, like the blocks.
alter table public.pages
	add column active_menu_url text check (active_menu_url is null or (active_menu_url ~ '^/' and char_length(active_menu_url) <= 300));


-- ---------------------------------------------------------------------------------------------------
-- 2. The menu bar and footer as they are live, into every version of Home
-- ---------------------------------------------------------------------------------------------------

-- Every version, history included, so a version of Home that is put back has them too. A database without Home (a fresh
-- one) has nothing to move. The open draft of the record only changed the icon of Discord and is not kept.
update public.page_versions as version
set navigation = parts.navigation,
	footer = parts.footer
from (
	select
		(select listed.block -> 'props' from jsonb_array_elements(site_version.blocks) as listed (block) where listed.block ->> 'block' = 'Navigation') as navigation,
		(select listed.block -> 'props' from jsonb_array_elements(site_version.blocks) as listed (block) where listed.block ->> 'block' = 'Footer') as footer
	from public.pages as site
	join public.page_versions as site_version on site_version.id = site.live_version_id
	where site.kind = 'site'
) as parts
where version.page_id = (select id from public.pages where path = '/');

-- An item counted as current on other addresses too ("Ook actief op": Over DAC on /team). Now a page chooses its
-- current item itself, so the page at such an address chooses that item, in its live setting and in every version of
-- it (approving a version puts its choice live). An address without a page of its own (/events) cannot choose: it
-- follows the page above it.
update public.pages as page
set active_menu_url = item.value ->> 'url'
from public.pages as home
join public.page_versions as home_version on home_version.id = home.live_version_id
cross join jsonb_array_elements(coalesce(home_version.navigation -> 'items', '[]'::jsonb)) as item (value)
cross join jsonb_array_elements_text(coalesce(item.value -> 'activePaths', '[]'::jsonb)) as active (path)
where home.path = '/' and page.path = active.path and page.active_menu_url is null;

update public.page_versions as version
set active_menu_url = page.active_menu_url
from public.pages as page
where version.page_id = page.id and page.active_menu_url is not null;

-- The list itself goes: no field of the editor reaches it any more, so nobody could change or empty it.
update public.page_versions as version
set navigation = jsonb_set(
	version.navigation,
	'{items}',
	(
		select coalesce(jsonb_agg(listed.item - 'activePaths' order by listed.position), '[]'::jsonb)
		from jsonb_array_elements(version.navigation -> 'items') with ordinality as listed (item, position)
	)
)
where jsonb_typeof(version.navigation -> 'items') = 'array';


-- ---------------------------------------------------------------------------------------------------
-- 3. The record of its own kind goes
-- ---------------------------------------------------------------------------------------------------

-- Removing a page asks for a new build (deploy_after_page_delete). Nothing on the site changes here, so it is off
-- meanwhile.
alter table public.pages disable trigger deploy_after_page_delete;
delete from public.pages where kind = 'site';
alter table public.pages enable trigger deploy_after_page_delete;

drop policy "The web developer removes pages, not Home or the site parts" on public.pages;

create policy "The web developer removes pages, except Home"
on public.pages for delete
to authenticated
using ((select private.is_web_developer()) and path <> '/');

drop index public.pages_one_site_idx;

alter table public.pages drop column kind;


-- ---------------------------------------------------------------------------------------------------
-- 4. The check of a new or changed version
-- ---------------------------------------------------------------------------------------------------

drop trigger check_page_version_change on public.page_versions;

-- The same trigger function as in nested_addresses_and_menu_in_navigation, with the menu bar and the footer: Home always
-- holds both, because every page without its own follows them, and they get the same checks as the blocks.
create or replace function private.check_page_version_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	page public.pages;
begin
	select * into page from public.pages where id = new.page_id;

	if tg_op = 'INSERT' then
		new.title := coalesce(new.title, left(page.title, 40));
		new.path := coalesce(new.path, page.path);
		new.description := coalesce(new.description, page.description);
		new.share_image_path := coalesce(new.share_image_path, page.share_image_path);
		new.is_visible := coalesce(new.is_visible, page.is_visible);
	end if;

	if (page.path = '/') <> (new.path = '/') or (new.path = '/' and not new.is_visible) then
		raise exception 'Home stays at / and on the site, and only Home is there'
			using errcode = 'check_violation';
	end if;

	if new.path = '/' and (new.navigation is null or new.footer is null) then
		raise exception 'Home holds the menu bar and the footer that every other page follows'
			using errcode = 'check_violation';
	end if;

	if exists (select 1 from jsonb_array_elements(new.blocks) as listed (block) where not private.is_block_shape(block))
		or (select count(distinct block ->> 'id') from jsonb_array_elements(new.blocks) as listed (block)) <> jsonb_array_length(new.blocks) then
		raise exception 'Every block has its own id, the name of a block and its props'
			using errcode = 'check_violation';
	end if;

	-- React writes the text under this key into the page as HTML, and a block hands its stored props to the page's
	-- elements. A script stored there would run in the preview with the web developer's session, before approval. In
	-- the text of the blocks a key is always in quotes; inside a string value the quotes are escaped, so a sentence
	-- that mentions the word passes. The menu bar and the footer are props too.
	if position('"dangerouslySetInnerHTML"' in new.blocks::text) > 0
		or position('"dangerouslySetInnerHTML"' in coalesce(new.navigation::text, '')) > 0
		or position('"dangerouslySetInnerHTML"' in coalesce(new.footer::text, '')) > 0 then
		raise exception 'A block holds no raw HTML'
			using errcode = 'check_violation';
	end if;

	if private.has_unsafe_link(new.blocks)
		or private.has_unsafe_link(coalesce(new.navigation, '{}'::jsonb))
		or private.has_unsafe_link(coalesce(new.footer, '{}'::jsonb)) then
		raise exception 'A link in a block must start with https://, http://, /, # or mailto:'
			using errcode = 'check_violation';
	end if;

	new.edited_by := coalesce(private.current_member_id(), new.edited_by);
	new.edited_at := now();

	return new;
end;
$$;

create trigger check_page_version_change
before insert or update of blocks, title, path, description, share_image_path, is_visible, navigation, footer, active_menu_url
on public.page_versions
for each row execute function private.check_page_version_change();


-- ---------------------------------------------------------------------------------------------------
-- 5. Approval puts the current item live
-- ---------------------------------------------------------------------------------------------------

-- The same function as in nested_addresses_and_menu_in_navigation, with the current item of the menu among the settings
-- that go live. The menu bar and the footer go live with the version itself.
create or replace function public.approve_page_version(target_version bigint, seen_at timestamptz default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	version public.page_versions;
	page public.pages;
begin
	if not private.is_web_developer() then
		raise exception 'approve_page_version: only the web developer approves a page' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null
		or not (version.status = 'waiting' or (version.status in ('draft', 'returned') and version.edited_by = private.current_member_id())) then
		raise exception 'approve_page_version: nothing waits for approval' using errcode = 'check_violation';
	end if;

	if seen_at is not null and version.edited_at > seen_at then
		raise exception 'approve_page_version: the version changed after you looked at it' using errcode = 'PT409';
	end if;

	select * into page from public.pages where id = version.page_id for update;

	update public.page_versions
	set status = 'replaced'
	where page_id = version.page_id and status = 'live';

	update public.page_versions
	set status = 'live', return_message = null, decided_by = private.current_member_id(), decided_at = now()
	where id = target_version;

	update public.pages
	set live_version_id = target_version,
		title = version.title,
		path = version.path,
		description = version.description,
		share_image_path = version.share_image_path,
		is_visible = version.is_visible,
		active_menu_url = version.active_menu_url,
		old_paths = case
			when version.path <> page.path then array_append(array_remove(page.old_paths, version.path), page.path)
			else page.old_paths
		end
	where id = page.id;

	if version.sent_by is not null and version.sent_by <> private.current_member_id() then
		insert into public.notifications (member_id, kind, title, body, href)
		values (version.sent_by, 'content', version.title || ' staat live',
			private.first_name(private.current_member_id()) || ' keurde je wijziging goed.',
			private.page_editor_url(version.page_id));
	end if;

	perform private.request_deploy();
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 6. Grants
-- ---------------------------------------------------------------------------------------------------

-- Inhoud writes them in a version; the build reads them from the live version and the live page.
grant insert (navigation, footer, active_menu_url), update (navigation, footer, active_menu_url) on public.page_versions to authenticated;
grant select (navigation, footer) on public.page_versions to anon;
grant select (active_menu_url) on public.pages to anon;
