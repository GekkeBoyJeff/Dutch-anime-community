// What the page editor knows about the FaqList block ("Vragen"): its group in "Blok toevoegen", the props a new block
// starts with, and the fields an editor may change. It sits beside the block, so its props and its fields change
// together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const faqListEditor: BlockEditor = {
	label: 'Vragen',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Vragen',
			title: 'Vragen.',
			intro: 'Staat je vraag er niet bij? Maak een ticket in #contact-staff op Discord, dan antwoordt iemand van het team.',
			link: {
				value: 'Naar #contact-staff op Discord',
				url: 'https://discord.gg/dutchanimecommunity',
			},
		},
		items: [
			{
				id: 'conticket',
				title: 'Moet ik een conticket hebben?',
				text: 'Ja, de stand en de events zijn op de con. Het ticket koop je zelf bij de con.',
			},
			{
				id: 'dac-meet',
				title: 'Hoe laat is de DAC Meet?',
				text: 'Dat verschilt per con. De tijd staat bij de con in de agenda, en we zetten het op de dag ook in Discord.',
			},
			{
				id: 'helpen',
				title: 'Kan ik helpen op de stand?',
				text: 'Ja. Op Help mee staat wat er open staat, ook op de stand.',
			},
			{
				id: 'spullen',
				title: 'Mag ik mijn spullen bij de stand laten?',
				text: 'Liever niet: de stand heeft weinig ruimte en we kunnen niet op je spullen letten. Een kluisje van de con is veiliger.',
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
				{
					kind: 'link',
					path: 'heading.link',
					label: 'Link onder de intro',
					max: 30,
					hint: 'Waar je een andere vraag stelt. Mag leeg.',
				},
			],
		},
		{
			title: 'Vragen',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Vragen',
					noun: ['vraag', 'vragen'],
					fields: [
						{
							kind: 'text',
							path: 'title',
							label: 'Vraag',
							max: 90,
						},
						{
							kind: 'textarea',
							path: 'text',
							label: 'Antwoord',
							max: 400,
						},
					],
				},
			],
		},
	],
};
