// What the page editor knows about the LogoRows block ("Logo’s"): its group in "Blok toevoegen", the props a new block
// starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/lib/blockEditor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';

export const logoRowsEditor: BlockEditor = {
	label: 'Logo’s',
	group: 'Beeld',
	startProps: {
		heading: {
			label: 'Cons',
			title: 'Hier waren we.',
			intro: 'Op de beurscons met een stand, op de anime-cons met events in de zaal en op de festivals met een meetup.',
			link: {
				value: 'Voor cons en partners',
				url: '/partners',
			},
		},
		items: [
			{
				name: 'Dutch Comic Con',
			},
			{
				name: 'Heroes Made in Asia',
			},
			{
				name: 'Abunai!',
			},
			{
				name: 'AnimeCon',
			},
			{
				name: 'Castlefest',
			},
			{
				name: 'Elfia',
			},
			{
				name: 'Fantasy Fest',
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Logo’s',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Logo’s',
					noun: ['logo', 'logo’s'],
					fields: [
						{
							kind: 'text',
							path: 'name',
							label: 'Naam',
							max: 30,
							hint: 'Staat er zolang er geen logo is, en een schermlezer leest hem voor.',
						},
						{
							kind: 'image',
							path: 'media.src',
							label: 'Logo',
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
							label: 'Twee rijen',
						},
						{
							value: 'strip',
							label: 'Eén rij',
						},
					],
					defaultValue: 'grid',
				},
			],
		},
	],
};
