-- The database stops checking, field by field, what an editor changes in a block. Which fields the page editor shows is
-- now written beside each content block in the code (src/materials/contentBlocks/<Name>/<Name>.editor.ts), and a copy of
-- that list in the database had to be kept equal by hand. What protects a page stays here: who may edit (RLS), that
-- only the web developer approves a version and so puts it live (approve_page_version), the shape of every block, the
-- five colours of a tile, unique block ids, safe links, and Home at /. One check is added for every block: it never
-- holds raw HTML.


-- ---------------------------------------------------------------------------------------------------
-- 1. The check of a new or changed version
-- ---------------------------------------------------------------------------------------------------

-- The same trigger function as in menu_line_page_setting, without the check per field, and with the check against raw
-- HTML for everyone who writes a version.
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


-- ---------------------------------------------------------------------------------------------------
-- 2. What only the check per field used
-- ---------------------------------------------------------------------------------------------------

drop function private.is_field_change(jsonb, jsonb);
drop function private.is_list_change(jsonb, jsonb, jsonb);
drop function private.editable_paths(jsonb);
drop function private.paths_hold_plain_values(jsonb, jsonb);
drop function private.paths_hold_word_lists(jsonb, jsonb);
drop function private.without_paths(jsonb, jsonb);
drop function private.is_known_block(text);
drop function private.editable_block_fields(text);
drop function private.is_approved_blocks(bigint, jsonb);
drop function private.block_ids(jsonb);
