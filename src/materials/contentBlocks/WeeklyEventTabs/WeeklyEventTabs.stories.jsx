import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import WeeklyEventTabs from './WeeklyEventTabs';
import { weeklyEventTabsEditor } from './WeeklyEventTabs.editor';

const meta: Meta<typeof WeeklyEventTabs> = {
	title: 'ContentBlocks/Agenda en nieuws/WeeklyEventTabs',
	component: WeeklyEventTabs,
	parameters: {
		layout: 'fullscreen',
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
