// Storybook stories for PictionarySettingsDialog: the settings with a minute per round, drawing on paper and Story Con
// chosen for the stamp (Default), and drawing on this screen, with the "Publieksscherm" to open (DrawingOnScreen). The
// story only reports a change and an opening; it stores nothing and opens no window.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PictionarySettingsDialog from './PictionarySettingsDialog';

const meta: Meta<typeof PictionarySettingsDialog> = {
	title: 'Dashboard/Pictionary/PictionarySettingsDialog',
	component: PictionarySettingsDialog,
	parameters: {
		layout: 'padded',
		fullScreenTool: true,
		docs: {
			description: {
				component: 'Anime Pictionary\'s settings, for everyone who plays that day: the time per round, where the player draws (with the "Publieksscherm" to open when it is on this screen, not on a phone), and the event in DAC\'s stamp at the end of a round. A change holds at once; the page keeps it on the device.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		open: true,
		settings: {
			roundSeconds: 60,
			drawingPlace: 'paper',
			eventId: 7,
		},
		events: [
			{
				id: 7,
				name: 'Story Con',
				label: 'Story Con · za 7 mrt',
				isToday: false,
			},
			{
				id: 8,
				name: 'Winter Con',
				label: 'Winter Con · za 21 nov',
				isToday: false,
			},
		],
		eventId: 7,
		onSettingsChange: fn(),
		onScreenOpen: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PictionarySettingsDialog>;

export const Default: Story = {};

export const DrawingOnScreen: Story = {
	args: {
		settings: {
			roundSeconds: 60,
			drawingPlace: 'screen',
			eventId: 7,
		},
	},
};
