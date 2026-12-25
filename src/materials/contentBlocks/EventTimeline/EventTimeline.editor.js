// What the page editor knows about the EventTimeline block ("Evenementen op een tijdlijn"): its group in "Blok
// toevoegen", the props a new block starts with, and the fields an editor may change. It sits beside the block, so its
// props and its fields change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const eventTimelineEditor: BlockEditor = {
	label: 'Evenementen op een tijdlijn',
	group: 'eventsAndPosts',
	dataFrom: 'Evenementen',
	startProps: {
		heading: {
			label: 'Agenda',
			title: 'Dit gaat er gebeuren.',
			intro: 'Meetups, online avonden en de cons waar we staan. Meld je aan, dan weet de host dat je komt.',
		},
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
	],
};
