-- The DonationPicker block ("Donatiekiezer") shows an example member card that is always a plain member's card ("Lid")
-- with a made-up code on its back. The block now sets that rank and code itself, so card.rank, card.rankLabel and
-- card.cardToken come out of the stored blocks: they had no field in the editor, so nobody could change them anyway. It
-- rewrites every version of every page, history included; what the card shows stays the same.

-- The check on a changed version would record this as an edit (its edited_at would become now), and the dashboard would
-- then show every page as changed today. Nobody edited anything, so the check is off meanwhile.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(
		case
			when listed.block ->> 'block' = 'DonationPicker'
				then listed.block #- '{props,card,rank}' #- '{props,card,rankLabel}' #- '{props,card,cardToken}'
			else listed.block
		end
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "DonationPicker")');

alter table public.page_versions enable trigger check_page_version_change;
