// What the page editor knows about the WeeklyEventTabs block ("Wekelijkse evenementen"): its group in "Blok toevoegen",
// the props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and
// its fields change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const weeklyEventTabsEditor: BlockEditor = {
	label: 'Wekelijkse evenementen',
	group: 'eventsAndPosts',
	dataFrom: 'Evenementen',
	startProps: {
		heading: {
			label: 'Elke week',
			title: 'Elke week, op Discord.',
			intro: 'Drie vaste avonden. Je hoeft je niet aan te melden: kom binnen in het kanaal en doe mee, of luister eerst even.',
		},
		newcomerNote: 'Ben je er voor het eerst, zeg dan even hoi in de chat; praten hoeft niet.',
		discordUrl: 'https://discord.gg/dutchanimecommunity',
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit Evenementen: dit zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Voor wie er voor het eerst is',
			fields: [
				{
					kind: 'textarea',
					path: 'newcomerNote',
					label: 'Zin onder elke avond',
					max: 120,
				},
			],
		},
		{
			title: 'Knop',
			fields: [
				{
					kind: 'address',
					path: 'discordUrl',
					label: 'Naar Discord',
					hint: 'De uitnodiging achter de knop. Zonder adres is er geen knop.',
				},
			],
		},
	],
};
