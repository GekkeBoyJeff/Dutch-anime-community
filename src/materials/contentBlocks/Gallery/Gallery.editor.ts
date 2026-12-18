// What the page editor knows about the Gallery block ("Galerij"): its group in "Blok toevoegen", the props a new block
// starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const galleryEditor: BlockEditor = {
	label: 'Galerij',
	group: 'pictures',
	startProps: {
		heading: {
			label: 'Amelia',
			title: 'Amelia, zoals je haar ziet.',
			intro: 'Getekend door leden. Teken je zelf iets? Deel het in #fanart.',
		},
		items: [
			{
				media: {
					src: '/media/amelia-gluurt.webp',
					alt: 'Amelia die om de hoek kijkt',
				},
				tint: 'orange',
				caption: 'Amelia die om de hoek kijkt, in #welkom',
			},
			{
				media: {
					src: '/media/amelia-knuffel.webp',
					alt: 'Amelia met een knuffel',
				},
				tint: 'green',
				caption: 'De knuffel, na een lange con',
			},
			{
				media: {
					src: '/media/amelia-portret.webp',
					alt: 'Een portret van Amelia',
				},
				tint: 'purple',
				caption: 'Het portret op de stand',
			},
		],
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
			title: 'Tekeningen',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Tekeningen',
					noun: ['tekening', 'tekeningen'],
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
							kind: 'choice',
							path: 'tint',
							label: 'Kleur erachter',
							items: [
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
							defaultValue: 'purple',
						},
						{
							kind: 'text',
							path: 'caption',
							label: 'Onderschrift',
							max: 80,
						},
					],
				},
			],
		},
	],
};
