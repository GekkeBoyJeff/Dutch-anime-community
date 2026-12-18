// Storybook stories for PageEditorBar: the bar of the page editor on an editor's draft, saved a moment ago, with the
// screens, undo and redo, the gear, the eye and "Ter goedkeuring" (Default), and on a version that waits for the web
// developer, who opened it, with the status as a tag and "Terugsturen" beside "Goedkeuren en publiceren" (Waiting).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PageEditorBar from './PageEditorBar';

const meta: Meta<typeof PageEditorBar> = {
	title: 'Dashboard/Content/PageEditorBar',
	component: PageEditorBar,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The bar on top of the page editor: back to the pages and the name of the page, the screen to look at it on, then where the page stands beside the steps that change that. On a phone the steps sit at the bottom of the screen.',
			},
		},
	},
	args: {
		title: 'Over DAC',
		status: { value: 'Concept · opgeslagen 14:02' },
		device: 'computer',
		onDeviceChange: fn(),
		canUndo: true,
		canRedo: false,
		onUndo: fn(),
		onRedo: fn(),
		isSettingsOpen: false,
		onSettings: fn(),
		isPageOnly: false,
		onPageOnlyChange: fn(),
		actions: [
			{
				value: 'Ter goedkeuring',
				icon: 'send',
				onClick: fn(),
			},
		],
	},
};

export default meta;

type Story = StoryObj<typeof PageEditorBar>;

export const Default: Story = {};

export const Waiting: Story = {
	args: {
		status: {
			value: 'Wacht op jou',
			tone: 'yellow',
		},
		canUndo: false,
		actions: [
			{
				value: 'Terugsturen',
				variant: 'outline',
				onClick: fn(),
			},
			{
				value: 'Goedkeuren en publiceren',
				onClick: fn(),
			},
		],
	},
};
