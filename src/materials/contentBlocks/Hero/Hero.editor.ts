// What the page editor knows about the Hero block ("Kop op een foto"): its group in "Blok toevoegen", the props a
// new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const heroEditor: BlockEditor = {
	label: 'Kop op een foto',
	group: 'heads',
	startProps: {
		name: 'Dutch Anime Community',
		logoUrl: '/media/dac-logo-white.svg',
		tagline: 'de grootste van Nederland',
		title: 'Anime is leuker<br>met z’n allen.',
		intro: 'Watchparty’s en gamenights op Discord, meetups door het hele land en samen naar de cons. Iedereen is welkom, ook als je nog niemand kent.',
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
				phoneValue: 'Agenda',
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
			title: 'Naam en logo',
			fields: [
				{
					kind: 'text',
					path: 'name',
					label: 'Naam',
					max: 40,
				},
				{
					kind: 'image',
					path: 'logoUrl',
					label: 'Logo',
				},
				{
					kind: 'text',
					path: 'tagline',
					label: 'Na de naam',
					max: 40,
					hint: 'Een telefoon laat dit weg.',
				},
			],
		},
		{
			title: 'Kop',
			fields: [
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
						{
							kind: 'text',
							path: 'phoneValue',
							label: 'Korter, op de telefoon',
							max: 20,
							hint: 'Mag leeg: dan staat de gewone tekst er.',
						},
						...createButtonLookFields('secondary'),
					],
				},
			],
		},
		{
			title: 'Cijfers',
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
			],
		},
	],
};
