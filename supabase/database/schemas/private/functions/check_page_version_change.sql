-- Written for you from the database: a change goes in a new file in supabase/migrations/ (see supabase/README.md).

CREATE FUNCTION private.check_page_version_change()
  RETURNS TRIGGER
  LANGUAGE plpgsql
  SECURITY DEFINER
  SET search_path TO ''
  AS $function$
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
$function$;

COMMENT ON FUNCTION private.check_page_version_change() IS 'Trigger on page_versions that guards what a version holds, whoever writes it, because the site shows it to every visitor. No block, menu bar or footer holds the key dangerouslySetInnerHTML, every text under a key that ends in url, href or src (in any case) or is logo, mascot, picture, poster or image is empty or starts with https://, http://, /, # or mailto: (in any case), and Home stays at / and on the site with its menu bar and footer. It also sets who changed the version last and when, whatever the browser sends.';