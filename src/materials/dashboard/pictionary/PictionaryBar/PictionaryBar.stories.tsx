// Storybook stories for PictionaryBar: the bar on the stack, with the arrow back to the dashboard, the "Publieksscherm"
// connected, the library and the settings (Default); in a round drawn on this screen, with the cross that stops it, the
// clock with "+ 30 sec", the drawing live on the "Publieksscherm" and ⋯ (Round); and in the library, with the way back
// to the game, the app's name and the pill (Library). The other states of the clock and the pill are in the controls.
// No story opens a window.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { DASHBOARD_URL } from '@/lib/dashboardModules';
import { PICTIONARY_LIBRARY_URL, PICTIONARY_URL } from '@/lib/pictionary/buildPictionaryUrls';

import PictionaryBar from './PictionaryBar';

const meta: Meta<typeof PictionaryBar> = {
	title: 'Dashboard/Pictionary/PictionaryBar',
	component: PictionaryBar,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The bar on top of Anime Pictionary. Off a round it shows the way back, DAC\'s logo with the app\'s name, a pill about the "Publieksscherm" that opens it, the link to the library (for whoever may change "Apps") and the settings; in a round the button that stops it, the clock with "+ 30 sec", what the "Publieksscherm" shows, and the settings under ⋯. In the library the way back to the game, the app\'s name and the pill. Every control is 44 px high.',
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
		action: {
			icon: 'arrow-left',
			ariaLabel: 'Terug naar het spel',
			url: PICTIONARY_URL,
		},
		libraryUrl: undefined,
		onSettingsOpen: undefined,
	},
};
