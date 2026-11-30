// What the page editor knows about the EventHighlights block ("Uitgelichte evenementen"): its group in "Blok
// toevoegen", the props a new block starts with, and the fields an editor may change. It sits beside the block, so its
// props and its fields change together.

import type { BlockEditor } from '@/lib/blockEditor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';

export const eventHighlightsEditor: BlockEditor = {
	label: 'Uitgelichte evenementen',
	group: 'Agenda en nieuws',
	dataFrom: 'Evenementen',
	startProps: {
		heading: {
			label: 'Agenda',
			title: 'Dit gaat er gebeuren.',
			intro: 'Online elke week, en een paar keer per maand in het echt. Kies wat je leuk vindt.',
		},
		filters: [
			{
				value: 'Alles',
			},
			{
				value: 'Online',
				kind: 'online',
			},
			{
				value: 'Meetups',
				kind: 'meetup',
			},
			{
				value: 'Cons',
				kind: 'con',
			},
			{
				value: 'Creatief',
				kind: 'creative',
			},
		],
		weeklyTitle: 'Elke week',
		action: {
			value: 'Hele agenda',
			url: '/agenda/',
		},
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit Evenementen: dit zet de site er zelf in.',
			fields: [],
		},
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Filters',
			fields: [
				{
					kind: 'list',
					path: 'filters',
					label: 'Filters',
					noun: ['filter', 'filters'],
					fields: [
						{
							kind: 'text',
							path: 'value',
							label: 'Naam',
							max: 20,
						},
						{
							kind: 'choice',
							path: 'kind',
							label: 'Welke soort',
							options: [
								{
									value: '',
									label: 'Alles',
								},
								{
									value: 'online',
									label: 'Online',
								},
								{
									value: 'meetup',
									label: 'Meetups',
								},
								{
									value: 'con',
									label: 'Cons',
								},
								{
									value: 'creative',
									label: 'Creatief',
								},
							],
							defaultValue: '',
						},
					],
					isFixed: true,
				},
			],
		},
		{
			title: 'Elke week',
			fields: [
				{
					kind: 'text',
					path: 'weeklyTitle',
					label: 'Titel boven de vaste avonden',
					max: 30,
				},
			],
		},
		{
			title: 'Onderaan',
			fields: [
				{
					kind: 'link',
					path: 'action',
					label: 'Link naar de hele agenda',
					max: 30,
				},
			],
		},
	],
};
