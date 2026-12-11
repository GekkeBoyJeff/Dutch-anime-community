// Storybook stories for RosterNotice: while staff choose their own blocks (Default) and once the roster is fixed
// (Fixed).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import RosterNotice from './RosterNotice';

const meta: Meta<typeof RosterNotice> = {
	title: 'Dashboard/Events/RosterNotice',
	component: RosterNotice,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The line about a con\'s roster for its staff: an icon, a bold title and a sentence; purple while the roster is open.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof RosterNotice>;

export const Default: Story = {
	args: {
		icon: 'clock',
		title: 'Inschrijven kan tot dinsdag 18 november 23:59',
		text: 'Kies blokken van 2 uur. Tot dan wijzig je ze zelf; daarna staat het rooster vast.',
		isOpen: true,
	},
};

export const Fixed: Story = {
	args: {
		icon: 'lock',
		title: 'Het rooster staat vast',
		text: 'Een gat vullen kan nog. Eruit? Dat vraag je het event-team.',
	},
};
