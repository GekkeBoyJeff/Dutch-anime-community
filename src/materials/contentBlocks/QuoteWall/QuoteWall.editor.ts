// What the page editor knows about the QuoteWall block ("Muur met citaten"): its group in "Blok toevoegen", the props a
// new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import type { BlockEditor } from '@/lib/blockEditor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';

export const quoteWallEditor: BlockEditor = {
	label: 'Muur met citaten',
	group: 'Beeld',
	startProps: {
		heading: {
			label: 'Van leden',
			title: 'In hun eigen woorden.',
			intro: 'Leden over hun eerste meetup, de stand en de mensen die ze er leerden kennen.',
		},
		items: [
			{
				variant: 'photo',
				media: {
					src: '/media/dcc-2023-collage.webp',
					alt: 'Leden lopen samen rond op Dutch Comic Con',
				},
				title: 'Samen rondlopen',
				text: 'Dutch Comic Con 2023',
				place: {
					phone: 'none',
					tablet: 'none',
					desktop: '1',
				},
			},
			{
				variant: 'large',
				quote: 'Mijn eerste con in m’n eentje, en toch stond ik op de groepsfoto.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2019 · 12 keer bij de stand',
				},
				place: {
					phone: '1',
					tablet: '1',
					desktop: '2',
				},
			},
			{
				quote: 'Ik kende niemand toen ik voor het eerst naar een spelletjesmiddag kwam. Nu kijken we elke vrijdag samen de nieuwe afleveringen, en ik ben al twee keer mee geweest naar een con.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2023 · 7 keer bij de stand',
				},
				place: {
					phone: '1',
					tablet: '1',
					desktop: '1',
				},
			},
			{
				variant: 'photo',
				media: {
					src: '/media/dcc-2024-groep.webp',
					alt: 'Leden in cosplay bij de DAC-stand',
					crop: '50% 100%',
				},
				title: 'Bij de DAC-stand',
				text: 'Dutch Comic Con 2024',
				place: {
					phone: '1',
					tablet: '2',
					desktop: '3',
				},
			},
			{
				quote: 'Op de stand kun je even zitten als het te druk wordt, en er is altijd iemand om mee rond te lopen.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2020 · 18 keer bij de stand',
				},
				place: {
					phone: '1',
					tablet: '2',
					desktop: '2',
				},
			},
			{
				quote: 'De quiz op zondag is mijn favoriete uur van de hele con. We hebben nog nooit gewonnen.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2024 · 2 keer bij de stand',
				},
				place: {
					phone: 'none',
					tablet: '1',
					desktop: '2',
				},
			},
			{
				quote: 'Ik zocht iemand om mee naar de nieuwe film te gaan. Nu gaan we elke maand met een hele rij naar de bios.',
				member: {
					name: 'Name Surname',
					detail: 'Lid sinds 2021 · 9 keer bij de stand',
				},
				place: {
					phone: 'none',
					tablet: 'none',
					desktop: '3',
				},
			},
			{
				variant: 'invite',
				title: 'Ook een verhaal?',
				text: 'Stel je voor in #introductie op Discord. De meeste leden kwamen de eerste keer ook alleen.',
				action: {
					value: 'Word lid',
					url: 'https://discord.gg/dutchanimecommunity',
					target: '_blank',
				},
				place: {
					phone: 'none',
					tablet: '2',
					desktop: '3',
				},
			},
		],
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Verhalen',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Verhalen',
					noun: ['verhaal', 'verhalen'],
					fields: [
						{
							kind: 'choice',
							path: 'variant',
							label: 'Soort',
							options: [
								{
									value: 'quote',
									label: 'Citaat',
								},
								{
									value: 'large',
									label: 'Groot citaat',
								},
								{
									value: 'photo',
									label: 'Foto',
								},
								{
									value: 'invite',
									label: 'Uitnodiging',
								},
							],
							defaultValue: 'quote',
						},
						{
							kind: 'textarea',
							path: 'quote',
							label: 'Verhaal',
							max: 300,
							onlyFor: {
								path: 'variant',
								values: ['quote', 'large'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'text',
							path: 'member.name',
							label: 'Wie het zei',
							max: 40,
							onlyFor: {
								path: 'variant',
								values: ['quote', 'large'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'text',
							path: 'member.detail',
							label: 'Regel onder de naam',
							max: 60,
							hint: 'Lid sinds 2019 · 12 keer bij de stand',
							onlyFor: {
								path: 'variant',
								values: ['quote', 'large'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'image',
							path: 'media.src',
							label: 'Foto',
							altPath: 'media.alt',
							onlyFor: {
								path: 'variant',
								values: ['photo'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'textarea',
							path: 'media.alt',
							label: 'Beschrijving',
							max: 120,
							hint: 'Voor wie de foto niet ziet.',
							onlyFor: {
								path: 'variant',
								values: ['photo'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'focus',
							path: 'media.crop',
							label: 'Wat in beeld blijft',
							srcPath: 'media.src',
							hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
							onlyFor: {
								path: 'variant',
								values: ['photo'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'text',
							path: 'title',
							label: 'Titel',
							max: 60,
							onlyFor: {
								path: 'variant',
								values: ['photo', 'invite'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Regel eronder',
							max: 160,
							onlyFor: {
								path: 'variant',
								values: ['photo', 'invite'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'link',
							path: 'action',
							label: 'Link',
							max: 40,
							onlyFor: {
								path: 'variant',
								values: ['invite'],
								defaultValue: 'quote',
							},
						},
						{
							kind: 'choice',
							path: 'place.phone',
							label: 'Op de telefoon',
							options: [
								{
									value: '1',
									label: 'Tonen',
								},
								{
									value: 'none',
									label: 'Niet',
								},
							],
							defaultValue: 'none',
						},
						{
							kind: 'choice',
							path: 'place.tablet',
							label: 'Op de tablet',
							options: [
								{
									value: '1',
									label: 'Links',
								},
								{
									value: '2',
									label: 'Rechts',
								},
								{
									value: 'none',
									label: 'Niet',
								},
							],
							defaultValue: 'none',
						},
						{
							kind: 'choice',
							path: 'place.desktop',
							label: 'Op de computer',
							options: [
								{
									value: '1',
									label: 'Links',
								},
								{
									value: '2',
									label: 'Midden',
								},
								{
									value: '3',
									label: 'Rechts',
								},
								{
									value: 'none',
									label: 'Niet',
								},
							],
							defaultValue: 'none',
						},
					],
				},
			],
		},
	],
};
