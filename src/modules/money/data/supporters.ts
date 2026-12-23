// What: reads the names for the SupporterList block from thank_you_wall(): everyone who gave, with their supporter
// tier (none below € 5 in total), and how many of them stay anonymous.
// Why: the site is built ahead of time, so the block shows who is on the list at the build; the page editor's preview
// reads the same in the browser. Who did not turn their own name on under Jij comes without a name, and is only
// counted.
// Use: `load: loadSupporters` in contentBlocks.ts. Once per page, the site and the preview run
// `const fill = await loadSupporters(supabase);`, then `fill(block.props)` for each SupporterList block.

import type { SupporterPerson } from '@/materials/contentBlocks/SupporterList/SupporterList';
import type { BlockLoader } from '@/modules/content/lib/pageVersion';
import type { MemberCardTier } from '@/modules/members/components/MemberCard/MemberCard';

export const loadSupporters: BlockLoader = async (supabase) => {
	const { data } = await supabase.rpc('thank_you_wall').throwOnError();

	const people: SupporterPerson[] = [];
	let anonymousCount = 0;

	// thank_you_wall() returns the highest tier first and who has none last; the block shows the names in that order.
	for (const supporter of data) {
		// The generated type cannot know that a column of a function's result can be empty; here both can be.
		const name: string | null = supporter.name;
		const tier: MemberCardTier | null = supporter.tier;

		if (name === null) {
			anonymousCount += 1;
			continue;
		}

		people.push({
			name,
			kind: tier ?? 'donor',
		});
	}

	return () => ({
		items: people,
		anonymousCount,
	});
};
