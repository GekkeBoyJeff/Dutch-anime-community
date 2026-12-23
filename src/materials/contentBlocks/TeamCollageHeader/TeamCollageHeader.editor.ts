// What the page editor knows about the TeamCollageHeader block ("Kop met het team"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. Its words, buttons and picture are those of
// CollageHeader; its photos are the faces of the team, which the site fills in itself.

import {
	COLLAGE_HEADER_MASCOT_SECTION,
	COLLAGE_HEADER_WORD_SECTIONS,
} from '@/materials/contentBlocks/CollageHeader/CollageHeader.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const teamCollageHeaderEditor: BlockEditor = {
	label: 'Kop met het team',
	group: 'heads',
	dataFrom: 'de rollen',
	startProps: {
		label: 'Het team',
		title: 'Wie DAC draait.',
		intro: 'Allemaal vrijwilligers. Een rol wordt gevraagd, niet verdiend, en er is niet altijd plek.',
		actions: [
			{
				value: 'De leiding',
				url: '#de-leiding',
				variant: 'outline',
			},
			{
				value: 'De moderatie',
				url: '#de-moderatie',
				variant: 'outline',
			},
			{
				value: 'Events en de stand',
				url: '#events-en-de-stand',
				variant: 'outline',
			},
		],
		mascotUrl: '/media/amelia-gluurt.webp',
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit de rollen: de gezichten van het team, met hun voornaam en rol, zet de site er zelf in.',
			fields: [],
		},
		...COLLAGE_HEADER_WORD_SECTIONS,
		COLLAGE_HEADER_MASCOT_SECTION,
	],
};
