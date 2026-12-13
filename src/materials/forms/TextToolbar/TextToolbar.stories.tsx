// Storybook stories for TextToolbar: the bar with bold, italic and "Link" (Default), with tools a field adds before and
// after them, one of them as an icon (WithItems), and all as icons, with a picture and a file added (Icons).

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
				component: 'The bar of text tools above an editable text: bold, italic and a link, with any tools the field adds. "Link" opens the fields of a link under the button, on a phone a sheet from the bottom, with the selected words filled in. The arrow keys move between the tools.',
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
				value: 'Lijst',
				onClick: fn(),
			},
			{
				value: 'Afbeelding',
				icon: 'image',
				onClick: fn(),
			},
		],
	},
};

export const Icons: Story = {
	args: {
		variant: 'icon',
		items: [
			{
				value: 'Afbeelding',
				icon: 'image',
				onClick: fn(),
			},
			{
				value: 'Bestand',
				icon: 'paperclip',
				onClick: fn(),
			},
		],
	},
};
