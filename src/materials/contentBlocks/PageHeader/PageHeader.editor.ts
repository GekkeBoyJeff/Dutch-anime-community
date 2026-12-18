// What the page editor knows about the PageHeader block ("Paginakop"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const pageHeaderEditor: BlockEditor = {
	label: 'Paginakop',
	group: 'heads',
	startProps: {
		heading: {
			label: 'Community',
			title: 'Zo ziet een week bij DAC eruit.',
			intro: 'Elke week iets op Discord, een paar keer per maand in het echt. Je kiest zelf wat je doet.',
		},
		media: {
			src: '/media/spelletjesmiddag.webp',
			alt: 'Leden van DAC samen op een meetup',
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
					hint: 'Eén zin, met een punt.',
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
			title: 'Knop',
			fields: [
				{
					kind: 'link',
					path: 'heading.action',
					label: 'Knop onder de intro',
					max: 30,
					hint: 'Mag leeg: alleen voor een pagina die meteen ergens heen leidt.',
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
		{
			title: 'Volgende con',
			text: 'Leeg: geen con onder de foto.',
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
