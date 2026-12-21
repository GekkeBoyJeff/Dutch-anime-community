import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoRow from './PhotoRow';

const meta: Meta<typeof PhotoRow> = {
	title: 'Components/PhotoRow',
	component: PhotoRow,
	parameters: {
		docs: {
			description: {
				component: 'A heading with three photos in a row under it, tall on a phone. With more than three, the button "Alle 5 foto’s" stands beside the heading. A photo and that button open the viewer (PhotoViewer) with all of them. A thank-you post shows the photos of its event with it.',
			},
		},
	},
};

export default meta;

type Story = StoryObj<typeof PhotoRow>;

export const Default: Story = {
	args: {
		title: {
			value: 'Foto’s',
		},
		items: [
			{
				src: '/media/dac-stand.webp',
				alt: 'De stand',
			},
			{
				src: '/media/dac-meetup.webp',
				alt: 'De DAC Meet',
			},
			{
				src: '/media/spelletjesmiddag.webp',
				alt: 'Spelletjes bij de stand',
			},
			{
				src: '/media/dcc-winter-stand.webp',
				alt: 'De stand in de winter',
			},
			{
				src: '/media/dcc-2024-groep.webp',
				alt: 'De groepsfoto bij de stand',
			},
		],
	},
};

// Three photos: all of them stand in the row, so there is no button for the rest.
export const ThreePhotos: Story = {
	args: {
		title: {
			value: 'Foto’s',
		},
		items: [
			{
				src: '/media/dac-stand.webp',
				alt: 'De stand',
			},
			{
				src: '/media/dac-meetup.webp',
				alt: 'De DAC Meet',
			},
			{
				src: '/media/spelletjesmiddag.webp',
				alt: 'Spelletjes bij de stand',
			},
		],
	},
};
