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
			intro: 'Dertien huisregels voor Discord, meetups en de stand. Ze gelden voor iedereen, ook voor het team. We praten Nederlands met elkaar, en wie de rol yakuza heeft, is moderator.',
		},
		items: [
			{
				title: 'Wees respectvol',
				text: 'Behandel iedereen gelijk en met respect: in de tekstkanalen, in voice en op de meets.',
			},
			{
				title: 'Luister naar het team',
				text: 'Het team is er om iedereen te helpen. Blijf respectvol, ook als je het ergens niet mee eens bent.',
			},
			{
				title: 'Geen discriminatie',
				text: 'Niet om iemands afkomst, nationaliteit, seksualiteit of geloof, en ook niet om iets anders.',
			},
			{
				title: 'Geen intimidatie',
				text: 'Geen seksuele intimidatie en geen pesten, en moedig het ook niet aan.',
			},
			{
				title: 'Geen ongepaste content',
				text: 'Geen naakt, porno, (zelf)moord, gore, horror of screamers, ook niet in je naam, profielfoto of status. Volwassen onderwerpen, zoals drugs en seks, alleen in #general21﹢, en netjes.',
			},
			{
				title: 'Alles in het goede kanaal',
				text: 'Memes in #memes, selfies in #selfies, enzovoort. Een spoiler zet je achter een spoilertag.',
			},
			{
				title: 'Geen spam',
				text: 'Geen harde of vervelende geluiden in voice en geen vc-hoppen. Ook geen spam met mentions, tekens, stickers, plaatjes of berichten.',
			},
			{
				title: 'Geen heksenjacht',
				text: 'Iemand achtervolgen of met een groep tegen iemand keren is streng verboden.',
			},
			{
				title: 'Let op je taal',
				text: 'Houd schelden tot een minimum. Kanker als krachtterm en het N-woord zijn in elke vorm verboden.',
			},
			{
				title: 'Respecteer elkaars DM',
				text: 'Kijk naar iemands DM-rol (open, closed of ask) en houd je eraan. Ongewenst gedrag in een DM tolereren we niet.',
			},
			{
				title: 'Geen catfishing',
				text: 'Doe je niet voor als iemand anders. Een foto van een ander plaats je alleen met toestemming.',
			},
			{
				title: 'Geen reclame',
				text: 'Geen reclame voor andere Discord-servers, winkels of donaties. Een eigen advertentie mag in #zelf-promotie.',
			},
			{
				title: 'Eén account per persoon',
				text: 'Je hebt maar één Discord-account in de server. Een tweede account is meteen een ban.',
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
