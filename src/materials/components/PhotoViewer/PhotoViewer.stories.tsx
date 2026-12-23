// Storybook stories for PhotoViewer: every photo in the grid (Default), one photo large with the arrows beside it
// (OnePhoto), and one photo on a phone, in the panel from the bottom with the title and "Veeg voor de volgende"
// (OnePhotoPhone).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';
import { fn } from 'storybook/test';

import PhotoViewer from './PhotoViewer';

const meta: Meta<typeof PhotoViewer> = {
	title: 'Components/PhotoViewer',
	component: PhotoViewer,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A white panel over the darkened page with a set of photos: all of them in a grid, or one large and whole, with "Alle foto’s", "3 van 24", Delen, the cross and an arrow on each side. The arrow keys and a swipe go through them; Escape or the cross closes it. On a phone the panel comes up from the bottom. The photo block (PhotoMosaic) opens it.',
			},
			// An open viewer covers the page, so each story gets its own frame on the docs page.
			story: {
				inline: false,
				iframeHeight: 640,
			},
		},
	},
	args: {
		open: true,
		title: 'Zo ziet de stand eruit.',
		items: [
			{
				src: '/media/dcc-winter-stand.webp',
				alt: 'De groep bij de stand op Dutch Comic Con winter',
			},
			{
				src: '/media/efteling-groep.webp',
				alt: 'De groep in de Efteling',
			},
			{
				src: '/media/isekaicon-zaal.webp',
				alt: 'De zaal bij Guess the Anime op IsekaiCon',
			},
			{
				src: '/media/picknick-groep.webp',
				alt: 'De groep bij de picknick in het Zuiderpark',
			},
			{
				src: '/media/mha-concertmeet.webp',
				alt: 'Leden bij My Hero Academia in concert',
			},
			{
				src: '/media/hmia-2024-groep.webp',
				alt: 'De groep op Heroes Made in Asia',
			},
			{
				src: '/media/spelletjesmiddag.webp',
				alt: 'Leden aan tafel bij een spelletjesmiddag',
			},
		],
		onOpenChange: fn(),
		onValueChange: fn(),
	},
};

export default meta;

type Story = StoryObj<typeof PhotoViewer>;

export const Default: Story = {};

export const OnePhoto: Story = {
	args: {
		value: 2,
	},
};

export const OnePhotoPhone: Story = {
	globals: {
		viewport: {
			value: 'phone',
		},
	},
	args: {
		value: 2,
	},
};
