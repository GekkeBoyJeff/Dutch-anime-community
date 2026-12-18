// What the page editor knows about the EventGrid block ("Evenementen naast elkaar"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const eventGridEditor: BlockEditor = {
	label: 'Evenementen naast elkaar',
	group: 'eventsAndPosts',
	dataFrom: 'Evenementen',
	startProps: {
		heading: {
			label: 'Agenda',
			title: 'Ook in de agenda.',
			intro: 'Meer meetups, online avonden en cons.',
			link: {
				value: 'Hele agenda',
				url: '/agenda/',
			},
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
