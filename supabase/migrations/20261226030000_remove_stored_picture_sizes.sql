-- Some stored pictures still hold a width and a height beside their address (src): the size of the file, stored with
-- the photo once. Nothing reads them. How wide a file a picture loads comes from the size each block gives to Media
-- (Media.tsx), so a picture loads a file as wide as its place in the block needs, whatever the width of the screen; and
-- the build of the site reports each of them as a prop that no field holds. This takes width and height out of every
-- object that also holds a src, at any depth (a block's own picture, a picture in an item of a list, in an item of a
-- list inside an item), in the blocks, the menu bar and the footer of every version of every page, history included.
-- Every other key and value stays as it is, as does the order of every list; a width in an object without a src stays
-- too. Run a second time, it changes nothing. No other table stores block props: a post, a con's information and a
-- survey keep no picture beside a src.

-- Returns a stored value with width and height taken out of every object in it that also holds a src; every other value
-- comes back as it is. Only this migration uses it; it is dropped below.
create function private.remove_picture_sizes(stored jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	cleaned jsonb;
begin
	if jsonb_typeof(stored) = 'array' then
		select coalesce(jsonb_agg(private.remove_picture_sizes(listed.item) order by listed.position), '[]'::jsonb)
		into cleaned
		from jsonb_array_elements(stored) with ordinality as listed (item, position);

		return cleaned;
	end if;

	if jsonb_typeof(stored) = 'object' then
		select coalesce(jsonb_object_agg(entry.key, private.remove_picture_sizes(entry.value)), '{}'::jsonb)
		into cleaned
		from jsonb_each(stored) as entry;

		if cleaned ? 'src' then
			return cleaned - 'width' - 'height';
		end if;

		return cleaned;
	end if;

	return stored;
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now): the dashboard would
-- then show every page as changed today, and a version that waits for approval would refuse the approval as changed
-- since it was looked at. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions
set
	blocks = private.remove_picture_sizes(blocks),
	navigation = private.remove_picture_sizes(navigation),
	footer = private.remove_picture_sizes(footer)
where private.remove_picture_sizes(blocks) <> blocks
	or private.remove_picture_sizes(navigation) is distinct from navigation
	or private.remove_picture_sizes(footer) is distinct from footer;

alter table public.page_versions enable trigger check_page_version_change;

drop function private.remove_picture_sizes(jsonb);
