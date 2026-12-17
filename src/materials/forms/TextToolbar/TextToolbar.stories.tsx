// Storybook stories for TextToolbar: the bar with bold, italic and the link as icons (Default), with tools a field adds
// before them and after them behind a thin line, one with an icon (WithItems), and only the tools, grey, as in the bottom
// row of a mail in "Berichten" (Plain).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import TextToolbar from './TextToolbar';

const meta: Meta<typeof TextToolbar> = {
	title: 'Forms/TextToolbar',
	component: TextToolbar,
	parameters: {
		layout: 'padded',
		docs: {
			description: {
				component: 'The bar of text tools for an editable text: bold, italic and a link as icons, with any tools the field adds, those after them behind a thin line ("+ Naam"). The link opens its fields under the button, on a phone a sheet from the bottom, with the selected words filled in. The arrow keys move between the tools.',
			},
		},
	},
	args: {
		isLinkOpen: false,
		onLinkOpenChange: fn(),
		onChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof TextToolbar>;

export const Default: Story = {};

export const WithItems: Story = {
	args: {
		items: [
			{
				value: 'Tussenkop',
				position: 'start',
				onClick: fn(),
			},
			{
				value: 'Naam',
				icon: 'plus',
				onClick: fn(),
			},
		],
	},
};

export const Plain: Story = {
	args: {
		variant: 'plain',
	},
};
