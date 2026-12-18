// The fields of a block's head (SectionHead) in the page editor: the word above the title, the title, the intro and a
// link under it. Every block whose head is a SectionHead shows these four in its group "Kop".

import type { BlockField } from '@/modules/content/lib/blockEditor';

export const HEADING_FIELDS: BlockField[] = [
	{
		kind: 'text',
		path: 'heading.label',
		label: 'Woord boven de titel',
		max: 30,
		hint: 'Meestal het woord uit het menu.',
	},
	{
		kind: 'text',
		path: 'heading.title',
		label: 'Titel',
		max: 60,
	},
	{
		kind: 'textarea',
		path: 'heading.intro',
		label: 'Intro',
		max: 200,
	},
	{
		kind: 'link',
		path: 'heading.link',
		label: 'Link onder de intro',
		max: 40,
		hint: 'Mag leeg.',
	},
];
