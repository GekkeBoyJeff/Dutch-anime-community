// What the page editor knows about the NumberedList block ("Genummerde lijst"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const numberedListEditor: BlockEditor = {
	label: 'Genummerde lijst',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Regels en veiligheid',
			title: 'Iedereen moet zich hier veilig voelen.',
			intro: 'Acht huisregels voor Discord, meetups en de stand. Ze gelden voor iedereen, ook voor het team.',
		},
		items: [
			{
				title: 'Wees aardig',
				text: 'Geen gescheld, pesten of buitensluiten. Ook niet als grap.',
			},
			{
				title: 'Alles in het goede kanaal',
				text: 'Spoilers in de spoilerkanalen, met een spoilertag.',
			},
			{
				title: 'Geen NSFW',
				text: 'Ook niet in DM’s met mensen die je via DAC kent.',
			},
			{
				title: 'Geen reclame',
				text: 'Eigen werk delen mag in #showcase, verkopen niet.',
			},
			{
				title: 'Respecteer grenzen',
				text: 'Nee is nee, ook op een meetup of op de con.',
			},
			{
				title: 'Deel geen gegevens',
				text: 'Niet van jezelf en niet van een ander.',
			},
			{
				title: 'Luister naar het team',
				text: 'Een yakuza of de leiding mag je vragen te stoppen.',
			},
			{
				title: 'Twijfel? Vraag het',
				text: 'Maak een ticket in #contact-staff, of meld het in #melden.',
			},
		],
	},
	sections: [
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
					hint: 'Eén zin, met een punt.',
				},
				{
					kind: 'textarea',
					path: 'heading.intro',
					label: 'Intro',
					max: 200,
				},
			],
		},
		{
			title: 'Lijst',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Lijst',
					noun: ['punt', 'punten'],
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
							label: 'Uitleg',
							max: 200,
						},
					],
				},
			],
		},
	],
};
