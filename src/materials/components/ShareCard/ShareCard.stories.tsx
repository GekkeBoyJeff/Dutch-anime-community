// Storybook stories for ShareCard: the card of a con with its label and three lines of title (Default), and the card of
// a page, without a label, with one large line (Page). The build splits the title and sizes it (fitShareCardTitle) and
// makes Amelia's sticker; here the lines and the size are given, and Amelia is her plain photo.

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import ShareCard from './ShareCard';

const meta: Meta<typeof ShareCard> = {
	title: 'Components/ShareCard',
	component: ShareCard,
	parameters: {
		layout: 'centered',
		docs: { description: { component: 'The image a shared link shows for a page, event or post without a photo of its own, like a poster: the title in coloured blocks, what it is in a green block above it, the site\'s name along the edges, and Amelia and the logo as stickers. The build draws it into a PNG of 1200 × 630 in Geist Bold; here it shows at that size.' } },
	},
	args: {
		logoUrl: '/media/dac-logo-cutout.svg',
		mascotUrl: '/media/amelia-zwaait-640.webp',
	},
};

export default meta;

type Story = StoryObj<typeof ShareCard>;

export const Default: Story = {
	args: {
		titleLines: ['Samen naar', 'Dutch Comic', 'Con winter'],
		titleSize: 87,
		label: 'Con',
	},
};

export const Page: Story = {
	args: {
		titleLines: ['Over DAC'],
		titleSize: 150,
	},
};
