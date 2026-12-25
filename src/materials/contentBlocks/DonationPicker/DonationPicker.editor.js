// What the page editor knows about the DonationPicker block ("Donatiekiezer"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const donationPickerEditor: BlockEditor = {
	label: 'Donatiekiezer',
	group: 'forms',
	startProps: {
		label: 'Steun DAC',
		title: 'Eén keer geven, als je wilt.',
		intro: 'Onze bots, de visitekaartjes, de site en prijzen voor evenementen kosten ons veel geld. Met een donatie maak je DAC mooier voor iedereen, en krijg je er zelf iets voor terug in de server.',
		card: {
			label: 'Extra',
			title: 'Je kaart glimt mee',
			text: 'Met de rand van je niveau.',
			name: 'Name Surname',
			handle: '@name.surname',
			favoriteAnime: 'Frieren: Beyond Journey’s End',
			visits: 3,
			dragHint: 'Sleep om je kaart te draaien',
		},
		note: 'Eenmalig, via Ko-fi.',
		help: {
			title: 'Liever tijd dan geld?',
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
					max: 240,
				},
			],
		},
		{
			title: 'Voorbeeldkaart',
			fields: [
				{
					kind: 'text',
					path: 'card.label',
					label: 'Woord boven de titel',
					max: 20,
				},
				{
					kind: 'text',
					path: 'card.title',
					label: 'Titel van het vak',
					max: 40,
				},
				{
					kind: 'text',
					path: 'card.text',
					label: 'Regel onder de titel',
					max: 80,
				},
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
			title: 'Onder de knop',
			fields: [
				{
					kind: 'textarea',
					path: 'note',
					label: 'Regel over geven',
					max: 240,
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
					label: 'Link',
					max: 30,
				},
			],
		},
	],
};
