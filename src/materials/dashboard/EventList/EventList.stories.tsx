// Storybook stories for EventList: the timeline per month (Default) and the short rows (Rows).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import EventList from './EventList';

const meta: Meta<typeof EventList> = {
	title: 'Dashboard/EventList',
	component: EventList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'Events in the dashboard, each a cream block: a timeline per month with the day above its events (on a phone short rows with the date beside them), or short rows with the date in words for what has been and for Start. The page says what each block tells about who comes.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof EventList>;

export const Default: Story = {
	args: {
		items: [
			{
				id: '1',
				title: 'Watchparty: Frieren',
				kind: 'online',
				startsAt: '2026-11-21T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: { text: '23 aangemeld · geen limiet' },
				url: '/dashboard/evenementen/evenement/?id=1',
				actions: [
					{
						label: 'Aanpassen',
						icon: 'edit',
						url: '/dashboard/evenementen/plannen/?id=1',
					},
					{
						label: 'Dupliceren',
						icon: 'copy',
						url: '/dashboard/evenementen/plannen/?kopie=1',
					},
					{
						label: 'Verwijderen',
						icon: 'trash',
						isDanger: true,
					},
				],
			},
			{
				id: '2',
				title: 'Anime-avond',
				kind: 'online',
				startsAt: '2026-11-26T20:00:00+01:00',
				endsAt: '2026-11-26T22:30:00+01:00',
				isWeekly: true,
				place: 'Discord #bioscoop',
				status: { text: '31 aangemeld · geen limiet' },
				url: '/dashboard/evenementen/evenement/?id=2',
			},
			{
				id: '3',
				title: 'Spelletjesmiddag',
				kind: 'meetup',
				startsAt: '2026-11-29T13:00:00+01:00',
				endsAt: '2026-11-29T18:00:00+01:00',
				place: 'Den Haag',
				photoUrl: '/media/spelletjesmiddag.webp',
				status: { text: '14 van 20 aangemeld' },
				filled: {
					value: 14,
					max: 20,
				},
				url: '/dashboard/evenementen/evenement/?id=3',
			},
			{
				id: '4',
				title: 'Samen naar de bios',
				kind: 'meetup',
				startsAt: '2026-12-06T14:30:00+01:00',
				place: 'Pathé Leiden',
				tag: {
					value: 'Vol',
					tone: 'yellow',
				},
				status: {
					text: 'Vol · 3 op de wachtlijst',
					tone: 'warning',
				},
				filled: {
					value: 12,
					max: 12,
				},
				url: '/dashboard/evenementen/evenement/?id=4',
			},
		],
	},
};

export const Rows: Story = {
	args: {
		layout: 'rows',
		items: [
			{
				id: '3',
				title: 'Spelletjesmiddag',
				kind: 'meetup',
				startsAt: '2026-11-29T13:00:00+01:00',
				endsAt: '2026-11-29T18:00:00+01:00',
				place: 'Den Haag',
				photoUrl: '/media/spelletjesmiddag.webp',
				status: {
					text: 'Je bent aangemeld',
					tone: 'good',
				},
				url: '/dashboard/evenementen/evenement/?id=3',
			},
			{
				id: '5',
				title: 'Halloween-watchparty',
				kind: 'online',
				startsAt: '2026-10-31T20:00:00+01:00',
				place: 'Discord #bioscoop',
				status: { text: 'Je was erbij' },
				url: '/dashboard/evenementen/evenement/?id=5',
			},
		],
	},
};
