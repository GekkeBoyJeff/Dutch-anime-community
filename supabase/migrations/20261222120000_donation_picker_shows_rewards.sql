-- The DonationPicker block ("Donatiekiezer") shows what a donation gives as tiles beside the card, with the tiers, their
-- amounts and their rewards from the code (src/modules/money/lib/supporterTiers.ts), so a page no longer keeps its own
-- copy of them. In every version of every page, history included:
--   - picker.note, the line under the button, becomes note, and the rest of picker goes: the question above the amounts,
--     the amounts with their names and benefits, the benefits of an amount of your own, and the address on Ko-fi, which
--     was the same on every page as in the code;
--   - card gets the words the card's tile now starts with. This adds words: "Extra", "Je kaart glimt mee" and "Met de
--     rand van je niveau.", which an editor can change.
-- Every other word stays as an editor wrote it, also the title, the intro and the line under the button.

-- Returns one stored block in its new shape when it is a DonationPicker; every other block comes back as it is. Only
-- this migration uses it; it is dropped below.
create function private.show_donation_picker_rewards(block jsonb)
returns jsonb
language plpgsql
immutable
set search_path = ''
as $$
declare
	props jsonb := block -> 'props';
	note jsonb := block #> '{props,picker,note}';
begin
	if block ->> 'block' is distinct from 'DonationPicker' or not props ? 'picker' then
		return block;
	end if;

	props := props - 'picker';

	if note is not null then
		props := props || jsonb_build_object('note', note);
	end if;

	if props ? 'card' then
		props := jsonb_set(props, '{card}', jsonb_build_object('label', 'Extra', 'title', 'Je kaart glimt mee', 'text', 'Met de rand van je niveau.') || (props -> 'card'));
	end if;

	return block || jsonb_build_object('props', props);
end;
$$;

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(private.show_donation_picker_rewards(listed.block) order by listed.position)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "DonationPicker")');

alter table public.page_versions enable trigger check_page_version_change;

drop function private.show_donation_picker_rewards(jsonb);
