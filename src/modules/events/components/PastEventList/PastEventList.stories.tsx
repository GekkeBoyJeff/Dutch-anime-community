// Storybook stories for PastEventList: three events that have been, with the button for the rest of the year (Default).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PastEventList from './PastEventList';

const meta: Meta<typeof PastEventList> = {
	title: 'Dashboard/Events/PastEventList',
	component: PastEventList,
	parameters: {
		dashboardPanel: true,
		docs: {
			description: {
				component: 'The events that have been, under "Geweest", as rows with a line around them, with a button for more where there is more.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PastEventList>;

export const Default: Story = {
	args: {
		items: [
			{
				id: '7',
				title: 'Samen naar de bios',
				kind: 'online',
				startsAt: '2026-10-30T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: { value: '12 kwamen' },
				url: '/dashboard/evenementen/evenement/?id=7',
			},
			{
				id: '5',
				title: 'Kennismaken in Utrecht',
				kind: 'meetup',
				startsAt: '2026-10-11T14:00:00+02:00',
				place: 'Utrecht',
				status: { value: '18 kwamen' },
				url: '/dashboard/evenementen/evenement/?id=5',
			},
			{
				id: '2',
				title: 'Animecon',
				kind: 'con',
				startsAt: '2026-06-12T10:00:00+02:00',
				endsAt: '2026-06-14T17:00:00+02:00',
				place: 'Den Haag',
				url: '/dashboard/evenementen/evenement/?id=2',
			},
		],
		action: {
			value: 'Alles uit 2026',
		},
	},
};
