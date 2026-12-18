// What the page editor knows about the MemberCardFan block ("Waaier van ledenkaarten"): its group in "Blok toevoegen",
// the props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and
// its fields change together.

import { createButtonLookFields } from '@/materials/basics/Actions/Actions.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const memberCardFanEditor: BlockEditor = {
	label: 'Waaier van ledenkaarten',
	group: 'text',
	startProps: {
		label: 'Jouw kaart',
		title: 'Je kaart staat klaar.',
		intro: 'Iedereen die lid is krijgt een eigen kaart, met je naam en je favoriete anime. Laat hem scannen bij de DAC-stand en de teller loopt op.',
		note: '<strong>Gratis</strong> voor ieder lid. Supporters krijgen er een zilveren of gouden rand bij.',
		actions: [
			{
				value: 'Maak je kaart',
				url: '/login/',
				icon: 'arrow-up-right',
			},
			{
				value: 'Zo werkt het',
				variant: 'outline',
				url: '/word-lid/',
			},
		],
		items: [
			{
				rank: 'member',
				rankLabel: 'Lid',
				name: 'Name Surname',
				handle: '@name.surname',
				favoriteAnime: 'Frieren: Beyond Journey’s End',
				visits: 9,
			},
			{
				rank: 'member',
				rankLabel: 'Lid',
				name: 'Name Surname',
				handle: '@name.surname',
				favoriteAnime: 'Bocchi the Rock!',
				visits: 7,
				tier: 'shatei',
			},
			{
				rank: 'member',
				rankLabel: 'Lid',
				name: 'Name Surname',
				handle: '@name.surname',
				favoriteAnime: 'Frieren',
				visits: 2,
				tier: 'kaikei',
			},
		],
	},
	sections: [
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
				{
					kind: 'textarea',
					path: 'note',
					label: 'Regel onder de intro',
					max: 160,
					hint: 'Vet mag: <strong>Gratis</strong>.',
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
		{
			title: 'Voorbeeldkaarten',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Voorbeeldkaarten',
					noun: ['kaart', 'kaarten'],
					fields: [
						{
							kind: 'text',
							path: 'name',
							label: 'Naam',
							max: 40,
						},
						{
							kind: 'text',
							path: 'handle',
							label: 'Discord-naam',
							max: 40,
						},
						{
							kind: 'text',
							path: 'favoriteAnime',
							label: 'Favoriete anime',
							max: 60,
						},
						{
							kind: 'number',
							path: 'visits',
							label: 'Teller',
							min: 0,
							max: 999,
							hint: 'Hoe vaak de kaart bij de stand is gescand.',
						},
						{
							kind: 'choice',
							path: 'tier',
							label: 'Rand',
							items: [
								{
									value: '',
									label: 'Geen',
								},
								{
									value: 'shatei',
									label: 'Shatei',
								},
								{
									value: 'kaikei',
									label: 'Kaikei',
								},
								{
									value: 'kyoudai',
									label: 'Kyoudai',
								},
							],
							defaultValue: '',
						},
					],
					// The fan has three places: in the middle, on the left and on the right.
					maxItems: 3,
				},
			],
		},
	],
};
