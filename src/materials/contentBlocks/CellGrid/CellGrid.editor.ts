// What the page editor knows about the CellGrid block ("Cellen"): its group in "Blok toevoegen", the props a new block
// starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/lib/blockEditor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';

export const cellGridEditor: BlockEditor = {
	label: 'Cellen',
	group: 'Kaarten',
	startProps: {
		heading: {
			label: 'Cons',
			title: 'Hier waren we.',
			intro: 'Op de beurscons met een stand, op de anime-cons met events in de zaal en op de festivals met een meetup.',
		},
		items: [
			{
				name: 'Dutch Comic Con',
				line: 'Stand en DAC Meet',
			},
			{
				name: 'Heroes Made in Asia',
				line: 'Stand en DAC Meet',
			},
			{
				name: 'Abunai!',
				line: 'Events in de zaal',
			},
			{
				name: 'AnimeCon',
				line: 'Events in de zaal',
			},
			{
				name: 'Castlefest',
				line: 'Meetup',
			},
			{
				name: 'Elfia',
				line: 'Meetup',
			},
			{
				name: 'Fantasy Fest',
				line: 'Meetup',
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Cons',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Cons',
					noun: ['con', 'cons'],
					fields: [
						{
							kind: 'text',
							path: 'name',
							label: 'Naam',
							max: 30,
						},
						{
							kind: 'text',
							path: 'line',
							label: 'Wat we er doen',
							max: 30,
						},
					],
				},
			],
		},
		{
			title: 'Hoe',
			fields: [
				{
					kind: 'choice',
					path: 'layout',
					label: 'Hoe',
					options: [
						{
							value: 'grid',
							label: 'Vier op een rij',
						},
						{
							value: 'strip',
							label: 'Alles op één rij',
						},
					],
					defaultValue: 'grid',
				},
			],
		},
	],
};
