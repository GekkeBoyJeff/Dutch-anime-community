// What the page editor knows about the TeamGrid block ("Teamkaarten"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/lib/blockEditor';
import { ANCHOR_SECTION } from '@/materials/basics/Section/Section.editor';

export const teamGridEditor: BlockEditor = {
	label: 'Teamkaarten',
	group: 'Kaarten',
	dataFrom: 'de rollen',
	startProps: {
		heading: {
			label: 'Het team',
			title: 'Wie DAC draait.',
			intro: 'Allemaal vrijwilligers. Een rol wordt gevraagd, niet verdiend, en er is niet altijd plek.',
		},
	},
	sections: [
		{
			title: 'Wat erin staat',
			text: 'Uit de rollen: dit zet de site er zelf in.',
			fields: [],
		},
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
				{
					kind: 'link',
					path: 'heading.link',
					label: 'Link onder de intro',
					max: 30,
					hint: 'Mag leeg.',
				},
			],
		},
		{
			title: 'Het team',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Het team',
					noun: ['persoon', 'mensen'],
					fields: [
						{
							kind: 'lines',
							path: 'responsibilities',
							label: 'Waar ze voor zijn',
							noun: ['punt', 'punten'],
							max: 60,
						},
					],
					linePath: 'card.name',
					isFixed: true,
				},
			],
		},
		{
			title: 'Hoe',
			fields: [
				{
					kind: 'choice',
					path: 'cardSize',
					label: 'Kaarten',
					options: [
						{
							value: 'large',
							label: 'Kaart groot',
						},
						{
							value: 'small',
							label: 'Kaart klein',
						},
					],
					defaultValue: 'large',
				},
			],
		},
		{
			title: 'Onder het team',
			fields: [
				{
					kind: 'text',
					path: 'note.title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'textarea',
					path: 'note.text',
					label: 'Tekst',
					max: 200,
				},
				{
					kind: 'link',
					path: 'note.action',
					label: 'Knop',
					max: 30,
				},
			],
		},
		ANCHOR_SECTION,
	],
};
