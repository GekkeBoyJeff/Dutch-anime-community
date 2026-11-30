-- Media no longer has a `fallback`. What shows where a photo is missing (a TV on lilac, Amelia on a soft colour) is now
-- its own component, PhotoPlaceholder, and a block's item names it in `placeholder`, beside its `media`. This moves the
-- stored pages over: in every version of every page, history included, `"media": { "fallback": "online" }` becomes
-- `"placeholder": "online"` on the same item, and a `media` that is left empty goes.


-- ---------------------------------------------------------------------------------------------------
-- 1. The move, for one part of a page's blocks
-- ---------------------------------------------------------------------------------------------------

-- Returns `node` with every object that holds `media.fallback` rewritten, at any depth: the items of a list (the events
-- of Agenda, the moments of History) sit inside the props of a block. Only this migration uses it; it is dropped below.
create function private.move_media_fallback(node jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	moved jsonb := '{}'::jsonb;
	part record;
	media jsonb;
begin
	if jsonb_typeof(node) = 'array' then
		select coalesce(jsonb_agg(private.move_media_fallback(listed.value) order by listed.position), '[]'::jsonb)
		into moved
		from jsonb_array_elements(node) with ordinality as listed (value, position);

		return moved;
	end if;

	if jsonb_typeof(node) <> 'object' then
		return node;
	end if;

	for part in select key, value from jsonb_each(node) loop
		moved := moved || jsonb_build_object(part.key, private.move_media_fallback(part.value));
	end loop;

	media := moved -> 'media';

	if jsonb_typeof(media) = 'object' and media ? 'fallback' then
		moved := moved || jsonb_build_object('placeholder', media -> 'fallback');
		media := media - 'fallback';

		if media = '{}'::jsonb then
			moved := moved - 'media';
		else
			moved := moved || jsonb_build_object('media', media);
		end if;
	end if;

	return moved;
end;
$$;


-- ---------------------------------------------------------------------------------------------------
-- 2. Every version, history included
-- ---------------------------------------------------------------------------------------------------

-- The check on a changed version would record this move as an edit (its edited_at would become now), and the dashboard
-- would then show every page as changed today. Nobody edited anything, so the check is off during the move. In the text
-- of the blocks a key is always in quotes, so the filter only finds versions that hold the key.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set blocks = private.move_media_fallback(blocks)
where position('"fallback"' in blocks::text) > 0;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.move_media_fallback(jsonb);
