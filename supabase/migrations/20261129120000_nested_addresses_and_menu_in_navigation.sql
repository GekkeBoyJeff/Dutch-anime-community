-- Two changes to the pages of the site.
-- - Every page gets an address without a folder of its own in the code: one catch-all page in the site builds them all
--   (src/app/(site)/[[...slug]]/page.tsx). So an address may now have more parts (/over-dac/geschiedenis), but never
--   one where the code has a route or a folder of its own (/login, /events/…).
-- - The menu bar becomes data, all of it: its items, their order, which item opens a menu and what is in it, the card
--   beside it and where an item counts as current are one list, `items`, in the block Navigation of the record
--   "Navigatie en footer". Until now each page chose its own place in the menu (menu_place, menu_position, menu_line)
--   and the site's code decided which items open a menu. Those columns go; the menu as it is now moves into `items`.


-- ---------------------------------------------------------------------------------------------------
-- 1. The menu as it is now, into the block Navigation
-- ---------------------------------------------------------------------------------------------------

-- The trigger runs on updates of the menu columns, so it goes before they do; section 4 makes it again. Meanwhile the
-- conversion below is not recorded as an edit (its edited_at would become now): nobody edited anything.
drop trigger check_page_version_change on public.page_versions;

-- Returns the menu bar's items as the site built them until now (SiteFrame.tsx): every visible main page by its
-- position; Community and Over DAC open a menu with their own page first, then the pages under them, each with its
-- line in the menu (or its description), and the card that was stored for that menu. The card of Over DAC showed the
-- team's faces, so it says so (hasTeamFaces). An event's page counted for Agenda and the team's page for Over DAC.
-- Only this migration uses it; it is dropped below.
create function private.build_menu_items(featured jsonb)
returns jsonb
language sql
stable
set search_path = ''
as $$
	select coalesce(jsonb_agg(
		jsonb_strip_nulls(jsonb_build_object(
			'value', main.title,
			'url', main.path,
			'activePaths', case main.path
				when '/agenda' then '["/events"]'::jsonb
				when '/over-dac' then '["/team"]'::jsonb
			end,
			'menu', case when submenu.place is not null then jsonb_build_object(
				'items', (
					select jsonb_agg(
						jsonb_build_object('value', linked.title, 'text', coalesce(linked.menu_line, linked.description, ''), 'url', linked.path)
						order by linked.is_under, linked.menu_position
					)
					from (
						select main.title, main.menu_line, main.description, main.path, false as is_under, main.menu_position
						union all
						select under.title, under.menu_line, under.description, under.path, true, under.menu_position
						from public.pages as under
						where under.kind = 'page' and under.is_visible and under.menu_place = submenu.place
					) as linked
				),
				'featured', (featured -> submenu.place) || case when submenu.place = 'about' then '{"hasTeamFaces": true}'::jsonb else '{}'::jsonb end
			) end
		))
		order by main.menu_position
	), '[]'::jsonb)
	from public.pages as main
	left join (values ('/community', 'community'), ('/over-dac', 'about')) as submenu (path, place) on submenu.path = main.path
	where main.kind = 'page' and main.is_visible and main.menu_place = 'main';
$$;

