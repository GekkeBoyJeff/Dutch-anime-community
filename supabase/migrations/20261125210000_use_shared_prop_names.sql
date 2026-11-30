-- Every content block now uses the same prop name for the same thing: the list a block shows is `items`, an image is
-- `media`, a button or link object is `action`, the address of a picture ends in `Url`, a link address is `url`, the
-- running text of an item is `text`, a yes/no starts with `is`, and the head of a section (word, title, intro, link) is
-- one object, `heading`. An icon is data too: the arrow at the end of a row of Home's agenda was `arrow: true` and is
-- now `trailingIcon: 'arrow-right'`. This moves the stored pages over: in every version of every page, history
-- included, each stored key gets its new name. Only names change; every value stays as it is.


-- ---------------------------------------------------------------------------------------------------
-- 1. The renames, for one part of a page's blocks
-- ---------------------------------------------------------------------------------------------------

-- Returns `node` with the key `old_key` renamed to `new_key` in the object at `path`. A step '[]' in the path goes into
-- every item of a list: '{items,[],media}' is the media of each item. A path or key that is not there leaves `node` as
-- it is. Only this migration uses it; it is dropped below.
create function private.rename_prop(node jsonb, path text[], old_key text, new_key text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	renamed jsonb;
begin
	if cardinality(path) = 0 then
		if jsonb_typeof(node) = 'object' and node ? old_key then
			return (node - old_key) || jsonb_build_object(new_key, node -> old_key);
		end if;

		return node;
	end if;

	if path[1] = '[]' then
		if jsonb_typeof(node) <> 'array' then
			return node;
		end if;

		select coalesce(jsonb_agg(private.rename_prop(listed.value, path[2:], old_key, new_key) order by listed.position), '[]'::jsonb)
		into renamed
		from jsonb_array_elements(node) with ordinality as listed (value, position);

		return renamed;
	end if;

	if jsonb_typeof(node) <> 'object' or not node ? path[1] then
		return node;
	end if;

	return jsonb_set(node, array[path[1]], private.rename_prop(node -> path[1], path[2:], old_key, new_key));
end;
$$;

-- Returns `props` with the keys `keys` moved into one object under `into_key`: label, title and intro of a block become
-- its heading. A key that is not there is left out; without any of them `props` stays as it is.
create function private.move_props_into(props jsonb, keys text[], into_key text)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	moved jsonb := '{}'::jsonb;
	key text;
begin
	if jsonb_typeof(props) <> 'object' then
		return props;
	end if;

	foreach key in array keys loop
		if props ? key then
			moved := moved || jsonb_build_object(key, props -> key);
			props := props - key;
		end if;
	end loop;

	if moved = '{}'::jsonb then
		return props;
	end if;

	return props || jsonb_build_object(into_key, coalesce(props -> into_key, '{}'::jsonb) || moved);
end;
$$;

-- Returns the rows under "Elke week" on Home with `arrow: true` written as the icon it showed,
-- `trailingIcon: 'arrow-right'`. A row with `arrow: false` showed no icon, so it gets none.
create function private.move_arrow_to_icon(weekly jsonb)
returns jsonb
language sql
immutable
set search_path = ''
as $$
	select coalesce(jsonb_agg(
		case
			when jsonb_typeof(listed.value) <> 'object' or not listed.value ? 'arrow' then listed.value
			when listed.value -> 'arrow' = 'true'::jsonb then (listed.value - 'arrow') || '{"trailingIcon": "arrow-right"}'::jsonb
			else listed.value - 'arrow'
		end
		order by listed.position
	), '[]'::jsonb)
	from jsonb_array_elements(weekly) with ordinality as listed (value, position);
$$;

-- Returns the props of one block with their new names, by the name of the block.
create function private.use_shared_prop_names(block_name text, props jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
begin
	if jsonb_typeof(props) <> 'object' then
		return props;
	end if;

	case block_name
		when 'AboutHeader' then
			props := private.rename_prop(props, '{}', 'photos', 'items');
			props := private.rename_prop(props, '{}', 'mascot', 'mascotUrl');
		when 'Agenda' then
			props := private.rename_prop(props, '{}', 'events', 'items');
		when 'AmeliaHeader' then
			props := private.rename_prop(props, '{}', 'picture', 'media');
		when 'CardReady' then
			props := private.rename_prop(props, '{}', 'cards', 'items');
		when 'ClosingCall' then
			props := private.rename_prop(props, '{}', 'picture', 'media');
		when 'Commands' then
			props := private.rename_prop(props, '{}', 'commands', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'Cons' then
			props := private.rename_prop(props, '{}', 'cons', 'items');
		when 'ContactForm' then
			props := private.rename_prop(props, '{}', 'contacts', 'items');
			props := private.rename_prop(props, '{form,fields,[]}', 'wide', 'isWide');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'EveryWeek' then
			props := private.rename_prop(props, '{}', 'evenings', 'items');
		when 'Footer' then
			props := private.rename_prop(props, '{socials,[]}', 'label', 'value');
		when 'ForCons' then
			props := private.rename_prop(props, '{}', 'offers', 'items');
			props := private.rename_prop(props, '{items,[]}', 'photo', 'media');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'Gallery' then
			props := private.rename_prop(props, '{items,[]}', 'picture', 'media');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'Hero' then
			props := private.rename_prop(props, '{}', 'figures', 'items');
			props := private.rename_prop(props, '{}', 'logo', 'logoUrl');
			props := private.rename_prop(props, '{}', 'photo', 'media');
		when 'History' then
			props := private.rename_prop(props, '{}', 'moments', 'items');
		when 'HomeAgenda' then
			props := private.rename_prop(props, '{}', 'events', 'items');
			props := private.rename_prop(props, '{items,[]}', 'description', 'text');
			props := private.rename_prop(props, '{items,[]}', 'href', 'url');
			props := private.rename_prop(props, '{featured}', 'description', 'text');
			props := private.rename_prop(props, '{featured}', 'href', 'url');
			props := private.rename_prop(props, '{}', 'link', 'action');

			if jsonb_typeof(props -> 'weekly') = 'array' then
				props := jsonb_set(props, '{weekly}', private.move_arrow_to_icon(props -> 'weekly'));
			end if;
		when 'HouseRules' then
			props := private.rename_prop(props, '{}', 'rules', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'JoinSteps' then
			props := private.rename_prop(props, '{}', 'steps', 'items');
			props := private.rename_prop(props, '{items,[]}', 'link', 'action');
			props := private.rename_prop(props, '{items,[],picture,roles,[]}', 'picked', 'isPicked');
		when 'Navigation' then
			props := private.rename_prop(props, '{}', 'cta', 'action');
			props := private.rename_prop(props, '{action}', 'label', 'value');
			props := private.rename_prop(props, '{login}', 'label', 'value');
			props := private.rename_prop(props, '{support}', 'label', 'value');
			props := private.rename_prop(props, '{featured,about}', 'link', 'action');
			props := private.rename_prop(props, '{featured,about,action}', 'label', 'value');
			props := private.rename_prop(props, '{featured,about}', 'image', 'imageUrl');
			props := private.rename_prop(props, '{featured,community}', 'link', 'action');
			props := private.rename_prop(props, '{featured,community,action}', 'label', 'value');
			props := private.rename_prop(props, '{featured,community}', 'image', 'imageUrl');
		when 'News' then
			props := private.rename_prop(props, '{}', 'posts', 'items');
			props := private.rename_prop(props, '{items,[]}', 'href', 'url');
		when 'NewsOverview' then
			props := private.rename_prop(props, '{}', 'posts', 'items');
			props := private.rename_prop(props, '{items,[]}', 'href', 'url');
		when 'OpenRoles' then
			props := private.rename_prop(props, '{}', 'roles', 'items');
			props := private.rename_prop(props, '{items,[]}', 'open', 'isOpen');
			props := private.rename_prop(props, '{items,[]}', 'link', 'action');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'PageHeader' then
			props := private.rename_prop(props, '{}', 'photo', 'media');
			props := private.move_props_into(props, array['label', 'title', 'intro', 'action'], 'heading');
		when 'PastMeetups' then
			props := private.rename_prop(props, '{items,[]}', 'href', 'url');
		when 'PressKit' then
			props := private.rename_prop(props, '{logo}', 'download', 'action');
			props := private.rename_prop(props, '{photos}', 'download', 'action');
			props := private.rename_prop(props, '{photos}', 'photos', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'PrivacyStatement' then
			props := private.rename_prop(props, '{}', 'parts', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'Questions' then
			props := private.rename_prop(props, '{items,[]}', 'value', 'text');
			props := private.move_props_into(props, array['label', 'title', 'intro', 'link'], 'heading');
		when 'Report' then
			props := private.rename_prop(props, '{}', 'steps', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		when 'Stories' then
			props := private.rename_prop(props, '{items,[]}', 'link', 'action');
		when 'Support' then
			props := private.rename_prop(props, '{picker}', 'tiers', 'items');
		when 'SupporterThanks' then
			props := private.rename_prop(props, '{}', 'people', 'items');
		when 'Team' then
			props := private.rename_prop(props, '{}', 'members', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro', 'link'], 'heading');
		when 'WhereDonationGoes' then
			props := private.rename_prop(props, '{}', 'goals', 'items');
		when 'WhereYouFindUs' then
			props := private.rename_prop(props, '{}', 'groups', 'items');
			props := private.rename_prop(props, '{items,[],cons,[]}', 'photo', 'media');
			props := private.rename_prop(props, '{items,[],cons,[],poster}', 'picture', 'pictureUrl');
		when 'WhoAmeliaIs' then
			props := private.rename_prop(props, '{}', 'picture', 'media');
			props := private.rename_prop(props, '{}', 'facts', 'items');
			props := private.move_props_into(props, array['label', 'title', 'intro'], 'heading');
		else
			null;
	end case;

	return props;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Every version, history included
-- ---------------------------------------------------------------------------------------------------

-- The check on a changed version would record this move as an edit (its edited_at would become now), and the dashboard
-- would then show every page as changed today. Nobody edited anything, so the check is off during the move.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(
		listed.block || jsonb_build_object('props', private.use_shared_prop_names(listed.block ->> 'block', listed.block -> 'props'))
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_array_length(version.blocks) > 0;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.use_shared_prop_names(text, jsonb);
drop function private.move_arrow_to_icon(jsonb);
drop function private.move_props_into(jsonb, text[], text);
drop function private.rename_prop(jsonb, text[], text, text);
