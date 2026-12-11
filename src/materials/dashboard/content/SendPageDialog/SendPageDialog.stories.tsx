// Storybook stories for SendPageDialog: "Naar Second sturen?" with what the draft changes and a word for the web
// developer (Default), "Nog niet klaar om te versturen" with a field that is too long and a hidden block (NotReady), and
// "Over DAC publiceren?" as the web developer publishes their own change (Publish).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import { PAGE_CHANGES } from '@/materials/dashboard/content/PageDiff/PageDiff.stories';

import SendPageDialog from './SendPageDialog';

const meta: Meta<typeof SendPageDialog> = {
	title: 'Dashboard/Content/SendPageDialog',
	component: SendPageDialog,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'What "Ter goedkeuring" opens: first what must be fixed before the page can be sent, otherwise what changes and a word for the web developer, who approves it. The web developer publishes their own change the same way.',
			},
			story: {
				inline: false,
				height: '44rem',
			},
		},
	},
	args: {
		open: true,
		problems: [],
		changes: PAGE_CHANGES,
		developerName: 'Second',
		isPublish: false,
		pageTitle: 'Over DAC',
		pageAddress: 'example.com/over-dac',
		message: '',
		onMessageChange: fn(),
		onGoTo: fn(),
		onSend: fn(),
		onClose: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof SendPageDialog>;

export const Default: Story = {};

export const NotReady: Story = {
	args: {
		problems: [
			{
				key: 'vragen:heading.title',
				isBlocking: true,
				title: 'De titel van Vragen is te lang',
				detail: '72 tekens, hooguit 60.',
				blockId: 'vragen',
			},
			{
				key: 'community:hidden',
				isBlocking: false,
				title: 'Tekst met beeld is verborgen',
				detail: 'Het blok staat niet op de site.',
				blockId: 'community',
			},
		],
	},
};

export const Publish: Story = {
	args: {
		isPublish: true,
	},
};
