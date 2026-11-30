-- The page editor changes every prop of a block that a visitor sees or follows: every text, label and button with
-- its address, the amounts and benefits of Steun DAC, the example cards, photos with their description and focus
-- point, the choices that change what a block shows, and lists inside the items of a list (the benefits of an amount,
-- the cons of a kind of con, the choices of a form field, what a person of the team is responsible for). What comes
-- from another module (events, posts, the team from its roles, supporters' names, faces) and what is technical (ids,
-- keys, the look and icon of a button) stays for the web developer. The map of what may change gets a shape that holds
-- lists in lists, and the check of a block follows it all the way down. Every block takes the colour of its tile, one
-- of the five colorsets, by one rule for all blocks. The menu bar and the footer of the site (the record Navigatie en
-- footer) are blocks with their fields too.


-- ---------------------------------------------------------------------------------------------------
-- 1. What may change, per kind of block
-- ---------------------------------------------------------------------------------------------------

-- The fields an editor may change per kind of block, as dotted paths into the block's props:
--   fields: paths that hold a plain value (text, a number, yes or no): "title", "help.action.url";
--   texts: paths that hold a list of text: the groups of Het team, the benefits of an amount;
--   lists: lists whose items may be added, removed and changed, by their path ("picker.tiers"), each with the same
--   three for the inside of one item (a tier has the list of text "benefits").
-- This is the same map as the editor's (src/app/dashboard/inhoud/pagina/pageBlocks.ts); pageBlocks.test.ts checks
-- that the two are equal, so a field added there must be added here too. The colour of the tile (colorset) is not in
-- it: every block may change it (private.is_field_change), and is_block_shape() checks that it is one of the five. Whether an address is safe is checked for
-- the whole version by has_unsafe_link().
create or replace function private.editable_block_fields(block_name text)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select (case block_name
		when 'PageHeader' then '{"fields": ["label", "title", "intro", "action.value", "action.url", "photo.src", "photo.crop", "photo.alt", "form.note", "form.submit"], "texts": [], "lists": {"rules": {"fields": ["title", "text"], "texts": [], "lists": {}}, "form.fields": {"fields": ["label", "placeholder"], "texts": [], "lists": {"options": {"fields": ["label"], "texts": [], "lists": {}}}}, "contacts": {"fields": ["label", "value", "url", "note"], "texts": [], "lists": {}}}}'
		when 'AboutHeader' then '{"fields": ["label", "title", "intro", "mascot"], "texts": [], "lists": {"actions": {"fields": ["value", "url"], "texts": [], "lists": {}}, "photos": {"fields": ["src", "crop", "alt"], "texts": [], "lists": {}}}}'
		when 'Hero' then '{"fields": ["name", "tagline", "logo", "title", "intro", "photo.src", "photo.crop", "photo.alt"], "texts": [], "lists": {"actions": {"fields": ["value", "phoneValue", "url"], "texts": [], "lists": {}}, "figures": {"fields": ["value", "label"], "texts": [], "lists": {}}}}'
		when 'AmeliaHeader' then '{"fields": ["label", "title", "intro", "action.value", "action.url", "picture.src", "picture.alt"], "texts": [], "lists": {}}'
		when 'Agenda' then '{"fields": ["hasOnline", "hasMeetups", "hasCons", "hasCreative", "emptyText", "isNextLarge", "hasFilters", "hasFaces", "hasCalendarLink", "limit", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {}}'
		when 'HomeAgenda' then '{"fields": ["emptyText", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url", "weeklyTitle", "link.value", "link.url"], "texts": [], "lists": {}}'
		when 'EveryWeek' then '{"fields": ["emptyText", "layout", "openEvening", "fixedWeekday", "newcomerNote", "hasUsualCount", "discordUrl", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {}}'
		when 'PastMeetups' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"items": {"fields": ["title", "line", "media.src", "media.crop", "media.alt", "href"], "texts": [], "lists": {}}}}'
		when 'WhatWeDo' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"items": {"fields": ["title", "scene", "url", "media.src", "media.crop", "media.alt", "lightPhoto"], "texts": [], "lists": {}}}}'
		when 'Stories' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"items": {"fields": ["variant", "quote", "member.name", "member.detail", "title", "text", "link.value", "link.url", "media.src", "media.crop", "media.alt", "place.phone", "place.tablet", "place.desktop"], "texts": [], "lists": {}}}}'
		when 'Team' then '{"fields": ["cardSize", "hasResponsibilities", "emptyText", "note.title", "note.text", "note.action.value", "note.action.url", "label", "title", "intro", "link.value", "link.url"], "texts": ["groups"], "lists": {"members": {"fields": [], "texts": ["responsibilities"], "lists": {}}}}'
		when 'CardReady' then '{"fields": ["label", "title", "intro", "note"], "texts": [], "lists": {"actions": {"fields": ["value", "url"], "texts": [], "lists": {}}, "cards": {"fields": ["name", "handle", "favoriteAnime", "visits", "tier"], "texts": [], "lists": {}}}}'
		when 'WhatWeStandFor' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"items": {"fields": ["title", "text"], "texts": [], "lists": {}}}}'
		when 'History' then '{"fields": ["isOpenEnded", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"moments": {"fields": ["year", "text", "media.src", "media.crop", "media.alt"], "texts": [], "lists": {}}}}'
		when 'Questions' then '{"fields": ["isFirstOpen", "label", "title", "intro", "link.value", "link.url"], "texts": [], "lists": {"items": {"fields": ["title", "value"], "texts": [], "lists": {}}}}'
		when 'Support' then '{"fields": ["label", "title", "intro", "picker.title", "picker.minimumLabel", "picker.note", "picker.footnote", "picker.url", "help.title", "help.text", "help.action.value", "help.action.url", "card.name", "card.handle", "card.favoriteAnime", "card.visits", "card.dragHint"], "texts": ["picker.ownBenefits"], "lists": {"picker.tiers": {"fields": ["name", "amount"], "texts": ["benefits"], "lists": {}}}}'
		when 'SupporterThanks' then '{"fields": ["label", "title", "note", "anonymousText", "anonymousTextOne", "emptyText"], "texts": [], "lists": {"legend": {"fields": ["name"], "texts": [], "lists": {}}}}'
		when 'ClosingCall' then '{"fields": ["label", "title", "intro", "picture.src"], "texts": [], "lists": {"actions": {"fields": ["value", "url"], "texts": [], "lists": {}}}}'
		when 'Cons' then '{"fields": ["layout", "hasOrganiserCell", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"cons": {"fields": ["name", "line", "logo"], "texts": [], "lists": {}}}}'
		when 'News' then '{"fields": ["emptyText", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {}}'
		when 'TheStand' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"items": {"fields": ["title", "line", "media.src", "media.crop", "media.alt", "href"], "texts": [], "lists": {}}, "actions": {"fields": ["value", "url"], "texts": [], "lists": {}}}}'
		when 'WhereYouFindUs' then '{"fields": ["noDateLabel", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"groups": {"fields": ["title", "intro"], "texts": [], "lists": {"cons": {"fields": ["name", "line", "photo.src", "photo.crop", "photo.alt", "poster.tint", "poster.picture", "poster.tag"], "texts": [], "lists": {}}}}}}'
		when 'WhereDonationGoes' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"goals": {"fields": ["title", "text", "media.src", "media.crop", "media.alt"], "texts": [], "lists": {}}, "notes": {"fields": ["figure", "title", "text"], "texts": [], "lists": {}}}}'
		when 'Report' then '{"fields": ["label", "title", "intro"], "texts": [], "lists": {"steps": {"fields": ["title", "text", "action.value", "action.url"], "texts": [], "lists": {}}}}'
		when 'WhoAmeliaIs' then '{"fields": ["label", "title", "intro", "lead", "text", "picture.src", "picture.alt"], "texts": [], "lists": {"facts": {"fields": ["label", "value"], "texts": [], "lists": {}}}}'
		when 'Commands' then '{"fields": ["label", "title", "intro"], "texts": [], "lists": {"commands": {"fields": ["command", "title", "text"], "texts": [], "lists": {}}}}'
		when 'Gallery' then '{"fields": ["label", "title", "intro"], "texts": [], "lists": {"items": {"fields": ["caption", "picture.src", "picture.alt", "tint"], "texts": [], "lists": {}}}}'
		when 'MoreInAgenda' then '{"fields": ["emptyText", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {}}'
		when 'JoinSteps' then '{"fields": ["heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url"], "texts": [], "lists": {"steps": {"fields": ["title", "text", "link.value", "link.url", "picture.step", "picture.server", "picture.online", "picture.members", "picture.channel", "picture.agreement", "picture.question", "picture.address", "picture.title", "picture.text", "picture.button"], "texts": ["picture.rules"], "lists": {"picture.roles": {"fields": ["name", "picked"], "texts": [], "lists": {}}, "picture.messages": {"fields": ["text", "name", "initials"], "texts": [], "lists": {}}}}}}'
		when 'OpenRoles' then '{"fields": ["headings.team", "headings.task", "headings.status", "label", "title", "intro"], "texts": [], "lists": {"roles": {"fields": ["team", "subtitle", "task", "open", "status", "link.value", "link.url"], "texts": [], "lists": {}}}}'
		when 'ForCons' then '{"fields": ["label", "title", "intro"], "texts": [], "lists": {"offers": {"fields": ["title", "text", "photo.src", "photo.crop", "photo.alt"], "texts": [], "lists": {}}}}'
		when 'PressKit' then '{"fields": ["label", "title", "intro", "logo.title", "logo.text", "logo.download.value", "logo.download.url", "logo.download.note", "logo.src", "logo.srcOnDark", "logo.alt", "photos.title", "photos.text", "photos.download.value", "photos.download.url", "photos.download.note"], "texts": [], "lists": {"photos.photos": {"fields": ["src", "crop", "alt"], "texts": [], "lists": {}}}}'
		when 'TextMedia' then '{"fields": ["title", "value", "media.type", "media.src", "media.crop", "media.alt", "media.provider", "media.embedId", "media.poster", "media.title", "media.length", "media.caption", "media.credit", "reverse"], "texts": [], "lists": {}}'
		when 'NewsOverview' then '{"fields": ["emptyText", "heading.label", "heading.title", "heading.intro", "heading.link.value", "heading.link.url", "moreLabel"], "texts": [], "lists": {"filters": {"fields": ["value"], "texts": [], "lists": {}}}}'
		when 'PrivacyStatement' then '{"fields": ["label", "title", "intro", "updated", "contentsLabel"], "texts": [], "lists": {"parts": {"fields": ["title", "text"], "texts": [], "lists": {}}}}'
		when 'Event' then '{"fields": ["slug"], "texts": [], "lists": {}}'
		when 'Navigation' then '{"fields": ["brand.title", "brand.src", "login.label", "login.url", "support.label", "support.url", "cta.label", "cta.url", "featured.community.caption", "featured.community.title", "featured.community.text", "featured.community.image", "featured.community.link.label", "featured.community.link.url", "featured.about.caption", "featured.about.title", "featured.about.text", "featured.about.image", "featured.about.link.label", "featured.about.link.url"], "texts": [], "lists": {}}'
		when 'Footer' then '{"fields": ["brand.title", "brand.src", "about"], "texts": [], "lists": {"actions": {"fields": ["value", "url"], "texts": [], "lists": {}}, "socials": {"fields": ["label", "url", "icon"], "texts": [], "lists": {}}, "navColumns": {"fields": ["title"], "texts": [], "lists": {"links": {"fields": ["value", "url"], "texts": [], "lists": {}}}}, "legalLinks": {"fields": ["value", "url"], "texts": [], "lists": {}}}}'
		else '{"fields": [], "texts": [], "lists": {}}'
	end)::jsonb;
