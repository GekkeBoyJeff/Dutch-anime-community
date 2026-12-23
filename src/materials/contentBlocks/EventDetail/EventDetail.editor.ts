// What the page editor knows about the EventDetail block ("Evenement in detail"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const eventDetailEditor: BlockEditor = {
	label: 'Evenement in detail',
	group: 'eventsAndPosts',
	dataFrom: 'Evenementen',
	startProps: {},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit Evenementen: dit zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Evenement',
			fields: [
				{
					kind: 'event',
					path: 'slug',
					label: 'Evenement',
					hint: 'Een gepubliceerd evenement, komend of geweest.',
				},
			],
		},
	],
};
