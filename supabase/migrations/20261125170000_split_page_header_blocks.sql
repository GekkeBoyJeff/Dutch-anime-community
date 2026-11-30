-- PageHeader held three blocks behind one prop, `variant`: the head of a page, the contact form and the house rules. They
-- are three blocks now: PageHeader, ContactForm and HouseRules. This moves the stored pages over: in every version of
-- every page, history included, a PageHeader with variant 'contact' becomes a ContactForm and one with variant 'rules'
-- a HouseRules. `variant` goes from every PageHeader, also from the head with the next con, which now follows from
-- whether the next con is filled in. All other props stay as they are.


-- The check on a changed version would record this move as an edit (its edited_at would become now), and the dashboard
-- would then show every page as changed today. Nobody edited anything, so the check is off during the move.
alter table public.page_versions disable trigger check_page_version_change;

update public.page_versions as version
set blocks = (
	select jsonb_agg(
		case
			when listed.block ->> 'block' = 'PageHeader' then
				listed.block
				|| jsonb_build_object(
					'block',
					case listed.block #>> '{props,variant}'
						when 'contact' then 'ContactForm'
						when 'rules' then 'HouseRules'
						else 'PageHeader'
					end
				)
				|| jsonb_build_object('props', (listed.block -> 'props') - 'variant')
			else listed.block
		end
		order by listed.position
	)
	from jsonb_array_elements(version.blocks) with ordinality as listed (block, position)
)
where jsonb_path_exists(version.blocks, '$[*] ? (@.block == "PageHeader" && exists(@.props.variant))');

alter table public.page_versions enable trigger check_page_version_change;
