// Storybook stories for MessageInbox: the inbox of "Berichten › Formulieren" with three forms in the inbox, one of them
// not read yet, and one in the archive, the first one open beside the list (Default). Mock Service Worker answers the
// closing that the answer field of the open form shows.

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
		layout: 'padded',
		dashboard: true,
		msw: [
			http.get('*/rest/v1/mail_closings', () => HttpResponse.json(MAIL_CLOSINGS)),
		],
		docs: {
			description: {
				component: 'The inbox of "Berichten › Formulieren" and "Berichten › Mail": the views (the inbox, the inbox per topic, and the archive) with their counts and a search above the list, and the open conversation beside it. On a phone and a tablet the list and the open conversation are each the whole page: ?id= in the address says which one is open (`hasOpen`).',
			},
		},
	},
	args: {
		filters: {
			items: [
				{
					value: 'inbox',
					label: 'Alle',
					count: 3,
				},
				{
					value: 'help_mee',
					label: 'Help mee',
					count: 1,
				},
				{
					value: 'partners',
					label: 'Partners',
					count: 1,
				},
				{
					value: 'contact',
					label: 'Contact',
					count: 1,
				},
				{
					value: 'cons',
					label: 'Cons',
					count: 0,
				},
				{
					value: 'pers',
					label: 'Pers',
					count: 0,
				},
				{
					value: 'archive',
					label: 'Archief',
					count: 1,
				},
			],
			value: 'inbox',
			ariaLabel: 'Welke formulieren',
			onValueChange: fn(),
		},
		search: {
			value: '',
			placeholder: 'Zoek in berichten',
			ariaLabel: 'Zoek in de formulieren op naam, e-mail, onderwerp of tekst',
			onValueChange: fn(),
		},
		emptyText: 'Hier staat nog geen formulier.',
		items: [
			{
				id: 31,
				sender: 'Name Surname',
				at: '2026-12-10T11:40:00Z',
				title: 'Helpen bij de stand',
				topic: 'help_mee',
				preview: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
				isNew: true,
			},
			{
				id: 30,
				sender: 'Second Name',
				at: '2026-12-08T09:50:00Z',
				title: 'Samenwerking voor een meetup',
				topic: 'partners',
				preview: 'Wij organiseren in maart een anime-avond en zoeken een community om mee samen te werken.',
				isNew: false,
			},
			{
				id: 28,
				sender: 'Fourth Name',
				at: '2026-12-02T14:15:00Z',
				title: 'Vraag over lid worden',
				topic: 'contact',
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
			topic: 'help_mee',
			place: 'Formulier op /help-mee',
			title: 'Helpen bij de stand',
			contactName: 'Name Surname',
			contactAddress: 'naam@example.com',
			mailboxAddress: 'contact@dutchanimecommunity.nl',
			action: {
				value: 'Archiveren',
				icon: 'archive',
				variant: 'outline',
				onClick: fn(),
			},
			menuLabel: 'Meer acties voor het bericht van Name Surname',
			menuItems: [
				{
					label: 'Markeren als ongelezen',
					icon: 'mail',
					onClick: fn(),
				},
				{
					label: 'Verwijderen',
					icon: 'trash',
					isDanger: true,
					onClick: fn(),
				},
			],
			items: [
				{
					key: 'form',
					author: 'Name Surname',
					at: '2026-12-10T11:40:00Z',
					text: 'Ik wil graag een dag meehelpen bij de stand. Op zaterdag kan ik de hele dag.',
					state: 'received',
					via: 'via het formulier',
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
					],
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
