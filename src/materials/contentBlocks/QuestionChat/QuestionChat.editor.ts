// What the page editor knows about the QuestionChat block ("Vragen als chat"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import { HEADING_FIELDS } from '@/materials/components/SectionHead/SectionHead.editor';
import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const questionChatEditor: BlockEditor = {
	label: 'Vragen als chat',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Waar we voor staan',
			title: 'Vraag het maar.',
			intro: 'Wat nieuwe leden ons het vaakst vragen. Het antwoord geldt altijd: op Discord, op meetups en op de stand.',
		},
		channel: 'welkom',
		media: {
			src: '/media/amelia-gluurt.webp',
			alt: '',
		},
		bot: {
			name: 'Amelia',
			avatar: { src: '/media/amelia-gluurt.webp' },
		},
		items: [
			{
				name: 'Noor',
				time: '19:42',
				title: 'Kost het iets om lid te worden?',
				text: 'Nee, lid zijn is <strong>gratis</strong>. Wie wil, steunt DAC één keer, als het uitkomt.',
			},
			{
				name: 'Mika',
				time: '19:44',
				title: 'Wie organiseert al die meetups eigenlijk?',
				text: '<strong>Vrijwilligers</strong>, naast school of werk. Niemand krijgt geld van DAC.',
			},
			{
				name: 'Lotte',
				time: '19:47',
				title: 'Ik ken hier nog niemand. Is dat raar?',
				text: 'Nee, <strong>iedereen is welkom</strong>. Op een meetup vangt de host je op.',
			},
			{
				name: 'Sem',
				time: '19:51',
				title: 'En als iemand vervelend doet?',
				text: 'Dan meld je het. Het moet hier <strong>veilig</strong> zijn: dertien huisregels, voor iedereen.',
			},
		],
		note: {
			title: 'Staat je vraag er niet bij?',
			text: 'Maak een ticket in #contact-staff op Discord. Iemand van het team antwoordt.',
			action: {
				value: 'Naar #contact-staff',
				url: 'https://discord.gg/dutchanimecommunity',
			},
		},
	},
	sections: [
		{
			title: 'Kop',
			fields: HEADING_FIELDS,
		},
		{
			title: 'Chat',
			text: 'Het plaatje op de rand is Amelia die over de chat kijkt. Haal het weg als de kop van de pagina haar al heeft.',
			fields: [
				{
					kind: 'text',
					path: 'channel',
					label: 'Kanaal',
					max: 30,
					hint: 'Zonder #, zoals welkom.',
				},
				{
					kind: 'image',
					path: 'media.src',
					label: 'Plaatje op de rand',
				},
				{
					kind: 'text',
					path: 'bot.name',
					label: 'Wie antwoordt',
					max: 30,
				},
				{
					kind: 'image',
					path: 'bot.avatar.src',
					label: 'Gezicht van wie antwoordt',
				},
				{
					kind: 'list',
					path: 'items',
					label: 'Vragen',
					noun: ['vraag', 'vragen'],
					linePath: 'title',
					fields: [
						{
							kind: 'text',
							path: 'name',
							label: 'Wie vraagt',
							max: 30,
						},
						{
							kind: 'text',
							path: 'time',
							label: 'Tijd',
							max: 5,
							hint: 'Mag leeg. Zoals 19:42.',
						},
						{
							kind: 'textarea',
							path: 'title',
							label: 'Vraag',
							max: 120,
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Antwoord',
							max: 200,
							hint: 'Vet mag: <strong>gratis</strong>.',
						},
					],
				},
			],
		},
		{
			title: 'Onder de kop',
			text: 'Waar je vraagt wat er niet bij staat. Zonder titel staat er niets.',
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
					max: 30,
				},
			],
		},
	],
};
