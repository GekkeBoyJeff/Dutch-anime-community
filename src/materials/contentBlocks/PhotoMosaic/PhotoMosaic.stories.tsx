// Storybook stories for the PhotoMosaic block: seven photos, so five show and the last says how many more (Default), and
// three photos, one large and two beside it (ThreePhotos).

import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoMosaic from './PhotoMosaic';
import { photoMosaicEditor } from './PhotoMosaic.editor';

const meta: Meta<typeof PhotoMosaic> = {
	title: 'ContentBlocks/Beeld/PhotoMosaic',
	component: PhotoMosaic,
	parameters: {
		layout: 'fullscreen',
		docs: {
			description: {
				component: 'A set of photos in the colour set the editor picks, plum unless chosen: one large and four small, the last saying how many more there are, and the button Alle 24 foto’s from the tablet up; both open every photo in the viewer. A photo opens large in the viewer straight away. On a phone the photos scroll sideways. With three photos all of them show, without a count or a button. A post sets the height of a row with --photo-mosaic-row.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoMosaic>;

export const Default: Story = {
	args: photoMosaicEditor.startProps,
};

export const ThreePhotos: Story = {
	args: {
		heading: {
			label: 'Foto’s',
			title: 'Zo ziet de stand eruit.',
		},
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
				src: '/media/picknick-groep.webp',
				alt: 'De groep bij de picknick in het Zuiderpark',
			},
		],
	},
};
