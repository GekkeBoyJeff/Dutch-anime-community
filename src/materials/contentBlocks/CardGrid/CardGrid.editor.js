// What the page editor knows about the CardGrid block ("Kaarten"): its group in "Blok toevoegen", the props a new block
// starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import { ANCHOR_SECTION } from '@/materials/basics/Section/Section.editor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const cardGridEditor: BlockEditor = {
	label: 'Kaarten',
	group: 'cards',
	startProps: {
		heading: {
			label: 'Wie we zijn',
			title: 'Waar we voor staan.',
			intro: 'Vier dingen die altijd gelden, op Discord, op meetups en op de stand.',
		},
		columns: 4,
		items: [
			{
				icon: 'heart-filled',
				title: 'Gratis',
				text: 'Lid zijn kost niets. Wie wil, steunt DAC één keer, als het uitkomt.',
			},
			{
				icon: 'user',
				title: 'Door vrijwilligers',
				text: 'Iedereen in het team doet het naast school of werk. Niemand krijgt geld van DAC.',
			},
			{
				icon: 'chat',
				title: 'Iedereen welkom',
				text: 'Ook als je nog niemand kent. Op een meetup vangt de host je op.',
			},
			{
				icon: 'shield',
				title: 'Veilig',
				text: 'Dertien huisregels, voor iedereen, ook voor het team. Melden kan altijd.',
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Hoe',
			fields: [
				{
					kind: 'number',
					path: 'columns',
					label: 'Kaarten naast elkaar',
					min: 2,
					max: 4,
					hint: 'Op een computer; leeg is drie. Op een telefoon staan ze altijd onder elkaar.',
				},
				{
					kind: 'toggle',
					path: 'isNumbered',
					label: 'Genummerd',
					hint: '01, 02, … boven elke kaart, voor stappen na elkaar',
				},
			],
		},
		{
			title: 'Kaarten',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Kaarten',
					noun: ['kaart', 'kaarten'],
					fields: [
						{
							kind: 'text',
							path: 'title',
							label: 'Titel',
							max: 60,
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Tekst',
							max: 200,
						},
						{
							kind: 'text',
							path: 'code',
							label: 'Code erboven',
							max: 30,
							hint: 'Mag leeg. Bijvoorbeeld een command: !regels.',
						},
						{
							kind: 'link',
							path: 'action',
							label: 'Knop',
							max: 30,
							hint: 'Mag leeg.',
						},
					],
				},
			],
		},
		ANCHOR_SECTION,
	],
};
