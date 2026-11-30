// Storybook stories for NotificationList: a few notifications from today and before, some unread.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import NotificationList from './NotificationList';

const meta: Meta<typeof NotificationList> = {
	title: 'Dashboard/NotificationList',
	component: NotificationList,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The notifications under the bell and on the phone’s notifications page: "Voor jou" (unread) or "Alles", grouped under Vandaag and Eerder, an unread row tinted with a dot.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof NotificationList>;

export const Default: Story = {
	args: {
		items: [
			{
				id: 1,
				title: 'Gat in het rooster',
				text: 'Zondag 14:00 – 16:00 · 1 tekort. Kun jij?',
				icon: 'users',
				when: '2 min',
				isToday: true,
				isNew: true,
				url: '/dashboard/evenementen/evenement/?id=1',
			},
			{
				id: 2,
				title: 'Je declaratie is betaald',
				text: 'Treinkaartje · € 18,40',
				icon: 'euro',
				when: '1 uur',
				isToday: true,
				isNew: true,
				url: '/dashboard/jij/declaraties/declaratie/?id=4',
			},
			{
				id: 3,
				title: 'Zaterdag: Dutch Comic Con winter',
				text: 'Je shift: za 10:00 – 14:00',
				icon: 'calendar',
				when: 'Gisteren',
				isToday: false,
				url: '/dashboard/evenementen/evenement/?id=1',
			},
		],
	},
};
