// The fields of a block's head in the page editor: the word above the title, the title, the intro and, in
// HEADING_FIELDS, the link under it.

import type { BlockField } from '@/modules/content/lib/blockEditor';

// The word above the title, the title and the intro of a block's head, with prefix before each path: 'heading.' for a
// head stored as the prop heading, '' for a head whose words are props of the block itself (CollageHeader). titleHint
// is the line under the title, for a block whose title is always one sentence.
export const createHeadingWordFields = (prefix: string, titleHint?: string): BlockField[] => [
	{
		kind: 'text',
		path: `${prefix}label`,
		label: 'Woord boven de titel',
		max: 30,
		hint: 'Meestal het woord uit het menu.',
	},
	{
		kind: 'text',
		path: `${prefix}title`,
		label: 'Titel',
		max: 60,
		...(titleHint ? { hint: titleHint } : {}),
	},
	{
		kind: 'textarea',
		path: `${prefix}intro`,
		label: 'Intro',
		max: 200,
	},
];

export const HEADING_FIELDS: BlockField[] = [
	...createHeadingWordFields('heading.'),
	{
		kind: 'link',
		path: 'heading.link',
		label: 'Link onder de intro',
		max: 40,
		hint: 'Mag leeg.',
	},
];
