// What the page editor knows about the GroupedCards block ("Kaarten per groep"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const groupedCardsEditor: BlockEditor = {
	label: 'Kaarten per groep',
	group: 'cards',
	startProps: {
		heading: {
			label: 'Cons',
			title: 'Waar je ons vindt.',
			intro: 'Elke con op zijn eigen manier: met een stand of met events in de zaal. Staat een datum vast, dan staat hij in de agenda.',
		},
		items: [
			{
				title: 'Met een stand',
				intro: 'Op de beurscons staan we op de vloer: de fotobooth, een scherm met de live feed, het vriendenboekje en de DAC Meet.',
				cons: [
					{
						name: 'Dutch Comic Con',
						line: 'Zomer en winter · stand en DAC Meet',
						nextDate: 'Volgende: 19 en 20 juni',
						media: {
							src: '/media/dcc-2024-groep.webp',
							alt: '',
						},
					},
					{
						name: 'Heroes Made in Asia',
						line: 'Stand en DAC Meet',
						nextDate: 'Volgende: 20 en 21 maart',
						media: {
							src: '/media/hmia-2024-groep.webp',
							alt: '',
						},
					},
				],
			},
			{
				title: 'Met events in de zaal',
				intro: 'Geen stand, wel een programma op het podium: de anime-muziekquiz, trivia, Jeopardy en Pictionary.',
				cons: [
					{
						name: 'Abunai!',
						line: 'Quiz en trivia in de zaal',
						poster: {
							tint: 'dark',
							pictureUrl: '/media/amelia-zwaait.webp',
							tag: 'AMQ · Trivia',
						},
					},
					{
						name: 'AnimeCon',
						line: 'Jeopardy en Pictionary op het podium',
						poster: {
							tint: 'primary',
							pictureUrl: '/media/amelia-knuffel.webp',
							tag: 'Jeopardy · Pictionary',
						},
					},
					{
						name: 'IsekaiCon',
						line: 'Guess the Anime, origami en Tetris',
						poster: {
							tint: 'green',
							pictureUrl: '/media/amelia-schildert.webp',
							tag: 'Quiz · Origami',
						},
					},
				],
			},
		],
		noDateLabel: 'Datum volgt in de agenda',
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Soorten cons',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Soorten cons',
					noun: ['soort', 'soorten'],
					fields: [
						{
							kind: 'text',
							path: 'title',
							label: 'Titel',
							max: 60,
						},
						{
							kind: 'textarea',
							path: 'intro',
							label: 'Tekst',
							max: 200,
						},
						{
							kind: 'list',
							path: 'cons',
							label: 'Cons',
							noun: ['con', 'cons'],
							fields: [
								{
									kind: 'text',
									path: 'name',
									label: 'Naam',
									max: 40,
								},
								{
									kind: 'text',
									path: 'line',
									label: 'Wat we er doen',
									max: 60,
								},
								{
									kind: 'text',
									path: 'nextDate',
									label: 'Volgende datum',
									max: 40,
									hint: 'Mag leeg: dan staat er wat een con zonder datum zegt.',
								},
								{
									kind: 'image',
									path: 'media.src',
									label: 'Foto',
								},
								{
									kind: 'textarea',
									path: 'media.alt',
									label: 'Beschrijving',
									max: 120,
									hint: 'Voor wie de foto niet ziet. Mag leeg: de titel op de kaart zegt het al.',
								},
								{
									kind: 'focus',
									path: 'media.crop',
									label: 'Wat in beeld blijft',
									srcPath: 'media.src',
									hint: 'Sleep de stip naar wat in beeld moet blijven als de foto wordt bijgesneden.',
								},
								{
									kind: 'choice',
									path: 'poster.tint',
									label: 'Kleur zonder foto',
									items: [
										{
											value: 'dark',
											label: 'Plum',
										},
										{
											value: 'primary',
											label: 'Boter',
										},
										{
											value: 'green',
											label: 'Groen',
										},
										{
											value: 'orange',
											label: 'Oranje',
										},
										{
											value: 'blue',
											label: 'Blauw',
										},
									],
									defaultValue: 'dark',
								},
								{
									kind: 'image',
									path: 'poster.pictureUrl',
									label: 'Amelia zonder foto',
								},
								{
									kind: 'text',
									path: 'poster.tag',
									label: 'Label zonder foto',
									max: 30,
								},
							],
						},
					],
				},
			],
		},
		{
			title: 'Zonder datum',
			fields: [
				{
					kind: 'text',
					path: 'noDateLabel',
					label: 'Wat een con zonder datum zegt',
					max: 40,
				},
			],
		},
	],
};
