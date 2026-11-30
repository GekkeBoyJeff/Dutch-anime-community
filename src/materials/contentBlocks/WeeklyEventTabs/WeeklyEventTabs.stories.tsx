// Storybook stories for the WeeklyEventTabs block. Default shows the editor's startProps with example evenings in place
// of what loadWeeklyEventTabs reads from Supabase.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import WeeklyEventTabs from './WeeklyEventTabs';
import { weeklyEventTabsEditor } from './WeeklyEventTabs.editor';

const meta: Meta<typeof WeeklyEventTabs> = {
	title: 'ContentBlocks/Agenda en nieuws/WeeklyEventTabs',
	component: WeeklyEventTabs,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'The evenings that happen on Discord every week, which anyone can join without signing up. The days as buttons, with the next evening open under them and Amelia as a print. "Vanavond" shows on an evening that is today.',
			},
		},
	},
	args: {
		items: [
			{
				weekday: 3,
				time: '20:30',
				title: 'Gamenight',
				place: 'Voicechat · gamenight',
				text: 'Samen gamen in de voicechat. Meedoen of meekijken, wat je wilt.',
			},
			{
				weekday: 5,
				time: '20:00',
				title: 'Watchparty',
				place: '#cinema',
				text: 'Samen een anime kijken en erover kletsen in de chat.',
			},
			{
				weekday: 7,
				time: '15:00',
				title: 'Tekenuurtje',
				place: 'Voicechat · tekenuurtje',
				text: 'Tekenen met anderen in de voicechat, elk aan je eigen ding.',
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof WeeklyEventTabs>;

export const Default: Story = {
	args: weeklyEventTabsEditor.startProps,
};
