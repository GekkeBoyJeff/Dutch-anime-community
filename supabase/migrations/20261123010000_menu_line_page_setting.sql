-- The line under a page in the menu of Community and Over DAC ("De huisregels en hoe je iets meldt") becomes a setting
-- of the page, like its title and description: the redactie changes it in the editor, and it goes live with the version
-- on approval. Until now it was written in the site's code.


-- ---------------------------------------------------------------------------------------------------
-- 1. The column
-- ---------------------------------------------------------------------------------------------------

-- The line as it is live. Changed only by approve_page_version() (no column grant), like the other settings. Empty: the
-- menu shows the page's description.
alter table public.pages
	add column menu_line text check (char_length(menu_line) between 1 and 60);

-- The line as the version would make it.
alter table public.page_versions
	add column menu_line text check (char_length(menu_line) between 1 and 60);


-- ---------------------------------------------------------------------------------------------------
-- 2. A new version starts with the page's line, and the line goes live on approval
-- ---------------------------------------------------------------------------------------------------

-- The same trigger function as in arrange_blocks_and_page_settings, with the line among the settings a new version
-- takes from the page.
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
		new.menu_line := coalesce(new.menu_line, page.menu_line);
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
before insert or update of blocks, title, path, menu_place, menu_position, description, menu_line, share_image_path, is_visible
on public.page_versions
for each row execute function private.check_page_version_change();

-- The same function as in arrange_blocks_and_page_settings, with the line among the settings that go live.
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
		menu_line = version.menu_line,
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
-- 3. Grants
-- ---------------------------------------------------------------------------------------------------

-- The redactie writes the line in a version; the build reads it from the live page for the menu.
grant insert (menu_line), update (menu_line) on public.page_versions to authenticated;
grant select (menu_line) on public.pages to anon;
