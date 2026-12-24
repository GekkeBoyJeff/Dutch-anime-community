import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { http, HttpResponse } from 'msw/http';
import { fn } from 'storybook/test';

import MessageInbox from './MessageInbox';

// DAC's closing, which goes under the answers of member 1, the story dashboard, as the closings table gives it.
const MAIL_CLOSINGS = [
	{
		member_id: null,
		body: '<p>Groetjes,<br>{name}<br>Dutch Anime Community<br><a href="https://dutchanimecommunity.nl">dutchanimecommunity.nl</a></p>',
		is_used: true,
	},
];

const meta: Meta<typeof MessageInbox> = {
	title: 'Dashboard/Messages/MessageInbox',
	component: MessageInbox,
	parameters: {
		dashboard: true,
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json(MAIL_CLOSINGS)),
			http.post('*/rest/v1/rpc/list_mailbox_holders', () => HttpResponse.json([])),
		],
	},
	args: {
		filter: {
			open: false,
			onOpenChange: fn(),
			sections: [
				{
					heading: 'Onderwerp',
					items: [
						{
							value: 'topic-help_mee',
							label: 'Help mee',
							detail: '1',
						},
						{
							value: 'topic-partners',
							label: 'Partners',
							detail: '1',
						},
						{
							value: 'topic-contact',
							label: 'Contact',
							detail: '1',
						},
					],
				},
			],
			value: [],
			onValueChange: fn(),
			searchPlaceholder: 'Zoek een onderwerp',
			resultCount: 3,
		},
		archive: {
			count: 1,
			open: false,
			onOpenChange: fn(),
		},
		empty: {
			amelia: 'waving',
			title: 'De inbox is leeg',
			text: 'Nieuwe formulieren van de site komen hier binnen. Je krijgt een melding bij de bel.',
			action: {
				value: 'Naar het archief',
				icon: 'archive',
				variant: 'outline',
				onClick: fn(),
			},
		},
		items: [
			{
				id: 31,
				sender: 'Name Surname',
				at: '2026-12-10T11:40:00Z',
				title: 'Helpen bij de stand',
				preview: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
				isNew: true,
			},
			{
				id: 30,
				sender: 'Second Name',
				at: '2026-12-08T09:50:00Z',
				title: 'Samenwerking voor een meetup',
				preview: 'Wij organiseren in maart een anime-avond en zoeken een community om mee samen te werken.',
				isNew: false,
			},
			{
				id: 28,
				sender: 'Fourth Name',
				at: '2026-12-02T14:15:00Z',
				title: 'Vraag over lid worden',
				preview: 'Moet ik lid zijn van de Discord om naar een meetup te komen?',
				isNew: false,
			},
		],
		openId: 31,
		hasOpen: false,
		pageUrl: '/dashboard/berichten/',
		conversation: {
			back: {
				value: 'Formulieren',
				url: '/dashboard/berichten/',
			},
			title: 'Helpen bij de stand',
			contactName: 'Name Surname',
			contactAddress: 'naam@example.com',
			isArchived: false,
			isPending: false,
			onChange: fn(),
			onDelete: fn(),
			menuLabel: 'Meer acties voor het bericht van Name Surname',
			items: [
				{
					key: 'form',
					author: 'Name Surname',
					at: '2026-12-10T11:40:00Z',
					text: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
					state: 'received',
					form: {
						name: 'Help mee',
						page: '/help-mee',
						facts: [
							{
								label: 'Naam',
								value: 'Name Surname',
							},
							{
								label: 'Leeftijd',
								value: '19',
							},
							{
								label: 'Welke dagen',
								value: 'Zaterdag',
							},
							{
								label: 'Bericht',
								value: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
							},
						],
					},
				},
			],
			target: {
				kind: 'form',
				id: 31,
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof MessageInbox>;

export const Default: Story = {};

export const Narrowed: Story = {
	args: {
		filter: undefined,
		archive: undefined,
		summary: {
			icon: 'building',
			title: 'Voorbeeldcon',
			text: 'organisatie@ en planning@example.com',
			action: {
				value: 'Mail sturen',
				icon: 'edit',
				onClick: fn(),
			},
		},
		caption: '3 mails, ook uit Archief',
	},
};
