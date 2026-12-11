// Storybook stories for TicketRows: three closed Discord tickets as "Leden › Tickets" and a dossier list them, one with
// more people than the faces it shows and one without who closed it (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TicketRows from './TicketRows';

const meta: Meta<typeof TicketRows> = {
	title: 'Dashboard/Members/TicketRows',
	component: TicketRows,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The closed Discord tickets as a table: the number and what it was about, the faces of who was in it, and when and by whom it was closed. The number links to the ticket.',
			},
		},
	},
	args: {
		items: [
			{
				id: 415,
				number: 'ticket-0415',
				subject: 'Vraag over de ledenkaart',
				closedAt: '2026-12-08T16:20:00Z',
				closedByName: 'Second Member',
				people: [
					{ name: 'Second Member' },
					{ name: 'Fifth Member' },
				],
			},
			{
				id: 412,
				number: 'ticket-0412',
				subject: 'Spoilers in #anime-talk',
				closedAt: '2026-11-10T21:40:00Z',
				closedByName: 'Name Surname',
				people: [
					{ name: 'Name Surname' },
					{ name: 'Third Member' },
					{ name: 'Fourth Member' },
					{ name: 'Second Member' },
				],
			},
			{
				id: 388,
				number: 'ticket-0388',
				subject: 'Vraag over de meetup in Utrecht',
				closedAt: '2026-09-18T14:05:00Z',
				people: [
					{ name: 'Third Member' },
				],
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof TicketRows>;

export const Default: Story = {};
