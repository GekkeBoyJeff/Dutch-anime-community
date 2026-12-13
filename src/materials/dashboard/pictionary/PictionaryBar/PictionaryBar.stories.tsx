// Storybook stories for PictionaryBar: the bar while choosing, with the arrow back to "Apps", the library and the
// settings, when the player draws on paper (Default), and when they draw on this screen, with the "Publieksscherm"
// connected and the button to open it (PublicScreen). The story opens no window.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { APPS_URL } from '@/lib/apps/buildAppsUrls';

import PictionaryBar from './PictionaryBar';

const meta: Meta<typeof PictionaryBar> = {
	title: 'Dashboard/Pictionary/PictionaryBar',
	component: PictionaryBar,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'The bar on top of Anime Pictionary: a back arrow to leave what is open, DAC\'s logo with the app\'s name, whether the "Publieksscherm" is connected with a button to open it (when the player draws on this screen), the library (for whoever may change "Apps") and the settings.',
			},
		},
	},
	args: {
		action: {
			ariaLabel: 'Terug naar Apps',
			url: APPS_URL,
		},
		isScreenConnected: false,
		onLibraryOpen: fn(),
		onSettingsOpen: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PictionaryBar>;

export const Default: Story = {};

export const PublicScreen: Story = {
	args: {
		isScreenConnected: true,
		onScreenOpen: fn(),
	},
};
