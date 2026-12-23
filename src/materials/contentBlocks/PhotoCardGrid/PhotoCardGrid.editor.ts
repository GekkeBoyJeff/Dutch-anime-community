// What the page editor knows about the PhotoCardGrid block ("Fotokaarten"): its group in "Blok toevoegen", the props a
// new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import { ANCHOR_SECTION } from '@/materials/basics/Section/Section.editor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const photoCardGridEditor: BlockEditor = {
	label: 'Fotokaarten',
	group: 'cards',
	startProps: {
		heading: {
			label: 'Geweest',
			title: 'Zo was het de vorige keer.',
			intro: 'Na elke meetup komen de foto’s hier, alleen van wie dat goed vindt.',
			link: {
				value: 'Alle verslagen',
				url: '/nieuws/',
			},
		},
		items: [
			{
				title: 'Spelletjesmiddag',
				line: 'Za 25 oktober · Den Haag',
				media: {
					src: '/media/spelletjesmiddag.webp',
					alt: '',
				},
				url: '/nieuws/',
			},
			{
				title: 'Samen naar de bios',
				line: 'Za 11 oktober · Leiden',
				media: {
					src: '/media/hmia-2024-groep.webp',
					alt: '',
				},
				url: '/nieuws/',
			},
			{
				title: 'Heroes Made in Asia',
				line: 'Zo 14 september · Utrecht',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: '',
				},
				url: '/nieuws/',
			},
			{
				title: 'Dagje Rotterdam',
				line: 'Za 23 augustus · Rotterdam',
				media: {
					src: '/media/dac-stand.webp',
					alt: '',
				},
				url: '/nieuws/',
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Hoe',
			fields: [
				{
					kind: 'toggle',
					path: 'isTextOnTop',
					label: 'Tekst bovenaan',
					hint: 'De regel en de titel boven op de foto, de titel met een pijl',
				},
			],
		},
		{
			title: 'Foto’s',
			fields: [
				{
					kind: 'choice',
					path: 'source',
					label: 'Bron',
					defaultValue: 'own',
					items: [
						{
							value: 'own',
							label: 'Zelf invullen',
						},
						{
							value: 'pastEvents',
							label: 'Geweest',
						},
					],
				},
				{
					kind: 'list',
					path: 'items',
					onlyFor: {
						path: 'source',
						values: ['own'],
						defaultValue: 'own',
					},
					label: 'Foto’s',
					noun: ['foto', 'foto’s'],
					fields: [
						{
							kind: 'text',
							path: 'title',
							label: 'Titel',
							max: 60,
						},
						{
							kind: 'text',
							path: 'line',
							label: 'Regel',
							max: 80,
							hint: 'Waar of wanneer, of een korte zin erbij.',
						},
						{
							kind: 'image',
							path: 'media.src',
							label: 'Foto',
						},
						{
							kind: 'textarea',
							path: 'media.alt',
							label: 'Beschrijving',
							max: 120,
							hint: 'Voor wie de foto niet ziet. Mag leeg: de titel op de kaart zegt het al.',
						},
						{
							kind: 'focus',
							path: 'media.crop',
							label: 'Wat in beeld blijft',
							srcPath: 'media.src',
							hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
						},
						{
							kind: 'address',
							path: 'url',
							label: 'Naar',
							hint: 'Mag leeg. Anders is de hele kaart de link.',
						},
					],
				},
			],
		},
		{
			title: 'Uit Evenementen',
			text: 'De vier nieuwste events die geweest zijn, met de hoofdfoto van hun verslag en een link ernaartoe; zonder verslag met hun eigen foto en pagina. Dit zet de site er zelf in.',
			fields: [],
			onlyFor: {
				path: 'source',
				values: ['pastEvents'],
				defaultValue: 'own',
			},
		},
		{
			title: 'Feiten',
			fields: [
				{
					kind: 'lines',
					path: 'facts',
					label: 'Feiten',
					noun: ['feit', 'feiten'],
					max: 60,
				},
			],
		},
		{
			title: 'Onder de foto’s',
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
		ANCHOR_SECTION,
	],
};
