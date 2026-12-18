// What the page editor knows about the PostGrid block ("Posts naast elkaar"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const postGridEditor: BlockEditor = {
	label: 'Posts naast elkaar',
	group: 'eventsAndPosts',
	dataFrom: 'Posts',
	startProps: {
		heading: {
			label: 'Nieuws',
			title: 'Wat er speelt.',
			intro: 'Van DAC en van de cons en groepen waarmee we samenwerken.',
			link: {
				value: 'Al het nieuws',
				url: '/nieuws/',
			},
		},
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit Posts: dit zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
	],
};
