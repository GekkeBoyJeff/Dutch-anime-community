// What the page editor knows about the DonationPicker block ("Donatiekiezer"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import type { BlockEditor } from '@/lib/blockEditor';

export const donationPickerEditor: BlockEditor = {
	label: 'Donatiekiezer',
	group: 'Formulieren',
	startProps: {
		label: 'Steun DAC',
		title: 'Eén keer geven, als je wilt.',
		intro: 'DAC is gratis en wordt gerund door vrijwilligers. Met een donatie betalen we de stand, de reizen, meetups en de server. Je kaart krijgt er een metalen rand voor terug.',
		card: {
			rank: 'member',
			rankLabel: 'Lid',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 3,
			cardToken: 'dac-demo-7f3k9q2m',
		},
		picker: {
			title: 'Kies een bedrag',
			items: [
				{
					tier: 'shatei',
					name: 'Shatei',
					amount: 5,
					benefits: [
						'Een zilveren rand op je kaart',
						'Je naam op de Thank you-pagina, als je wilt',
						'Je helpt de stand, meetups en de server',
					],
				},
				{
					tier: 'kaikei',
					name: 'Kaikei',
					amount: 7.5,
					benefits: [
						'Een gouden rand en glans op je kaart',
						'Je naam op de Thank you-pagina, als je wilt',
						'Je helpt de stand, meetups en de server',
					],
				},
				{
					tier: 'kyoudai',
					name: 'Kyoudai',
					amount: 12.5,
					benefits: [
						'Een opalen rand op je kaart',
						'Een eigen command, dat Amelia uitvoert',
						'Je naam op de Thank you-pagina, als je wilt',
						'Je helpt de stand, meetups en de server',
					],
				},
			],
			ownBenefits: [
				'Je naam op de Thank you-pagina, als je wilt',
				'Je helpt de stand, meetups en de server',
			],
			minimumLabel: 'vanaf €1',
			url: 'https://ko-fi.com/dutchanimecommunity',
			note: 'Je rondt het af op Ko-fi. Je naam en tier zetten we daarna zelf op je kaart.',
			footnote: 'Eenmalig. Geen abonnement, je zit nergens aan vast.',
		},
		help: {
			title: 'Liever tijd dan geld?',
			text: 'Help op de stand of bij een meetup, als er plek is.',
			action: {
				value: 'Help mee',
				url: '/help-mee/',
			},
		},
	},
	sections: [
		{
			title: 'Kop',
			fields: [
				{
					kind: 'text',
					path: 'label',
					label: 'Woord boven de titel',
					max: 30,
					hint: 'Meestal het woord uit het menu.',
				},
				{
					kind: 'text',
					path: 'title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'textarea',
					path: 'intro',
					label: 'Intro',
					max: 200,
				},
			],
		},
		{
			title: 'Voorbeeldkaart',
			fields: [
				{
					kind: 'text',
					path: 'card.name',
					label: 'Naam',
					max: 40,
				},
				{
					kind: 'text',
					path: 'card.handle',
					label: 'Discord-naam',
					max: 40,
				},
				{
					kind: 'text',
					path: 'card.favoriteAnime',
					label: 'Favoriete anime',
					max: 60,
				},
				{
					kind: 'number',
					path: 'card.visits',
					label: 'Teller',
					min: 0,
					max: 999,
					hint: 'Hoe vaak de kaart bij de stand is gescand.',
				},
				{
					kind: 'text',
					path: 'card.dragHint',
					label: 'Regel onder de kaart',
					max: 60,
				},
				{
					kind: 'text',
					path: 'card.backHint',
					label: 'Regel als de achterkant te zien is',
					max: 60,
				},
			],
		},
		{
			title: 'Kiezer',
			fields: [
				{
					kind: 'text',
					path: 'picker.title',
					label: 'Vraag boven de bedragen',
					max: 40,
				},
				{
					kind: 'list',
					path: 'picker.items',
					label: 'Bedragen',
					noun: ['bedrag', 'bedragen'],
					fields: [
						{
							kind: 'text',
							path: 'name',
							label: 'Naam',
							max: 40,
						},
						{
							kind: 'number',
							path: 'amount',
							label: 'Bedrag',
							min: 1,
							max: 1000,
							step: 0.5,
							isEuros: true,
						},
						{
							kind: 'lines',
							path: 'benefits',
							label: 'Wat je krijgt',
							noun: ['regel', 'regels'],
							max: 60,
						},
					],
					isFixed: true,
				},
				{
					kind: 'lines',
					path: 'picker.ownBenefits',
					label: 'Wat je krijgt bij een eigen bedrag',
					noun: ['regel', 'regels'],
					max: 60,
				},
				{
					kind: 'text',
					path: 'picker.minimumLabel',
					label: 'Naast je eigen bedrag',
					max: 20,
					hint: 'Het kleinste bedrag dat Ko-fi neemt: vanaf €1.',
				},
				{
					kind: 'address',
					path: 'picker.url',
					label: 'De pagina op Ko-fi',
					hint: 'Waar de knop heen gaat.',
				},
				{
					kind: 'textarea',
					path: 'picker.note',
					label: 'Boven de knop',
					max: 160,
				},
				{
					kind: 'text',
					path: 'picker.footnote',
					label: 'Onder de knop',
					max: 80,
				},
			],
		},
		{
			title: 'Liever tijd dan geld?',
			fields: [
				{
					kind: 'text',
					path: 'help.title',
					label: 'Titel',
					max: 60,
				},
				{
					kind: 'textarea',
					path: 'help.text',
					label: 'Tekst',
					max: 200,
				},
				{
					kind: 'link',
					path: 'help.action',
					label: 'Knop',
					max: 30,
				},
			],
		},
	],
};
