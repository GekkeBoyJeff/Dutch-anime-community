// What the page editor knows about the QuoteSwiper block ("Citaten"): its group in "Blok toevoegen", the props a new
// block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const quoteSwiperEditor: BlockEditor = {
	label: 'Citaten',
	group: 'cards',
	startProps: {
		heading: {
			label: 'Van leden',
			title: 'In hun eigen woorden.',
			intro: 'Leden over hun eerste meetup, de stand en de mensen die ze er leerden kennen.',
		},
		items: [
			{
				quote: 'Mijn eerste con in m’n eentje, en toch stond ik op de groepsfoto.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2019 · 12 keer bij de stand',
				},
			},
			{
				quote: 'Ik kende niemand toen ik voor het eerst naar een spelletjesmiddag kwam. Nu kijken we elke vrijdag samen de nieuwe afleveringen, en ik ben al twee keer mee geweest naar een con.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2023 · 7 keer bij de stand',
				},
			},
			{
				quote: 'Op de stand kun je even zitten als het te druk wordt, en er is altijd iemand om mee rond te lopen.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2020 · 18 keer bij de stand',
				},
			},
			{
				quote: 'De quiz op zondag is mijn favoriete uur van de hele con. We hebben nog nooit gewonnen.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2024 · 2 keer bij de stand',
				},
			},
			{
				quote: 'Ik zocht iemand om mee naar de nieuwe film te gaan. Nu gaan we elke maand met een hele rij naar de bios.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2021 · 9 keer bij de stand',
				},
			},
		],
		note: {
			title: 'Ook een verhaal?',
			text: 'Stel je voor in #introducties op Discord. De meeste leden kwamen de eerste keer ook alleen.',
			action: {
				value: 'Naar #introducties',
				url: 'https://discord.gg/dutchanimecommunity',
				target: '_blank',
			},
		},
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Citaten',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Citaten',
					noun: ['citaat', 'citaten'],
					fields: [
						{
							kind: 'textarea',
							path: 'quote',
							label: 'Citaat',
							max: 200,
						},
						{
							kind: 'text',
							path: 'member.name',
							label: 'Wie het zei',
							max: 40,
							hint: 'De letters van de naam staan in het rondje ernaast, nooit een foto.',
						},
						{
							kind: 'text',
							path: 'member.detail',
							label: 'Regel onder de naam',
							max: 60,
							hint: 'Lid sinds 2019 · 12 keer bij de stand',
						},
					],
				},
			],
		},
		{
			title: 'Onder de citaten',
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
					max: 160,
				},
				{
					kind: 'link',
					path: 'note.action',
					label: 'Link',
					max: 40,
				},
			],
		},
	],
};
