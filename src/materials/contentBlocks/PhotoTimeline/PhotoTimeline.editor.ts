// What the page editor knows about the PhotoTimeline block ("Tijdlijn met foto’s"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const photoTimelineEditor: BlockEditor = {
	label: 'Tijdlijn met foto’s',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Geschiedenis',
			title: 'Zo zijn we gegroeid.',
			intro: 'Van een server met een handvol mensen tot de grootste anime community van Nederland.',
		},
		items: [
			{
				placeholder: 'online',
				year: '2019',
				text: 'DAC begint als een Discord-server voor anime-fans in Nederland en Vlaanderen.',
			},
			{
				placeholder: 'creative',
				year: '2022',
				text: 'Inktober en het Amelia-schrijfevent: de eerste grote online events.',
			},
			{
				media: {
					src: '/media/dcc-2023-collage.webp',
					alt: 'De eerste DAC Meet op Dutch Comic Con',
					crop: '0% 29%',
				},
				year: '2023',
				text: 'De eerste DAC Meet op Dutch Comic Con, met groepsfoto en een anime-quiz.',
			},
			{
				media: {
					src: '/media/dac-meetup.webp',
					alt: 'Een groepsfoto van een DAC-meetup',
				},
				year: '2026',
				text: 'Meer dan 4.500 leden, vier cons per jaar en meetups door het hele land.',
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Momenten',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Momenten',
					noun: ['moment', 'momenten'],
					fields: [
						{
							kind: 'image',
							path: 'media.src',
							label: 'Foto',
							altPath: 'media.alt',
						},
						{
							kind: 'textarea',
							path: 'media.alt',
							label: 'Beschrijving',
							max: 120,
							hint: 'Voor wie de foto niet ziet.',
						},
						{
							kind: 'focus',
							path: 'media.crop',
							label: 'Wat in beeld blijft',
							srcPath: 'media.src',
							hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
						},
						{
							kind: 'text',
							path: 'year',
							label: 'Jaar',
							max: 4,
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Wat er gebeurde',
							max: 120,
							hint: 'Eén zin.',
						},
					],
				},
			],
		},
	],
};
