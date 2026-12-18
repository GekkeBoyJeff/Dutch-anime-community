// What the page editor knows about the StatusTable block ("Tabel met status"): its group in "Blok toevoegen", the props
// a new block starts with, and the fields an editor may change. It sits beside the block, so its props and its fields
// change together.

import type { BlockEditor } from '@/modules/content/lib/blockEditor';

export const statusTableEditor: BlockEditor = {
	label: 'Tabel met status',
	group: 'lists',
	startProps: {
		heading: {
			label: 'Help mee',
			title: 'Wat er nu open staat.',
			intro: 'Soms zoeken we vrijwilligers voor de stand, events of de site. Hier zie je wat er nu open staat. Rollen in de moderatie worden gevraagd, niet aangevraagd.',
		},
		headings: {
			team: 'Team',
			task: 'Wat je doet',
			status: 'Nu',
		},
		items: [
			{
				team: 'Standcrew',
				subtitle: 'Op de stand bij een con',
				task: 'Mensen opvangen, de fotobooth, de DAC Meet. Een shift duurt een paar uur.',
				isOpen: true,
				status: 'Open voor Dutch Comic Con',
				action: {
					value: 'Geef je op',
					url: '/contact/',
				},
			},
			{
				team: 'Events',
				subtitle: 'Meetups en online events',
				task: 'Een middag of avond bedenken en hosten, samen met een eventmanager.',
				isOpen: true,
				status: 'Open',
				action: {
					value: 'Geef je op',
					url: '/contact/',
				},
			},
			{
				team: 'Moderatie',
				subtitle: 'Yakuza op Discord',
				task: 'De leiding vraagt zelf mensen als er plek is. Je kunt het niet aanvragen.',
				isOpen: false,
				status: 'Nu niet open',
			},
			{
				team: 'Website',
				subtitle: 'De site en het dashboard',
				task: 'Bouwen aan de site, met Next.js en Supabase. Ervaring helpt.',
				isOpen: false,
				status: 'Nu niet open',
				action: {
					value: 'Laat het weten',
					url: '/contact/',
				},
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
			title: 'Boven de kolommen',
			fields: [
				{
					kind: 'text',
					path: 'headings.team',
					label: 'Boven de teams',
					max: 20,
				},
				{
					kind: 'text',
					path: 'headings.task',
					label: 'Boven wat je doet',
					max: 20,
				},
				{
					kind: 'text',
					path: 'headings.status',
					label: 'Boven het label',
					max: 20,
				},
			],
		},
		{
			title: 'Teams',
			fields: [
				{
					kind: 'list',
					path: 'items',
					label: 'Teams',
					noun: ['team', 'teams'],
					fields: [
						{
							kind: 'text',
							path: 'team',
							label: 'Team',
							max: 30,
						},
						{
							kind: 'text',
							path: 'subtitle',
							label: 'Regel onder de naam',
							max: 40,
						},
						{
							kind: 'textarea',
							path: 'task',
							label: 'Wat je doet',
							max: 160,
						},
						{
							kind: 'toggle',
							path: 'isOpen',
							label: 'Neemt nu mensen aan',
							hint: 'Groen label',
						},
						{
							kind: 'text',
							path: 'status',
							label: 'Woorden in het label',
							max: 30,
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
	],
};
