// What the page editor knows about the Hero block ("Kop op een foto"): its group in "Blok toevoegen", the props a
// new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const heroEditor: BlockEditor = {
	label: 'Kop op een foto',
	group: 'heads',
	colorsetText: 'De kleur van de tegel als er geen foto is; met een foto vult de foto de kop. Twee keer dezelfde kleur naast elkaar kan niet.',
	startProps: {
		label: 'Dutch Anime Community · de grootste van Nederland',
		title: 'Anime is leuker<br>met z’n allen.',
		intro: 'Gamenights en Weerwolven op Discord, meetups door het hele land en samen naar de cons. Iedereen is welkom, ook als je nog niemand kent.',
		actions: [
			{
				value: 'Word lid',
				variant: 'primary',
				url: 'https://discord.gg/dutchanimecommunity',
				target: '_blank',
				icon: 'arrow-up-right',
			},
			{
				value: 'Bekijk de agenda',
				variant: 'outline-on-photo',
				url: '/agenda/',
			},
		],
		items: [
			{
				value: '4.500+',
				label: 'leden',
			},
			{
				value: '1.000+',
				label: 'tegelijk online',
			},
			{
				value: '4',
				label: 'cons per jaar',
			},
			{
				value: '100%',
				label: 'gratis',
			},
		],
		media: {
			src: '/media/dac-meetup.webp',
			alt: 'De DAC Meet bij de stand op Dutch Comic Con',
		},
	},
	sections: [
		{
			title: 'Kop',
			fields: [
				{
					kind: 'text',
					path: 'label',
					label: 'Woord boven de titel',
					max: 60,
					hint: 'Meestal het woord uit het menu.',
				},
				{
					kind: 'text',
					path: 'title',
					label: 'Titel',
					max: 60,
					hint: 'Een <br> kiest waar de regel breekt.',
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
						...createButtonLookFields('secondary'),
					],
				},
			],
		},
		{
			title: 'Cijfers',
			text: 'Met cijfers staan de woorden linksonder onder elkaar; zonder staat de titel groter, met de intro ernaast.',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Cijfers',
					noun: ['cijfer', 'cijfers'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Getal',
							max: 12,
						},
						{
							kind: 'text',
							path: 'label',
							label: 'Wat het telt',
							max: 40,
						},
					],
					maxItems: 4,
				},
			],
		},
		{
			title: 'Foto',
			fields: [
				{
					kind: 'image',
					path: 'media.src',
					label: 'Foto',
					altPath: 'media.alt',
					hint: 'Vult de hele kop; de woorden staan erop',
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
					hint: 'Sleep de stip naar wat in beeld moet blijven. Onderaan staan de woorden op de foto; op de telefoon is de foto smaller.',
				},
			],
		},
		{
			title: 'Volgende con',
			text: 'Leeg: geen con. Met een con staat die als witte balk onder de woorden, in de foto; op de telefoon onder de foto.',
			fields: [
				{
					kind: 'text',
					path: 'nextCon.day',
					label: 'Dag',
					max: 2,
				},
				{
					kind: 'text',
					path: 'nextCon.month',
					label: 'Maand, kort',
					max: 5,
				},
				{
					kind: 'text',
					path: 'nextCon.title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'text',
					path: 'nextCon.sub',
					label: 'Wanneer en waar',
					max: 80,
				},
				{
					kind: 'lines',
					path: 'nextCon.tags',
					label: 'Feiten als labels',
					noun: ['label', 'labels'],
					max: 40,
				},
				{
					kind: 'link',
					path: 'nextCon.action',
					label: 'Knop',
					max: 30,
				},
			],
		},
	],
};
