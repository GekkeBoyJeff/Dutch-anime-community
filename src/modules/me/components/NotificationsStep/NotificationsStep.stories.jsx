import { fn } from 'storybook/test';

import { MEMBER_CARD } from '@/modules/members/membersStoryData';

import NotificationsStep from './NotificationsStep';

const meta = {
	title: 'Dashboard/Me/NotificationsStep',
	component: NotificationsStep,
	parameters: {
		layout: 'fullscreen',
		fullScreenTool: true,
	},
	args: {
		frame: { card: MEMBER_CARD },
		device: 'unregistered',
		isInTeam: false,
		onAnswer: fn(),
	},
};

export default meta;

export const Default = {};

export const HomeScreen = {
	args: {
		device: 'home_screen',
	},
};

export const Blocked = {
	args: {
		device: 'denied',
	},
};

export const Unsupported = {
	args: {
		device: 'unsupported',
	},
};
