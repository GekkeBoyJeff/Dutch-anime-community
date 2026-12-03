-- The DonationPicker block ("Donatiekiezer") now has one line under the Ko-fi button instead of a line above it and a
-- small one under it. This joins the two (picker.note, then picker.footnote) into picker.note and takes picker.footnote
-- out of the stored blocks. It also takes out picker.minimumLabel ("vanaf €1"): the smallest amount Ko-fi takes is a
-- fact about Ko-fi that the block writes itself. It rewrites every version of every page, history included; the words
-- stay as they are.

-- Returns one stored block in its new shape when it is a DonationPicker; every other block comes back as it is. Only
-- this migration uses it; it is dropped below.
create function private.join_donation_picker_lines(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
	picker jsonb := block -> 'props' -> 'picker';
	line text;
begin
	if block ->> 'block' is distinct from 'DonationPicker' or not props ? 'picker' then
		return block;
	end if;

	-- concat_ws skips a part that is null, so a block with only one of the two keeps that one as it is.
	line := nullif(concat_ws(' ', nullif(picker ->> 'note', ''), nullif(picker ->> 'footnote', '')), '');
	picker := picker - 'footnote' - 'note' - 'minimumLabel';

	if line is not null then
		picker := picker || jsonb_build_object('note', line);
	end if;

	props := props || jsonb_build_object('picker', picker);

	return block || jsonb_build_object('props', props);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.join_donation_picker_lines(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "DonationPicker")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.join_donation_picker_lines(jsonb);
