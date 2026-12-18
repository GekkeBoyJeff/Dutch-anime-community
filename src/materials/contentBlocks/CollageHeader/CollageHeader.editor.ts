// What the page editor knows about the CollageHeader block ("Kop met fotocollage"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together. Its words, its buttons and its picture are also those of TeamCollageHeader, the same head
// with the faces of the team as its photos.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import type { BlockEditor, FieldSection } from '@/modules/content/lib/blockEditor';

// The head's words and its buttons.
export const COLLAGE_HEADER_WORD_SECTIONS: FieldSection[] = [
	{
		title: 'Kop',
		fields: [
			{
				kind: 'text',
				path: 'label',
				label: 'Woord boven de titel',
				max: 30,
				hint: 'Meestal het woord uit het menu.',
			},
			{
				kind: 'text',
				path: 'title',
				label: 'Titel',
				max: 60,
			},
			{
				kind: 'textarea',
				path: 'intro',
				label: 'Intro',
				max: 200,
			},
		],
	},
	{
		title: 'Knoppen',
		fields: [
			{
				kind: 'list',
				path: 'actions',
				label: 'Knoppen',
				noun: ['knop', 'knoppen'],
				fields: [
					{
						kind: 'text',
						path: 'value',
						label: 'Tekst',
						max: 30,
					},
					{
						kind: 'address',
						path: 'url',
						label: 'Naar',
					},
					...createButtonLookFields('primary'),
				],
			},
		],
	},
];

// The picture that peeks up from the bottom edge.
export const COLLAGE_HEADER_MASCOT_SECTION: FieldSection = {
	title: 'Plaatje',
	fields: [
		{
			kind: 'image',
			path: 'mascotUrl',
			label: 'Plaatje',
		},
	],
};

export const collageHeaderEditor: BlockEditor = {
	label: 'Kop met fotocollage',
	group: 'heads',
	startProps: {
		label: 'Over DAC',
		title: 'Gemaakt door vrijwilligers, sinds 2019.',
		intro: 'DAC begon als een Discord-server voor anime-fans. Nu is het de grootste anime community van Nederland: online, op meetups en samen op de cons.',
		actions: [
			{
				value: 'Word lid',
				url: '/word-lid/',
				icon: 'arrow-up-right',
			},
			{
				value: 'Wie wat doet',
				url: '#team',
				variant: 'outline',
			},
		],
		items: [
			{
				src: '/media/dac-meetup.webp',
				alt: 'De DAC Meet op Dutch Comic Con',
			},
			{
				src: '/media/dcc-2024-groep.webp',
				alt: 'Bij de DAC-stand op Dutch Comic Con 2024',
				crop: '50% 0%',
			},
			{
				src: '/media/spelletjesmiddag.webp',
				alt: 'Een spelletjesmiddag van DAC',
			},
			{
				src: '/media/dac-stand.webp',
				alt: 'De DAC-stand',
				crop: '50% 25%',
			},
			{
				src: '/media/hmia-2024-groep.webp',
				alt: 'DAC op Heroes Made in Asia 2024',
				crop: '50% 0%',
			},
			{
				src: '/media/dcc-2023-collage.webp',
				alt: 'Leden van DAC op Dutch Comic Con 2023',
				crop: '0% 29%',
			},
		],
		mascotUrl: '/media/amelia-gluurt.webp',
	},
	sections: [
		...COLLAGE_HEADER_WORD_SECTIONS,
		{
			title: 'Foto’s',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Foto’s',
					noun: ['foto', 'foto’s'],
					fields: [
						{
							kind: 'image',
							path: 'src',
							label: 'Foto',
							altPath: 'alt',
						},
						{
							kind: 'textarea',
							path: 'alt',
							label: 'Beschrijving',
							max: 120,
							hint: 'Voor wie de foto niet ziet.',
						},
						{
							kind: 'focus',
							path: 'crop',
							label: 'Wat in beeld blijft',
							srcPath: 'src',
							hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
						},
					],
					maxItems: 6,
				},
			],
		},
		COLLAGE_HEADER_MASCOT_SECTION,
	],
};
