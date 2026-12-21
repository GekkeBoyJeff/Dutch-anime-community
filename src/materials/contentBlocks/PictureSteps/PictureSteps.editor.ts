// What the page editor knows about the PictureSteps block ("Stappen met plaatjes"): its group in "Blok toevoegen", the
// props a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its
// fields change together.

import { ANCHOR_SECTION } from '@/materials/basics/Section/Section.editor';
import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const pictureStepsEditor: BlockEditor = {
	label: 'Stappen met plaatjes',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Zo word je lid',
			title: 'In vier stappen.',
			intro: 'Het kost niets en je zit nergens aan vast. Je moet wel 16 of ouder zijn, met een Discord-account van minstens een dag oud.',
		},
		items: [
			{
				picture: {
					step: 'invite',
					server: 'Dutch Anime Community',
					online: '1.000+ online',
					members: '4.500+ leden',
					button: 'Lid worden',
				},
				title: 'Kom op Discord',
				text: 'Daar gebeurt het meeste. Je hebt alleen een Discord-account nodig.',
			},
			{
				picture: {
					step: 'rules',
					channel: '# regels',
					rules: ['Wees respectvol.', 'Alles in het goede kanaal.'],
					agreement: 'Ik heb de regels gelezen',
					question: 'Kies je rollen',
					roles: [
						{
							name: 'Con News',
							isPicked: true,
						},
						{
							name: 'IRL Events',
							isPicked: true,
						},
						{
							name: 'Online Events',
							isPicked: true,
						},
						{
							name: 'Game avond',
						},
					],
				},
				title: 'Lees de regels en kies je rollen',
				text: 'Kies in #manage-rollen je leeftijdsrol en stuur een bericht in #lobby. Een supporter laat je binnen. Met de andere rollen kies je waar je meldingen van krijgt, zoals Con News en IRL Events.',
			},
			{
				picture: {
					step: 'general',
					channel: '# general',
					messages: [
						{
							name: 'Name Surname',
							text: 'Wie gaat er zaterdag mee naar de bios?',
						},
						{
							name: 'Name Surname',
							text: 'Ik! Eerste keer, kan ik gewoon aanschuiven?',
						},
					],
				},
				title: 'Praat mee in #general',
				text: 'Daar is het het drukst. Meepraten in een ander kanaal mag ook, zoals over anime of games.',
			},
			{
				picture: {
					step: 'login',
					address: 'dutchanimecommunity.nl',
					title: 'Log in op de site',
					text: 'Met je Discord-account. Je kaart staat dan klaar.',
					button: 'Inloggen met Discord',
				},
				title: 'Log in voor je kaart',
				text: 'Log op de site in met Discord. Je kaart staat dan klaar, met je naam en je favoriete anime.',
				action: {
					value: 'Inloggen met Discord',
					url: '/login/',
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
			title: 'Stappen',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Stappen',
					noun: ['stap', 'stappen'],
					fields: [
						{
							kind: 'choice',
							path: 'picture.step',
							label: 'Plaatje',
							items: [
								{
									value: 'invite',
									label: 'Uitnodiging',
								},
								{
									value: 'rules',
									label: 'Regels',
								},
								{
									value: 'general',
									label: '#general',
								},
								{
									value: 'login',
									label: 'Inloggen',
								},
							],
							defaultValue: 'invite',
						},
						{
							kind: 'text',
							path: 'picture.server',
							label: 'Naam van de server',
							max: 40,
							onlyFor: {
								path: 'picture.step',
								values: ['invite'],
							},
						},
						{
							kind: 'text',
							path: 'picture.online',
							label: 'Hoeveel er online zijn',
							max: 20,
							onlyFor: {
								path: 'picture.step',
								values: ['invite'],
							},
						},
						{
							kind: 'text',
							path: 'picture.members',
							label: 'Hoeveel leden',
							max: 20,
							onlyFor: {
								path: 'picture.step',
								values: ['invite'],
							},
						},
						{
							kind: 'text',
							path: 'picture.button',
							label: 'Op de knop in het plaatje',
							max: 30,
							onlyFor: {
								path: 'picture.step',
								values: ['invite', 'login'],
							},
						},
						{
							kind: 'text',
							path: 'picture.channel',
							label: 'Kanaal',
							max: 20,
							onlyFor: {
								path: 'picture.step',
								values: ['rules', 'general'],
							},
						},
						{
							kind: 'lines',
							path: 'picture.rules',
							label: 'Regels in het plaatje',
							noun: ['regel', 'regels'],
							max: 40,
							onlyFor: {
								path: 'picture.step',
								values: ['rules'],
							},
						},
						{
							kind: 'text',
							path: 'picture.agreement',
							label: 'Naast het vinkje',
							max: 40,
							onlyFor: {
								path: 'picture.step',
								values: ['rules'],
							},
						},
						{
							kind: 'text',
							path: 'picture.question',
							label: 'Vraag boven de rollen',
							max: 30,
							onlyFor: {
								path: 'picture.step',
								values: ['rules'],
							},
						},
						{
							kind: 'list',
							path: 'picture.roles',
							label: 'Rollen',
							noun: ['rol', 'rollen'],
							fields: [
								{
									kind: 'text',
									path: 'name',
									label: 'Naam',
									max: 40,
								},
								{
									kind: 'toggle',
									path: 'isPicked',
									label: 'Gekozen',
									hint: 'Met een vinkje in het plaatje',
								},
							],
							onlyFor: {
								path: 'picture.step',
								values: ['rules'],
							},
						},
						{
							kind: 'list',
							path: 'picture.messages',
							label: 'Berichten',
							noun: ['bericht', 'berichten'],
							fields: [
								{
									kind: 'text',
									path: 'name',
									label: 'Van',
									max: 30,
								},
								{
									kind: 'text',
									path: 'text',
									label: 'Bericht',
									max: 80,
								},
							],
							onlyFor: {
								path: 'picture.step',
								values: ['general'],
							},
						},
						{
							kind: 'text',
							path: 'picture.address',
							label: 'Adres in de balk',
							max: 40,
							onlyFor: {
								path: 'picture.step',
								values: ['login'],
							},
						},
						{
							kind: 'text',
							path: 'picture.title',
							label: 'Titel in het plaatje',
							max: 40,
							onlyFor: {
								path: 'picture.step',
								values: ['login'],
							},
						},
						{
							kind: 'text',
							path: 'picture.text',
							label: 'Regel eronder',
							max: 80,
							onlyFor: {
								path: 'picture.step',
								values: ['login'],
							},
						},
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
							kind: 'link',
							path: 'action',
							label: 'Link',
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
