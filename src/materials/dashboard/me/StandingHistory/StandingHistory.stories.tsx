// Storybook stories for StandingHistory: the line of "Waarom" on "Jij" with a ban, a red warn that two yellows became,
// and a yellow warn that counts (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import StandingHistory from './StandingHistory';

const meta: Meta<typeof StandingHistory> = {
	title: 'Dashboard/Me/StandingHistory',
	component: StandingHistory,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: '"Waarom" on "Jij": the member\'s warns and ban on one line through time, each with its date, colour, reason and how long it counts. The member sees what happened, not who reported it or who gave it.',
			},
		},
	},
	args: {
		items: [
			{
				kind: 'ban',
				date: '28 nov 2026',
				title: 'Tweede rode warn',
				meta: 'Wil je terug? Vraag het aan op de unban-server.',
			},
			{
				kind: 'red',
				date: '10 nov 2026',
				title: 'Spoilers zonder spoilertag',
				text: 'Je tweede gele warn; samen werden ze één rode.',
				meta: 'Telt tot november 2028',
			},
			{
				kind: 'yellow',
				date: '3 apr 2026',
				title: 'Schelden in #algemeen',
				meta: 'Telt tot april 2028',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof StandingHistory>;

export const Default: Story = {};
