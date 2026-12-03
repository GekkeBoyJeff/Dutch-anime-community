// What the page editor knows about the EventHighlights block ("Uitgelichte evenementen"): its group in "Blok
// toevoegen", the props a new block starts with, and the fields an editor may change. It sits beside the block, so its
// props and its fields change together.

import type { BlockEditor } from '@/lib/blockEditor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';

export const eventHighlightsEditor: BlockEditor = {
	label: 'Uitgelichte evenementen',
	group: 'Agenda en nieuws',
	dataFrom: 'Evenementen',
	startProps: {
		heading: {
			label: 'Agenda',
			title: 'Dit gaat er gebeuren.',
			intro: 'Online elke week, en een paar keer per maand in het echt. Kies wat je leuk vindt.',
			link: {
				value: 'Hele agenda',
				url: '/agenda',
			},
		},
		ideasUrl: 'https://discord.gg/dutchanimecommunity',
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit Evenementen: de volgende drie. Dit zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Niets gepland',
			text: 'Staat er niets in de agenda, dan vraagt het blok leden om zelf iets voor te stellen.',
			fields: [
				{
					kind: 'address',
					path: 'ideasUrl',
					label: 'Kanaal voor ideeën op Discord',
					hint: 'Waar "Zelf iets voorstellen" heen gaat. Leeg: geen knop.',
				},
			],
		},
	],
};
