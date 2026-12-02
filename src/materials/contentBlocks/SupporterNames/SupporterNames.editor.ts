// What the page editor knows about the SupporterNames block ("Namen van supporters"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import type { BlockEditor } from '@/lib/blockEditor';

export const supporterNamesEditor: BlockEditor = {
	label: 'Namen van supporters',
	group: 'Beeld',
	dataFrom: 'de leden',
	startProps: {
		label: 'Supporters',
		title: 'Thank you',
		legend: [
			{
				kind: 'kyoudai',
				name: 'Kyoudai',
			},
			{
				kind: 'kaikei',
				name: 'Kaikei',
			},
			{
				kind: 'shatei',
				name: 'Shatei',
			},
			{
				kind: 'helper',
				name: 'Helpt mee',
			},
		],
		note: 'Iedereen die gaf of meehielp, en zijn naam wilde laten zien. Je naam zet je zelf aan of uit, bij Jij › Supporter.',
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit de leden: dit zet de site er zelf in.',
			fields: [],
		},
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
					label: 'Het grote woord',
					max: 30,
				},
			],
		},
		{
			title: 'Legenda',
			fields: [
				{
					kind: 'list',
					path: 'legend',
					label: 'Legenda',
					noun: ['soort', 'soorten'],
					fields: [
						{
							kind: 'text',
							path: 'name',
							label: 'Naam',
							max: 40,
						},
					],
					isFixed: true,
				},
			],
		},
		{
			title: 'Tekst',
			fields: [
				{
					kind: 'textarea',
					path: 'note',
					label: 'Onder de legenda',
					max: 300,
				},
			],
		},
	],
};
