// What the page editor knows about the MediaText block ("Tekst met beeld"): its group in "Blok toevoegen", the props a
// new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import type { BlockEditor, OnlyFor } from '@/modules/content/lib/blockEditor';

// The fields that only a large picture uses: a small one is shown whole, at its own size, as decoration.
const ONLY_LARGE: OnlyFor = {
	path: 'mediaSize',
	values: ['large'],
	defaultValue: 'large',
};

const ONLY_SMALL: OnlyFor = {
	path: 'mediaSize',
	values: ['small'],
	defaultValue: 'large',
};

export const mediaTextEditor: BlockEditor = {
	label: 'Tekst met beeld',
	group: 'text',
	startProps: {
		heading: {
			label: 'Community',
			title: 'Anime is leuker met z’n allen.',
			intro: 'Watchparty’s en gamenights op Discord, en samen naar de cons. Iedereen is welkom.',
		},
		actions: [
			{
				value: 'Bekijk de agenda',
				url: '/agenda/',
			},
		],
		media: {
			src: '/media/spelletjesmiddag.webp',
			alt: 'Leden op een spelletjesmiddag in Den Haag',
		},
	},
	sections: [
		{
			title: 'Kop',
			fields: [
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
			],
		},
		{
			title: 'Tekst',
			fields: [
				{
					kind: 'textarea',
					path: 'text',
					label: 'Tekst',
					max: 1200,
					hint: 'Mag leeg. Vet en links mogen: <strong>, <a href="/agenda">.',
				},
			],
		},
		{
			title: 'Feiten',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Feiten',
					noun: ['feit', 'feiten'],
					fields: [
						{
							kind: 'text',
							path: 'label',
							label: 'Wat',
							max: 30,
						},
						{
							kind: 'text',
							path: 'value',
							label: 'Waarde',
							max: 60,
						},
					],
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
							hint: 'Een pagina van de site (/agenda), een plek op de pagina (#commands) of een link (https://…).',
						},
						...createButtonLookFields('primary'),
					],
				},
			],
		},
		{
			title: 'Beeld',
			fields: [
				{
					kind: 'choice',
					path: 'mediaSize',
					label: 'Grootte',
					items: [
						{
							value: 'large',
							label: 'Groot',
						},
						{
							value: 'small',
							label: 'Klein, alleen op een computer',
						},
					],
					defaultValue: 'large',
				},
				{
					kind: 'image',
					path: 'media.src',
					label: 'Foto',
					altPath: 'media.alt',
					onlyFor: ONLY_LARGE,
				},
				{
					kind: 'image',
					path: 'media.src',
					label: 'Plaatje',
					onlyFor: ONLY_SMALL,
				},
				{
					kind: 'textarea',
					path: 'media.alt',
					label: 'Beschrijving',
					max: 120,
					hint: 'Voor wie het beeld niet ziet. Bij een klein plaatje mag hij leeg: het staat als versiering naast de tekst.',
				},
				{
					kind: 'choice',
					path: 'mediaTint',
					label: 'Kleur erachter',
					items: [
						{
							value: '',
							label: 'Geen',
						},
						{
							value: 'blue',
							label: 'Blauw',
						},
						{
							value: 'purple',
							label: 'Paars',
						},
						{
							value: 'orange',
							label: 'Oranje',
						},
						{
							value: 'green',
							label: 'Groen',
						},
					],
					onlyFor: ONLY_LARGE,
				},
				{
					kind: 'focus',
					path: 'media.crop',
					label: 'Wat in beeld blijft',
					srcPath: 'media.src',
					hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden. Met een kleur erachter staat de tekening altijd heel, onderaan.',
					onlyFor: ONLY_LARGE,
				},
				{
					kind: 'text',
					path: 'media.caption',
					label: 'Regel eronder',
					max: 120,
					onlyFor: ONLY_LARGE,
				},
				{
					kind: 'toggle',
					path: 'isReversed',
					label: 'Beeld eerst',
					hint: 'Op een computer links van de tekst, op een telefoon erboven',
				},
			],
		},
	],
};