$$;

-- Whether the editor knows a kind of block: only those can be added by the redactie. That is every content block. The
-- block Evenement stores only the slug of a published event; the site fills in the rest of it from Evenementen.
create or replace function private.is_known_block(block_name text)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select private.editable_block_fields(block_name) <> '{"fields": [], "texts": [], "lists": {}}'::jsonb;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. The check of a block
-- ---------------------------------------------------------------------------------------------------

-- The paths of one part of the map (the block, or one item of a list) that the editor changes: its fields, its lists
-- of text and its lists. What is left of a value without them must stay as it was.
create function private.editable_paths(spec jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select (spec -> 'fields') || (spec -> 'texts')
		|| coalesce((select jsonb_agg(list_path) from jsonb_object_keys(spec -> 'lists') as list_path), '[]'::jsonb);
$$;

-- Whether the items of one list kept to their part of the map. Every new item is an object with plain values in its
-- fields and lists of text in its texts; without those, its lists and its id, it is an item that was there (or a copy
-- of one), or it holds nothing else. The lists inside the items follow the same rule, against every item of that list
-- in the items that were there: a con may move to another kind of con, but never brings a structure that was not
-- there. new_items is null when the list is not there, which is allowed: it was emptied.
create function private.is_list_change(old_items jsonb, new_items jsonb, spec jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
	outside jsonb := private.editable_paths(spec) || '["id"]'::jsonb;
	old_list jsonb := case when jsonb_typeof(old_items) = 'array' then old_items else '[]'::jsonb end;
	new_item jsonb;
	list_path text;
	item_spec jsonb;
	old_inner jsonb;
begin
	if new_items is null then
		return true;
	end if;

	if jsonb_typeof(new_items) <> 'array' then
		return false;
	end if;

	for new_item in select jsonb_array_elements(new_items) loop
		if jsonb_typeof(new_item) <> 'object' then
			return false;
		end if;

		if not private.paths_hold_plain_values(new_item, spec -> 'fields')
			or not private.paths_hold_word_lists(new_item, spec -> 'texts') then
			return false;
		end if;

		-- The case keeps without_paths away from an old item that is not an object: it cannot take a path out of text.
		if private.without_paths(new_item, outside) <> '{}'::jsonb and not exists (
			select 1
			from jsonb_array_elements(old_list) as old_item
			where case
				when jsonb_typeof(old_item.value) = 'object' then private.without_paths(old_item.value, outside) = private.without_paths(new_item, outside)
				else false
			end
		) then
			return false;
		end if;
	end loop;

	for list_path, item_spec in select * from jsonb_each(spec -> 'lists') loop
		select coalesce(jsonb_agg(inner_item.value), '[]'::jsonb) into old_inner
		from jsonb_array_elements(old_list) as old_item,
			jsonb_array_elements(case
				when jsonb_typeof(old_item.value #> string_to_array(list_path, '.')) = 'array' then old_item.value #> string_to_array(list_path, '.')
				else '[]'::jsonb
			end) as inner_item;

		for new_item in select jsonb_array_elements(new_items) loop
			if not private.is_list_change(old_inner, new_item #> string_to_array(list_path, '.'), item_spec) then
				return false;
			end if;
		end loop;
	end loop;

	return true;
end;
$$;

-- Whether the editor kept to the fields of one block: everything outside the editable paths is as it was (hiding the
-- block and its colour are allowed), the fields hold plain values and the texts lists of text, and every list kept to
-- its part of the map (private.is_list_change), down to the lists inside its items. Safe addresses are checked for the whole version
-- by has_unsafe_link().
create or replace function private.is_field_change(old_block jsonb, new_block jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
	spec jsonb := private.editable_block_fields(new_block ->> 'block');
	outside jsonb := private.editable_paths(spec) || '["colorset"]'::jsonb;
	list_path text;
	item_spec jsonb;
begin
	if (old_block - 'props' - 'hidden') is distinct from (new_block - 'props' - 'hidden') then
		return false;
	end if;

	if private.without_paths(old_block -> 'props', outside) is distinct from private.without_paths(new_block -> 'props', outside) then
		return false;
	end if;

	if not private.paths_hold_plain_values(new_block -> 'props', spec -> 'fields')
		or not private.paths_hold_word_lists(new_block -> 'props', spec -> 'texts') then
		return false;
	end if;

	for list_path, item_spec in select * from jsonb_each(spec -> 'lists') loop
		if not private.is_list_change(
			(old_block -> 'props') #> string_to_array(list_path, '.'),
			(new_block -> 'props') #> string_to_array(list_path, '.'),
			item_spec
		) then
			return false;
		end if;
	end loop;

	return true;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 3. The colour of a tile
-- ---------------------------------------------------------------------------------------------------

-- Whether a block has the shape the editor and the site read: an object with a text id, the name of a content block,
-- an object of props, and maybe hidden (yes or no). Nothing else. The colour of its tile, when it is set, is one of the
-- five colorsets of the site (Section.tsx COLORSETS); any other word would give the block no colours at all.
create or replace function private.is_block_shape(block jsonb)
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
		and not exists (select 1 from jsonb_object_keys(block) as key where key not in ('id', 'block', 'props', 'hidden'))
		and coalesce(block -> 'props' -> 'colorset' in ('"white"', '"light"', '"secondary"', '"primary"', '"dark"'), true);
end;
$$;


-- Whether a value holds a link that is not a web page, a place on this site, or an e-mail address: a string under a
-- key that holds an address (url, href, src, a logo, a picture, or the image of a card in the site's menu). A
-- javascript: link would run code on the site. Empty is allowed: a photo field that was cleared.
create or replace function private.has_unsafe_link(target jsonb, key text default null)
returns boolean
language sql
immutable
set search_path = ''
as $$
	select case jsonb_typeof(target)
		when 'object' then coalesce(
			(select bool_or(private.has_unsafe_link(child.value, child.key)) from jsonb_each(target) as child),
			false
		)
		when 'array' then coalesce(
			(select bool_or(private.has_unsafe_link(item.value, key)) from jsonb_array_elements(target) as item),
			false
		)
		when 'string' then (key ~* '(url|href|src)$' or key in ('logo', 'mascot', 'picture', 'poster', 'image'))
			and target #>> '{}' <> ''
			and target #>> '{}' !~* '^(https?://|/|#|mailto:)'
		else false
	end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 4. Function grants
-- ---------------------------------------------------------------------------------------------------

revoke all on function
	private.editable_paths(jsonb),
	private.is_list_change(jsonb, jsonb, jsonb)
from public, anon, authenticated, service_role;
