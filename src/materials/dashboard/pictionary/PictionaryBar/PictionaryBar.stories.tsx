// Storybook stories for PictionaryBar: the bar on the stack, with the arrow back to the dashboard, the "Publieksscherm"
// connected, the library and the settings (Default); and in a round drawn on this screen, with the cross that stops it,
// the clock with "+ 30 sec", the drawing live on the "Publieksscherm" and ⋯ (Round). The other states of the clock and
// the pill are in the controls. No story opens a window.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DASHBOARD_URL } from '@/lib/dashboardModules';

import PictionaryBar from './PictionaryBar';

const meta: Meta<typeof PictionaryBar> = {
	title: 'Dashboard/Pictionary/PictionaryBar',
	component: PictionaryBar,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The bar on top of Anime Pictionary. Off a round it shows the way back, DAC\'s logo with the app\'s name, a pill about the "Publieksscherm" that opens it, the library (for whoever may change "Apps") and the settings; in a round the button that stops it, the clock with "+ 30 sec", what the "Publieksscherm" shows, and the settings under ⋯. Every control is 44 px high.',
			},
		},
	},
	args: {
		action: {
			icon: 'arrow-left',
			ariaLabel: 'Terug naar het dashboard',
			url: DASHBOARD_URL,
		},
		screenStatus: 'connected',
		onScreenOpen: fn(),
		onLibraryOpen: fn(),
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
		onLibraryOpen: undefined,
	},
};
