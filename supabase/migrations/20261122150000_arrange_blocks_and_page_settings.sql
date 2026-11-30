-- The page editor over the whole screen. Three things change for the redactie (members with edit access to Inhoud):
-- they arrange the blocks of a page themselves (add, move, duplicate, hide and remove them), they keep editing while a
-- version waits for the web developer, and they put back the blocks of a version that was live once. A version now
-- also carries the page's own settings: its title, its address, its place in the menu, the text and picture for Google
-- and sharing, and whether it is on the site. They go live with the version. The web developer still approves every
-- version before it is on the site; approving refuses when the version changed after they looked at it.


-- ---------------------------------------------------------------------------------------------------
-- 1. The settings of a page
-- ---------------------------------------------------------------------------------------------------

-- The settings as they are live. Changed only by approve_page_version() (no column grant).
alter table public.pages
	-- Where the page is in the site's menu: not in it, a main item, or under Community or Over DAC.
	add column menu_place text not null default 'none' check (menu_place in ('none', 'main', 'community', 'about')),
	-- Its place among the pages with the same menu place, 1 for the first.
	add column menu_position smallint not null default 1 check (menu_position >= 1),
	-- The text Google shows and a shared link shows under the title.
	add column description text check (char_length(description) between 1 and 160),
	-- The picture a shared link shows (1200 × 630): a path in the bucket media or a file of the site, never a scheme.
	add column share_image_path text check (char_length(share_image_path) between 1 and 300 and share_image_path !~* '^[a-z][a-z0-9+.-]*:'),
	-- Off: the page is not built, and its address shows a friendly message.
	add column is_visible boolean not null default true,
	-- Addresses the page had before, so the site can send an old link on to the new one.
	add column old_paths text[] not null default '{}' check (cardinality(old_paths) <= 20),
	-- Home stays on the site; it is reached through the logo, so it is never an item of the menu.
	add constraint pages_home_check check (path <> '/' or (is_visible and menu_place = 'none'));

-- The settings as the version would make them. The redactie changes them in the editor; they go live on approval.
-- A new version starts with the page's settings (check_page_version_change() fills in what the insert leaves out).
alter table public.page_versions
	add column title text check (char_length(title) between 1 and 40),
	add column path text check (path ~ '^/([a-z0-9]+(-[a-z0-9]+)*)?$' and char_length(path) <= 80),
	add column menu_place text check (menu_place in ('none', 'main', 'community', 'about')),
	add column menu_position smallint check (menu_position >= 1),
	add column description text check (char_length(description) between 1 and 160),
	add column share_image_path text check (char_length(share_image_path) between 1 and 300 and share_image_path !~* '^[a-z][a-z0-9+.-]*:'),
	add column is_visible boolean;

update public.page_versions as version
set title = left(page.title, 40), path = page.path, menu_place = page.menu_place, menu_position = page.menu_position,
	is_visible = page.is_visible
from public.pages as page
where page.id = version.page_id;

alter table public.page_versions
	alter column title set not null,
	alter column path set not null,
	alter column menu_place set not null,
	alter column menu_position set not null,
	alter column is_visible set not null;


-- ---------------------------------------------------------------------------------------------------
-- 2. What the redactie may change in the blocks
-- ---------------------------------------------------------------------------------------------------

