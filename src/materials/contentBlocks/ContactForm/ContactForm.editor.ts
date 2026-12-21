// What the page editor knows about the ContactForm block ("Contactformulier"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const contactFormEditor: BlockEditor = {
	label: 'Contactformulier',
	group: 'forms',
	startProps: {
		heading: {
			label: 'Contact',
			title: 'Stuur ons een bericht.',
			intro: 'Voor vragen, cons, partners en pers: alles wat niet op Discord past. We antwoorden binnen een paar dagen.',
		},
		form: {
			fields: [
				{
					kind: 'text',
					name: 'name',
					label: 'Naam',
					placeholder: 'Je naam',
					required: true,
				},
				{
					kind: 'email',
					name: 'email',
					label: 'E-mail',
					placeholder: 'jij@voorbeeld.nl',
					required: true,
				},
				{
					kind: 'text',
					name: 'discord_handle',
					label: 'Discord-naam',
					placeholder: '@naam',
					maxLength: 33,
				},
				{
					kind: 'select',
					name: 'topic',
					label: 'Waar gaat het over?',
					items: [
						{
							value: 'contact',
							label: 'Een vraag',
						},
						{
							value: 'cons',
							label: 'Cons',
						},
						{
							value: 'partners',
							label: 'Partners',
						},
						{
							value: 'pers',
							label: 'Pers en media',
						},
						{
							value: 'help_mee',
							label: 'Help mee',
						},
					],
					defaultValue: 'contact',
				},
				{
					kind: 'text',
					name: 'subject',
					label: 'Onderwerp',
					placeholder: 'In een paar woorden',
					required: true,
					maxLength: 200,
					isWide: true,
				},
				{
					kind: 'message',
					name: 'message',
					label: 'Je bericht',
					placeholder: 'Waar kunnen we je mee helpen?',
					required: true,
				},
			],
			note: 'We gebruiken je gegevens alleen om je te antwoorden. Meer in de <a href="/privacy/">privacyverklaring</a>.',
			submit: 'Verstuur',
		},
		items: [
			{
				label: 'Over Discord of je account',
				value: 'Maak een ticket in #contact-staff',
				note: 'Het snelst. Een yakuza helpt je, meestal dezelfde dag.',
			},
			{
				label: 'Pers en media',
				value: 'contact@dutchanimecommunity.nl',
				url: 'mailto:contact@dutchanimecommunity.nl',
				note: 'Logo en foto’s staan op de contactpagina.',
			},
			{
				label: 'Cons en partners',
				value: 'contact@dutchanimecommunity.nl',
				url: 'mailto:contact@dutchanimecommunity.nl',
				note: 'Een stand, de DAC Meet of een quiz op jouw event.',
			},
			{
				label: 'Iets melden',
				value: 'Met een ticket in #contact-staff op Discord',
				note: 'Alleen het team ziet je melding.',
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
			title: 'Formulier',
			fields: [
				{
					kind: 'text',
					path: 'form.name',
					label: 'Naam van het formulier',
					max: 80,
					hint: 'Alleen voor Berichten: zo herken je het formulier, ook als het verhuist. De bezoeker ziet hem niet.',
				},
				{
					kind: 'list',
					path: 'form.fields',
					label: 'Velden',
					noun: ['veld', 'velden'],
					fields: [
						{
							kind: 'text',
							path: 'label',
							label: 'Naam boven het veld',
							max: 40,
						},
						{
							kind: 'text',
							path: 'placeholder',
							label: 'Grijze tekst in het lege veld',
							max: 60,
						},
						{
							kind: 'list',
							path: 'items',
							label: 'Keuzes',
							noun: ['keuze', 'keuzes'],
							fields: [
								{
									kind: 'text',
									path: 'label',
									label: 'Keuze',
									max: 40,
								},
							],
							isFixed: true,
							onlyFor: {
								path: 'kind',
								values: ['select'],
							},
						},
						{
							kind: 'choice',
							path: 'defaultValue',
							label: 'Vooraf gekozen',
							items: [
								{
									value: '',
									label: 'Niets',
								},
							],
							itemsPath: 'items',
							isDropdown: true,
							onlyFor: {
								path: 'kind',
								values: ['select'],
							},
						},
					],
					isFixed: true,
				},
				{
					kind: 'textarea',
					path: 'form.note',
					label: 'Regel onder de velden',
					max: 200,
					hint: 'Over wat er met de gegevens gebeurt. Een link mag: <a href="/privacy">privacyverklaring</a>.',
				},
				{
					kind: 'text',
					path: 'form.submit',
					label: 'Tekst op de knop',
					max: 30,
				},
			],
		},
		{
			title: 'Andere manieren',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Andere manieren',
					noun: ['manier', 'manieren'],
					fields: [
						{
							kind: 'text',
							path: 'label',
							label: 'Waarvoor',
							max: 40,
						},
						{
							kind: 'text',
							path: 'value',
							label: 'Hoe',
							max: 60,
						},
						{
							kind: 'address',
							path: 'url',
							label: 'Naar',
							hint: 'Mag leeg. Een e-mailadres als mailto:contact@dutchanimecommunity.nl.',
						},
						{
							kind: 'textarea',
							path: 'note',
							label: 'Regel eronder',
							max: 120,
						},
					],
				},
			],
		},
	],
};
