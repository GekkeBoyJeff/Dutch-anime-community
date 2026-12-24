import type { Meta, StoryObj } from '@storybook/nextjs-vite';

import PhotoCard from './PhotoCard';

const meta: Meta<typeof PhotoCard> = {
	title: 'Components/PhotoCard',
	component: PhotoCard,
};

export default meta;

type Story = StoryObj<typeof PhotoCard>;

export const Default: Story = {
	args: {
		title: 'Spelletjesmiddag',
		line: 'Za 25 oktober · Den Haag',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/agenda',
	},
};

export const TextOnTop: Story = {
	args: {
		title: 'Meetups',
		line: 'Spelletjes, bios, tekenen.',
		media: {
			src: '/media/demo-photo.jpg',
			alt: '',
		},
		url: '/agenda',
		isTextOnTop: true,
	},
};

export const WithoutPhoto: Story = {
	args: {
		title: 'R.E.P.O-gamenight',
		line: 'Vrijdag 4 december · Discord',
		placeholder: 'sage',
		url: '/agenda',
	},
};
