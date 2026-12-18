// What the page editor knows about the MediaGrid block ("Beelden met tekst"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const mediaGridEditor: BlockEditor = {
	label: 'Beelden met tekst',
	group: 'cards',
	startProps: {
		heading: {
			label: 'Voor cons',
			title: 'Wat we meenemen.',
			intro: 'Voor cons, festivals en partners. We doen het als vrijwilligers, dus de afspraken zijn simpel.',
		},
		items: [
			{
				title: 'Een DAC-stand',
				text: 'Op de beursvloer, met de fotobooth, een scherm met de live feed en het vriendenboekje.',
				media: {
					src: '/media/dac-stand.webp',
					alt: 'De DAC-stand op een con, vol leden in cosplay',
				},
			},
			{
				title: 'De DAC Meet',
				text: 'De grote groepsfoto. Op Dutch Comic Con kwamen er meer dan honderd.',
				media: {
					src: '/media/dac-meetup.webp',
					alt: 'De groepsfoto van de DAC Meet',
				},
			},
			{
				title: 'Events in de zaal',
				text: 'De anime-muziekquiz, trivia, Jeopardy of Pictionary op het podium.',
				media: {
					src: '/media/dcc-2023-collage.webp',
					alt: 'Foto’s van DAC op Dutch Comic Con 2023',
				},
			},
			{
				title: 'Een meetup',
				text: 'Voor festivals: we spreken af op het terrein, de fotobooth loopt mee.',
				media: {
					src: '/media/hmia-2024-groep.webp',
					alt: 'Een groep DAC-leden op een festival',
				},
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Beelden',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Beelden',
					noun: ['beeld', 'beelden'],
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
							path: 'title',
							label: 'Titel',
							max: 60,
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Tekst',
							max: 200,
						},
					],
				},
			],
		},
		{
			title: 'Onder de beelden',
			fields: [
				{
					kind: 'list',
					path: 'notes',
					label: 'Noten',
					noun: ['noot', 'noten'],
					fields: [
						{
							kind: 'text',
							path: 'figure',
							label: 'Getal ervoor',
							max: 6,
						},
						{
							kind: 'text',
							path: 'title',
							label: 'Titel',
							max: 60,
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Tekst',
							max: 200,
						},
					],
				},
			],
		},
	],
};
