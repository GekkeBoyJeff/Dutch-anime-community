// What the page editor knows about the PageHeader block ("Paginakop"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import { createHeadingWordFields } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const pageHeaderEditor: BlockEditor = {
	label: 'Paginakop',
	group: 'heads',
	startProps: {
		heading: {
			label: 'Community',
			title: 'Zo ziet een week bij DAC eruit.',
			intro: 'Elke week iets op Discord, een paar keer per maand in het echt. Je kiest zelf wat je doet.',
		},
	},
	sections: [
		{
			title: 'Kop',
			fields: createHeadingWordFields('heading.', 'Eén zin, met een punt.'),
		},
		{
			title: 'Knop',
			fields: [
				{
					kind: 'link',
					path: 'heading.action',
					label: 'Knop onder de intro',
					max: 30,
					hint: 'Mag leeg: alleen voor een pagina die meteen ergens heen leidt.',
				},
			],
		},
	],
};
