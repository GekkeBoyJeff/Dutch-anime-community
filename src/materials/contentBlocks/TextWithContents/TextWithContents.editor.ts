// What the page editor knows about the TextWithContents block ("Tekst met inhoudsopgave"): its group in "Blok
// toevoegen", the props a new block starts with, and the fields an editor may change. It sits beside the block, so its
// props and its fields change together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const textWithContentsEditor: BlockEditor = {
	label: 'Tekst met inhoudsopgave',
	group: 'text',
	startProps: {
		heading: {
			label: 'Privacy',
			title: 'Wat we van je bewaren.',
			intro: 'Zo weinig mogelijk, en alleen wat nodig is voor je kaart, events en een veilige community.',
		},
		contentsLabel: 'Op deze pagina',
		updated: 'Bijgewerkt op 1 november 2026',
		items: [
			{
				id: 'wat-we-bewaren',
				title: 'Wat we bewaren',
				text: '<p>Als je inlogt met Discord bewaren we je Discord-naam, je avatar en je rol. Wat je zelf invult op je profiel bewaren we ook.</p><ul><li>Je naam en je favoriete anime, voor je kaart</li><li>Hoe vaak je bij de DAC-stand was</li><li>Je aanmeldingen voor events</li></ul>',
			},
			{
				id: 'waarom',
				title: 'Waarom',
				text: 'Om je kaart te maken, je aan te melden voor events en de community veilig te houden. We verkopen niets en we tonen geen advertenties van anderen op basis van jouw gegevens.',
			},
			{
				id: 'cookies',
				title: 'Cookies',
				text: 'We gebruiken alleen de cookies die nodig zijn om ingelogd te blijven. Geen trackers en geen advertentiecookies.',
			},
			{
				id: 'contact',
				title: 'Contact',
				text: 'Vragen over je gegevens? Maak een ticket in #contact-staff op Discord of mail <a href="mailto:contact@dutchanimecommunity.nl">contact@dutchanimecommunity.nl</a>.',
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
			title: 'Tekst',
			fields: [
				{
					kind: 'text',
					path: 'contentsLabel',
					label: 'Boven de inhoud',
					max: 30,
				},
				{
					kind: 'text',
					path: 'updated',
					label: 'Wanneer bijgewerkt',
					max: 40,
				},
			],
		},
		{
			title: 'Delen',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Delen',
					noun: ['deel', 'delen'],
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
							max: 1200,
							hint: 'Eenvoudige HTML mag: <p>, <ul><li>, <a href="mailto:…">.',
						},
						{
							kind: 'anchor',
							path: 'id',
							label: 'Anker',
							hint: 'Waar de inhoudsopgave en een link naar dit deel heen springen, zoals /privacy#cookies. De link Cookies in de footer gaat naar #cookies.',
							isRequired: true,
						},
					],
				},
			],
		},
	],
};
