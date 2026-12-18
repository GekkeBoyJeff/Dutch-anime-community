// Storybook stories for MediaTile: a photo in the library with its event (Default), and the photo that is chosen for a
// page (Chosen).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import MediaTile from './MediaTile';

const meta: Meta<typeof MediaTile> = {
	title: 'Dashboard/Content/MediaTile',
	component: MediaTile,
	parameters: {
		layout: 'padded',
		column: 3,
		docs: {
			description: {
				component: 'One photo of the media library: the picture with its file name, and where that helps what it belongs to. The library opens it, and the window that chooses a photo marks it.',
			},
		},
	},
	args: {
		media: { src: '/media/spelletjesmiddag.webp' },
		name: 'spelletjesmiddag.webp',
		onClick: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof MediaTile>;

export const Default: Story = {
	args: {
		sub: 'Animecon · 4 dec, 14:02',
	},
};

export const Chosen: Story = {
	args: {
		isChosen: true,
	},
};