-- Every version of the record, history included, so a version that is put back has the menu too. The two cards move
-- into the items they belong to.
update public.page_versions as version
set blocks = (
	select jsonb_agg(
		case when listed.block ->> 'block' = 'Navigation' then
			jsonb_set(
				listed.block,
				'{props}',
				((listed.block -> 'props') - 'featured') || jsonb_build_object('items', private.build_menu_items(listed.block #> '{props,featured}'))
			)
		else listed.block end
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where version.page_id in (select id from public.pages where kind = 'site')
	and jsonb_array_length(version.blocks) > 0;

drop function private.build_menu_items(jsonb);


-- ---------------------------------------------------------------------------------------------------
-- 2. The menu columns go
-- ---------------------------------------------------------------------------------------------------

-- Home stays at / and on the site; it no longer has a place in the menu to keep empty.
alter table public.pages drop constraint pages_home_check;

alter table public.pages
	drop column menu_place,
	drop column menu_position,
	drop column menu_line;

alter table public.page_versions
	drop column menu_place,
	drop column menu_position,
	drop column menu_line;

alter table public.pages
	add constraint pages_home_check check (path <> '/' or is_visible);


-- ---------------------------------------------------------------------------------------------------
-- 3. Addresses with more parts, but not where the code has a route
-- ---------------------------------------------------------------------------------------------------

-- Whether an address can be a page: lower-case words and numbers with a dash between them, in parts split by a slash
-- (/over-dac/geschiedenis), at most 80 characters. Not where the code has a page or a folder of its own: the dashboard,
-- sign-in, the editor's preview, a survey (/e), the page after deleting an account, the files in public/ (media,
-- downloads), the 404 page, and the pages of events and posts (/events/<slug>, /nieuws/<slug>). The same rule is in the
-- page editor (src/app/dashboard/inhoud/findPathProblem.ts).
create function private.is_page_address(address text)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select address ~ '^/([a-z0-9]+(-[a-z0-9]+)*(/[a-z0-9]+(-[a-z0-9]+)*)*)?$'
		and char_length(address) <= 80
		and address !~ '^/(dashboard|login|voorbeeld|e|account-verwijderd|media|downloads|404)(/|$)'
		and address !~ '^/(events|nieuws)/';
$$;

revoke all on function private.is_page_address(text) from public, anon, authenticated, service_role;

-- The checks below call this while the web developer adds a page or an editor changes a version, so it runs as them.
grant execute on function private.is_page_address(text) to authenticated;

alter table public.pages
	drop constraint pages_path_check,
	add constraint pages_path_check check (private.is_page_address(path));

alter table public.page_versions
	drop constraint page_versions_path_check,
	add constraint page_versions_path_check check (private.is_page_address(path));


-- ---------------------------------------------------------------------------------------------------
-- 4. The check of a new or changed version, without the menu
-- ---------------------------------------------------------------------------------------------------

-- The same trigger function as in stop_checking_block_fields, without the menu's settings.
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

	if exists (select 1 from jsonb_array_elements(new.blocks) as listed (block) where not private.is_block_shape(block))
		or (select count(distinct block ->> 'id') from jsonb_array_elements(new.blocks) as listed (block)) <> jsonb_array_length(new.blocks) then
		raise exception 'Every block has its own id, the name of a block and its props'
			using errcode = 'check_violation';
	end if;

	-- React writes the text under this key into the page as HTML, and a block hands its stored props to the page's
	-- elements. A script stored there would run in the preview with the web developer's session, before approval. In
	-- the text of the blocks a key is always in quotes; inside a string value the quotes are escaped, so a sentence
	-- that mentions the word passes.
	if position('"dangerouslySetInnerHTML"' in new.blocks::text) > 0 then
		raise exception 'A block holds no raw HTML'
			using errcode = 'check_violation';
	end if;

	if private.has_unsafe_link(new.blocks) then
		raise exception 'A link in a block must start with https://, http://, /, # or mailto:'
			using errcode = 'check_violation';
	end if;

	new.edited_by := coalesce(private.current_member_id(), new.edited_by);
	new.edited_at := now();

	return new;
end;
$$;

create trigger check_page_version_change
before insert or update of blocks, title, path, description, share_image_path, is_visible
on public.page_versions
for each row execute function private.check_page_version_change();


-- ---------------------------------------------------------------------------------------------------
-- 5. Approval, without the menu
-- ---------------------------------------------------------------------------------------------------

-- The same function as in menu_line_page_setting, without the menu's settings and without moving the other pages in
-- the menu: the order of the menu is now the order of `items`.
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