-- The fields an editor may change per kind of block, as dotted paths into the block's props: plain fields (text, a
-- number, yes or no), photo fields, keys (a list of words, such as the groups of Het team), and lists whose items may
-- be added, removed and changed in the listed item fields.
-- This is the same map as the editor's (src/app/dashboard/inhoud/pagina/pageBlocks.ts); a field added there must be
-- added here too, or the database refuses the change. The colour of the tile (colorset) is a field of the blocks that
-- can have more than one.
create or replace function private.editable_block_fields(block_name text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select (case block_name
		when 'Hero' then '{"fields": ["title", "intro"], "images": ["photo.src"], "lists": {"figures": ["value", "label"]}}'
		when 'AboutHeader' then '{"fields": ["title", "intro"], "images": [], "lists": {"photos": ["alt", "src"]}}'
		when 'AmeliaHeader' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'PageHeader' then '{"fields": ["title", "intro", "photo.crop", "photo.alt"], "images": ["photo.src"], "lists": {"rules": ["title", "text"]}}'
		when 'Agenda' then '{"fields": ["heading.title", "heading.intro", "hasOnline", "hasMeetups", "hasCons", "hasCreative", "isNextLarge", "hasFilters", "hasFaces", "hasCalendarLink", "limit", "colorset"], "images": [], "lists": {}}'
		when 'HomeAgenda' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {}}'
		when 'WhatWeDo' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title"]}}'
		when 'Stories' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["quote", "place.phone", "place.tablet", "place.desktop"]}}'
		when 'TheStand' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title", "line"]}}'
		when 'CardReady' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'News' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {}}'
		when 'WhatWeStandFor' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title", "text"]}}'
		when 'History' then '{"fields": ["heading.title", "heading.intro", "isOpenEnded", "colorset"], "images": [], "lists": {"moments": ["year", "media.src", "text"]}}'
		when 'Team' then '{"fields": ["title", "intro", "colorset", "cardSize", "hasResponsibilities"], "images": [], "keys": ["groups"], "lists": {"members": ["card.name", "role", "card.favoriteAnime"]}}'
		when 'Questions' then '{"fields": ["title", "intro", "isFirstOpen", "colorset"], "images": [], "lists": {"items": ["title", "value"]}}'
		when 'EveryWeek' then '{"fields": ["heading.title", "heading.intro", "layout", "openEvening", "newcomerNote", "hasUsualCount"], "images": [], "lists": {}}'
		when 'PastMeetups' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"items": ["title", "line"]}}'
		when 'ClosingCall' then '{"fields": ["title", "intro", "colorset", "actions.1.value", "actions.1.url"], "images": ["picture.src"], "lists": {}}'
		when 'Cons' then '{"fields": ["heading.title", "heading.intro", "hasOrganiserCell", "colorset"], "images": [], "lists": {"cons": ["name", "line", "logo"]}}'
		when 'WhereYouFindUs' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"groups": ["title", "intro"]}}'
		when 'Support' then '{"fields": ["title", "intro"], "images": [], "lists": {}}'
		when 'WhereDonationGoes' then '{"fields": ["heading.title", "heading.intro"], "images": [], "lists": {"goals": ["title", "text"]}}'
		when 'SupporterThanks' then '{"fields": ["title", "note"], "images": [], "lists": {}}'
		when 'Report' then '{"fields": ["title", "intro"], "images": [], "lists": {"steps": ["title", "text"]}}'
		when 'WhoAmeliaIs' then '{"fields": ["title", "intro", "lead", "text"], "images": [], "lists": {"facts": ["label", "value"]}}'
		when 'Commands' then '{"fields": ["title", "intro"], "images": [], "lists": {"commands": ["command", "title", "text"]}}'
		when 'Gallery' then '{"fields": ["title", "intro"], "images": [], "lists": {"items": ["caption"]}}'
		else '{"fields": [], "images": [], "lists": {}}'
	end)::jsonb;
$$;

