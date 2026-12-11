// Storybook stories for TicketReference: the ticket a warn or a ban is about, as the dialogs BanDialog and WarnDialog
// show it at the top (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import TicketReference from './TicketReference';

const meta: Meta<typeof TicketReference> = {
	title: 'Dashboard/Members/TicketReference',
	component: TicketReference,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The ticket a warn or a ban is about, at the top of its dialog: an icon, the ticket number, and under it what the ticket was about and the day it closed.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof TicketReference>;

export const Default: Story = {
	args: {
		ticket: {
			id: 418,
			number: 'ticket-0418',
			subject: 'Spoilers in #algemeen',
			closedAt: '2026-11-28T14:30:00Z',
			closedByName: 'Name Surname',
			people: [
				{
					name: 'Name Surname',
				},
			],
			messageCount: 12,
		},
	},
};
