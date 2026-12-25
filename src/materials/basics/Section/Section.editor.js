// The anchor of a block in the page editor: the name after # in a link that jumps to the block. Every block that gives
// its Section an id shows this group, so an editor can link to it from a button or from another page.

import type { FieldSection } from '@/modules/content/lib/blockEditor';

export const ANCHOR_SECTION: FieldSection = {
	title: 'Link naar dit blok',
	fields: [
		{
			kind: 'anchor',
			path: 'id',
			label: 'Anker',
			hint: 'Het adres van de pagina met #anker erachter springt naar dit blok, zoals /contact#logo-en-fotos. Mag leeg.',
		},
	],
};