-- A value with these dotted paths taken out ("heading.title" removes value -> heading -> title). A path that is not
-- there changes nothing. An object the path leaves empty goes too, up to the top: the editor makes the objects on the
-- way to a field it fills ("picture" for "picture.src", the second button for "actions.1.value"), so a field filled in
-- for the first time counts as a change of that field only.
create or replace function private.without_paths(value jsonb, paths jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	path text;
	parent text[];
begin
	for path in select jsonb_array_elements_text(paths) loop
		parent := string_to_array(path, '.');
		value := value #- parent;

		while cardinality(parent) > 1 loop
			parent := parent[1:cardinality(parent) - 1];
			exit when (value #> parent) is distinct from '{}'::jsonb;
			value := value #- parent;
		end loop;
	end loop;

	return value;
end;
$$;

-- Whether a value holds a plain value or nothing at every editable path: text, a number or yes/no, never an object or a
-- list. So a field of the editor can never smuggle in a structure the editor does not show.
create function private.paths_hold_plain_values(target jsonb, paths jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(coalesce(jsonb_typeof(target #> string_to_array(path.value, '.')), 'null') in ('string', 'number', 'boolean', 'null')), true)
	from jsonb_array_elements_text(paths) as path;
$$;

-- Whether every key path of a value holds a list of words, or nothing: the groups of Het team ["leadership", "site"].
create function private.paths_hold_word_lists(target jsonb, paths jsonb)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select coalesce(bool_and(
		case jsonb_typeof(target #> string_to_array(path.value, '.'))
			when 'array' then not exists (
				select 1 from jsonb_array_elements(target #> string_to_array(path.value, '.')) as word
				where jsonb_typeof(word) <> 'string'
			)
			when 'null' then true
			else (target #> string_to_array(path.value, '.')) is null
		end
	), true)
	from jsonb_array_elements_text(paths) as path;
$$;

-- Whether a block has the shape the editor and the site read: an object with a text id, the name of a content block,
-- an object of props, and maybe hidden (yes or no). Nothing else.
create function private.is_block_shape(block jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
begin
	if jsonb_typeof(block) <> 'object' then
		return false;
	end if;

	return jsonb_typeof(block -> 'id') = 'string'
		and jsonb_typeof(block -> 'block') = 'string'
		and jsonb_typeof(block -> 'props') = 'object'
		and coalesce(jsonb_typeof(block -> 'hidden'), 'boolean') = 'boolean'
		and not exists (select 1 from jsonb_object_keys(block) as key where key not in ('id', 'block', 'props', 'hidden'));
end;
$$;

-- Whether the editor knows a kind of block: only those can be added by the redactie.
create function private.is_known_block(block_name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select private.editable_block_fields(block_name) <> '{"fields": [], "images": [], "lists": {}}'::jsonb;
$$;

-- Whether these blocks are exactly those of a version of the page that was live once. Putting such a version back is
-- always allowed: the web developer approved it before. The parameter is not called blocks: inside SQL the column of
-- that name would win over it.
create function private.is_approved_blocks(target_page bigint, target_blocks jsonb)
returns boolean
language sql
stable
set search_path = ''
as $$
	select exists (
		select 1
		from public.page_versions as version
		where version.page_id = target_page and version.status in ('live', 'replaced') and version.blocks = target_blocks
	);
$$;

-- Whether the editor kept to the fields of one block: everything outside the editable paths is as it was (hiding the
-- block is allowed), the fields hold plain values, and every item of a list is an item that was there (or a copy of
-- one) with only its item fields and its id changed. Safe addresses are checked for the whole version by
-- has_unsafe_link().
create or replace function private.is_field_change(old_block jsonb, new_block jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
	spec jsonb := private.editable_block_fields(new_block ->> 'block');
	key_paths jsonb := coalesce(spec -> 'keys', '[]'::jsonb);
	list_key text;
	item_paths jsonb;
	new_item jsonb;
	old_items jsonb;
	new_items jsonb;
begin
	if (old_block - 'props' - 'hidden') is distinct from (new_block - 'props' - 'hidden') then
		return false;
	end if;

	if private.without_paths(old_block -> 'props', (spec -> 'fields') || (spec -> 'images') || key_paths) - array(select jsonb_object_keys(spec -> 'lists'))
		is distinct from
		private.without_paths(new_block -> 'props', (spec -> 'fields') || (spec -> 'images') || key_paths) - array(select jsonb_object_keys(spec -> 'lists')) then
		return false;
	end if;

	if not private.paths_hold_plain_values(new_block -> 'props', (spec -> 'fields') || (spec -> 'images'))
		or not private.paths_hold_word_lists(new_block -> 'props', key_paths) then
		return false;
	end if;

	for list_key, item_paths in select * from jsonb_each(spec -> 'lists') loop
		old_items := coalesce(old_block -> 'props' -> list_key, '[]'::jsonb);
		new_items := coalesce(new_block -> 'props' -> list_key, '[]'::jsonb);

		if jsonb_typeof(new_items) <> 'array' then
			return false;
		end if;

		for new_item in select jsonb_array_elements(new_items) loop
			-- An item is a (copy of an) item that was there, or a new item that holds nothing but its item fields.
			if not private.paths_hold_plain_values(new_item, item_paths) or (
				private.without_paths(new_item, item_paths || '["id"]') <> '{}'::jsonb
				and not exists (
					select 1
					from jsonb_array_elements(case when jsonb_typeof(old_items) = 'array' then old_items else '[]'::jsonb end) as old_item
					where private.without_paths(old_item.value, item_paths || '["id"]') = private.without_paths(new_item, item_paths || '["id"]')
				)
			) then
				return false;
			end if;
		end loop;
	end loop;

	return true;
end;
$$;

drop function private.paths_hold_text(jsonb, jsonb);

-- Trigger on page_versions: fills in the settings a new version leaves out, keeps who changed it and when, and guards
-- what may change.
-- For everyone: every block has the right shape and its own id, no link in any block is anything but a web page, a
-- place on the site or an e-mail address, and Home stays at / and on the site.
-- For everyone but the web developer: a block that was there (the same id) changes only in the fields of the editor
-- (private.editable_block_fields) and may be hidden; a new block must be a kind the editor knows. Blocks may be added,
-- moved, duplicated and removed: the list of changes shows each, and the web developer approves the new blocks as they
-- see them in the preview. Putting back a version that was live once is always allowed. RLS cannot compare a row with
-- another row, so this is a trigger.
create or replace function private.check_page_version_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
	page public.pages;
	base_blocks jsonb;
	new_block jsonb;
	old_block jsonb;
begin
	select * into page from public.pages where id = new.page_id;

	if tg_op = 'INSERT' then
		new.title := coalesce(new.title, left(page.title, 40));
		new.path := coalesce(new.path, page.path);
		new.menu_place := coalesce(new.menu_place, page.menu_place);
		new.menu_position := coalesce(new.menu_position, page.menu_position);
		new.description := coalesce(new.description, page.description);
		new.share_image_path := coalesce(new.share_image_path, page.share_image_path);
		new.is_visible := coalesce(new.is_visible, page.is_visible);
	end if;

	if (page.path = '/') <> (new.path = '/') or (new.path = '/' and not (new.is_visible and new.menu_place = 'none')) then
		raise exception 'Home stays at / and on the site, and only Home is there'
			using errcode = 'check_violation';
	end if;

	if exists (select 1 from jsonb_array_elements(new.blocks) as listed (block) where not private.is_block_shape(block))
		or (select count(distinct block ->> 'id') from jsonb_array_elements(new.blocks) as listed (block)) <> jsonb_array_length(new.blocks) then
		raise exception 'Every block has its own id, the name of a block and its props'
			using errcode = 'check_violation';
	end if;

	if private.has_unsafe_link(new.blocks) then
		raise exception 'A link in a block must start with https://, http://, /, # or mailto:'
			using errcode = 'check_violation';
	end if;

	if private.current_member_id() is not null
		and not private.is_web_developer()
		and not private.is_approved_blocks(new.page_id, new.blocks) then
		if tg_op = 'UPDATE' then
			base_blocks := old.blocks;
		else
			select version.blocks into base_blocks
			from public.page_versions as version
			where version.id = page.live_version_id;
		end if;

		base_blocks := coalesce(base_blocks, '[]'::jsonb);

		for new_block in select jsonb_array_elements(new.blocks) loop
			old_block := null;

			select listed.block into old_block
			from jsonb_array_elements(base_blocks) as listed (block)
			where listed.block ->> 'id' = new_block ->> 'id';

			if old_block is null and not private.is_known_block(new_block ->> 'block') then
				raise exception 'An editor adds only blocks the editor knows'
					using errcode = 'insufficient_privilege';
			end if;

			if old_block is not null and not private.is_field_change(old_block, new_block) then
				raise exception 'An editor changes only the fields of a block'
					using errcode = 'insufficient_privilege';
			end if;
		end loop;
	end if;

	new.edited_by := coalesce(private.current_member_id(), new.edited_by);
	new.edited_at := now();

	return new;
end;
$$;

drop trigger check_page_version_change on public.page_versions;

create trigger check_page_version_change
before insert or update of blocks, title, path, menu_place, menu_position, description, share_image_path, is_visible
on public.page_versions
for each row execute function private.check_page_version_change();


-- ---------------------------------------------------------------------------------------------------
-- 3. Policies and grants
-- ---------------------------------------------------------------------------------------------------

-- Editing goes on while a version waits for approval: the page on the site stays as it is until it is approved.
drop policy "Inhoud changes a draft" on public.page_versions;

create policy "Inhoud changes an open version"
on public.page_versions for update
to authenticated
using ((select private.access_level('content')) = 'edit' and status in ('draft', 'waiting', 'returned'))
with check ((select private.access_level('content')) = 'edit' and status in ('draft', 'waiting', 'returned'));

grant insert (title, path, menu_place, menu_position, description, share_image_path, is_visible),
	update (title, path, menu_place, menu_position, description, share_image_path, is_visible)
on public.page_versions to authenticated;

-- The build reads the settings of the live pages: the menu, the text for Google and sharing, old addresses.
grant select (menu_place, menu_position, description, share_image_path, is_visible, old_paths) on public.pages to anon;


-- ---------------------------------------------------------------------------------------------------
-- 4. Functions the dashboard calls
-- ---------------------------------------------------------------------------------------------------

-- RPC: sends the open version of a page to the web developer ("Ter goedkeuring"), with an optional word. Every web
-- developer gets a notification. A version that already waits can be sent again after more changes, with a new word.
-- The page stays as it was until it is approved.
create or replace function public.send_page_for_approval(target_version bigint, message text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
	version public.page_versions;
	page_title text;
	clean_message text := nullif(trim(message), '');
begin
	if private.access_level('content') <> 'edit' then
		raise exception 'send_page_for_approval: no edit access to Inhoud' using errcode = 'insufficient_privilege';
	end if;

	select * into version from public.page_versions where id = target_version for update;

	if version.id is null or version.status not in ('draft', 'waiting', 'returned') then
		raise exception 'send_page_for_approval: not an open version' using errcode = 'check_violation';
	end if;

	update public.page_versions
	set status = 'waiting', message = clean_message, return_message = null, sent_by = private.current_member_id(),
		sent_at = now()
	where id = target_version;

	select title into page_title from public.pages where id = version.page_id;

	insert into public.notifications (member_id, kind, title, body, href)
	select held.member_id, 'content', page_title || ' wacht op je',
		private.first_name(private.current_member_id()) || ' stuurde een wijziging ter goedkeuring.',
		private.page_editor_url(version.page_id)
	from public.member_internal_roles as held
	where held.internal_role = 'web_developer' and held.member_id <> private.current_member_id();
end;
$$;

drop function public.approve_page_version(bigint);

-- RPC for the web developer: approves the open version of a page and puts it live ("Goedkeuren en publiceren"), its
-- settings included. The version before it is kept as replaced; a changed address is kept as an old address, and a new
-- place in the menu moves the pages after it one down. Who sent it gets a notification, and the site is built again. A
-- draft the web developer made themselves can go live without sending it first. seen_at is when the version was last
-- changed as the web developer saw it: the redactie can keep editing while it waits, so a version that changed since
-- is refused (PT409) instead of going live unseen.
create function public.approve_page_version(target_version bigint, seen_at timestamptz default null)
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

	if version.menu_place <> 'none'
		and (version.menu_place, version.menu_position) is distinct from (page.menu_place, page.menu_position) then
		update public.pages
		set menu_position = menu_position + 1
		where menu_place = version.menu_place and menu_position >= version.menu_position and id <> page.id;
	end if;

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
		menu_place = version.menu_place,
		menu_position = version.menu_position,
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


-- ---------------------------------------------------------------------------------------------------
-- 5. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.paths_hold_plain_values(jsonb, jsonb),
	private.paths_hold_word_lists(jsonb, jsonb),
	private.is_block_shape(jsonb),
	private.is_known_block(text),
	private.is_approved_blocks(bigint, jsonb),
	public.approve_page_version(bigint, timestamptz)
from public, anon, authenticated, service_role;

grant execute on function public.approve_page_version(bigint, timestamptz) to authenticated;
