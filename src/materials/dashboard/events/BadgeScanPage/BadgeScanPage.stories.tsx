// Storybook stories for BadgeScanPage: "Kaart scannen" on a day the con is not on, which says that scanning works only
// on a con day for its staff (NotConDay), and the page when loading fails (Failed). Neither reaches the camera: the page
// asks the browser for it only on a con day, so no story shows the camera or a scanned card, and no story asks a visitor
// of Storybook for camera access. Mock Service Worker answers the con, whose day is two weeks from now.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import { buildConAnswers, EVENT_LIST_ANSWERS } from '@/materials/dashboard/events/EventPage/EventPage.stories';
import { COMING_CON } from '@/materials/dashboard/events/OwnBlocksPage/OwnBlocksPage.stories';

import BadgeScanPage from './BadgeScanPage';

const meta: Meta<typeof BadgeScanPage> = {
	title: 'Dashboard/Events/BadgeScanPage',
	component: BadgeScanPage,
	parameters: {
		layout: 'padded',
		dashboard: true,
		nextjs: {
			navigation: {
				pathname: '/dashboard/evenementen/scannen/',
				query: { id: '3' },
			},
		},
		msw: [...buildConAnswers(COMING_CON), ...EVENT_LIST_ANSWERS],
		docs: {
			description: {
				component: '"Kaart scannen", for the con\'s staff on a con day: the phone\'s camera over the whole screen and how many cards were scanned today. A member\'s card is one visit, once per con day, and a sheet shows their whole card.',
			},
			story: {
				inline: false,
				height: '40rem',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof BadgeScanPage>;

export const NotConDay: Story = {};

export const Failed: Story = {
	parameters: {
		msw: [],
	},
};
