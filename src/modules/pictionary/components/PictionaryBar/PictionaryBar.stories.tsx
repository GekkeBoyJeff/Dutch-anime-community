import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DASHBOARD_URL } from '@/lib/dashboardModules';
import { PICTIONARY_LIBRARY_URL } from '@/lib/urls/buildPictionaryUrls';

import PictionaryBar, { BACK_TO_GAME } from './PictionaryBar';

const meta: Meta<typeof PictionaryBar> = {
	title: 'Dashboard/Pictionary/PictionaryBar',
	component: PictionaryBar,
	parameters: {
		fullScreenTool: true,
	},
	args: {
		action: {
			icon: 'arrow-left',
			ariaLabel: 'Terug naar het dashboard',
			url: DASHBOARD_URL,
		},
		screenStatus: 'connected',
		onScreenOpen: fn(),
		libraryUrl: PICTIONARY_LIBRARY_URL,
		onSettingsOpen: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryBar>;

export const Default: Story = {};

export const Round: Story = {
	args: {
		action: {
			icon: 'close',
			ariaLabel: 'Ronde stoppen',
			onClick: fn(),
		},
		isRound: true,
		clock: {
			value: '1:12',
			left: 0.8,
		},
		onTimeAdd: fn(),
		screenStatus: 'drawing',
		libraryUrl: undefined,
	},
};

export const Library: Story = {
	args: {
		action: BACK_TO_GAME,
		libraryUrl: undefined,
		onSettingsOpen: undefined,
	},
};
